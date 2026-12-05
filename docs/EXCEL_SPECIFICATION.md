# Excel specification

The home page accepts a single non-empty `.xlsx` file through local selection or drag and drop. The default selection limit is 20 MB (20,000,000 bytes). Workbook content validation, import, and export are planned. Scope covers supported tabular data in `.xlsx` workbooks and preserves supported values and types across a documented round trip.

## Import and normalization

| Concern                        | Planned behavior                                                                                                                                                                                                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Files and worksheets           | Accept local `.xlsx` files after content validation. Enumerate worksheets and allow selection in the import preview. Keep each supported sheet's name, order, and independent schema.                                                                                    |
| Unknown schemas                | Infer column definitions from worksheet contents without a fixed registry schema. Review type, header, and column mapping proposals before import.                                                                                                                       |
| Header detection               | Rank candidate rows using populated cells, labels, and adjacent row structure. Surface uncertain, empty, or multi-row headers in the preview and let the user choose a header row or use generated labels.                                                               |
| Duplicate or missing names     | Assign stable internal IDs independent of header labels. Retain original header text where available, use unique display labels with deterministic suffixes, and clearly identify generated or adjusted labels before export.                                            |
| Empty cells                    | Represent blanks explicitly. Keep empty cells distinct from numeric zero and boolean false. Define preview behavior for completely empty rows and trailing blanks in the detected range.                                                                                 |
| Dates                          | Recognize Excel date cells using serial values, metadata, and format, accounting for the workbook's 1900 or 1904 date system. Use calendar-aware date-only values or date-time values for unambiguous input and flag ambiguous text and invalid serial dates for review. |
| Identifiers with leading zeros | Preserve identifiers stored as text. Use the source number format to recover displayed padding when it explicitly encodes it, and treat the value as text. Flag potential ambiguity when formatting and original zeros are unavailable.                                  |
| Dynamic types                  | Start with text, number, boolean, date, and date-time where supported. Treat mixed or uncertain values conservatively, support user overrides, and validate edits using the confirmed type.                                                                              |
| Validation                     | Check file and workbook bounds, worksheet structure, header mapping, and type conversions. Show recoverable warnings with worksheet and cell or row locations. Reject unreadable, malformed, or incompatible inputs with a clear reason.                                 |

## Export and round-trip checks

- Generate a new `.xlsx` file locally with the supported worksheets and intentional column order. Keep source rows in order unless the user chooses otherwise. Leave the original file untouched and show warnings for unsupported content that could be omitted.
- Write typed data cells and explicit formats for supported dates and numbers. Use text cells for identifiers and formula-like literal values. Leave blank values blank and preserve supported worksheet names.
- Use synthetic fixtures for imports, edits, export, and reimport. Compare worksheet names and order, column order and mapping, record values and types, empty cells, dates, leading zeros, and formula-like text. Include invalid inputs and duplicate or blank headers.
- Define round-trip fidelity by supported normalized values and documented formatting. Byte-identical output and universal workbook compatibility are outside the target scope.

## Unsupported or unverified features

- Legacy `.xls`, `.xlsb`, macro-enabled formats such as `.xlsm`, and password-protected or encrypted workbooks are outside the initial import scope.
- Formula recalculation, VBA, macros, embedded objects, external links and data connections, and other active workbook behavior are outside scope. Any future import of cached formula results requires explicit validation and a user-visible explanation of its limits.
- Preservation of charts, images, pivot tables, named ranges, merged cells, rich text, styles, conditional formatting, advanced table metadata, hidden worksheet state, workbook protection, and custom properties is unverified. Products that rely on these features need separate compatibility review before their files are used in MEDREG.
