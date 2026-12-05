# Excel specification

MEDREG opens one local, non-empty `.xlsx` file at a time. It validates the package, reads it in a browser worker, and keeps the original file untouched. The preview shows the first ten records from the selected worksheet. The confirmed workbook remains in memory for the session.

## Import and normalization

| Concern     | Behavior                                                                                                                                                                                                                                                                        |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Worksheets  | Keep worksheet order, names, visibility, and source data for every worksheet in the model. Select one worksheet for the preview.                                                                                                                                                |
| Headers     | Propose a header from the sheet content. Choose a different physical row or import without a header. Blank headings get a generated label and duplicates get unique display labels.                                                                                             |
| Records     | Keep stable IDs tied to source coordinates. Empty cells have a null value. Fully empty rows are omitted from the records list and their positions remain in the source range. Nonempty rows above the selected header stay in the source model and are reported in the preview. |
| Types       | Infer text, number, date, boolean, or identifier. A type correction rebuilds the worksheet from its source cells. Values that cannot be converted safely remain visible with a warning.                                                                                         |
| Dates       | Use the workbook's 1900 or 1904 date system for date-formatted numbers. Preserve ambiguous date text and warn about it.                                                                                                                                                         |
| Identifiers | Preserve original text and leading zeros. Recover zero padding from applicable numeric formats and keep the original numeric value in source metadata.                                                                                                                          |
| Formulas    | Keep formula metadata and any cached value returned by the reader. Formulas are never evaluated. A cached result can be stale or absent.                                                                                                                                        |
| Source data | Keep raw values, available display text and number formats, and source positions separately from normalized records.                                                                                                                                                            |

## Import limits

- The input limit is 20 MB, with at most 64 MB of expanded data and 2,048 ZIP entries. The worker checks archive structure, expanded sizes, and entry checksums before parsing. Compressed entries require browser support for `DecompressionStream('deflate-raw')`.
- The model accepts up to 32 sheets and a range of at most 50,000 rows and 256 columns per sheet. The workbook budget is 500,000 positions, counting both physical source cells and positions in the sheet ranges. An over-limit workbook is rejected as a whole.
- The browser stops a read after 15 seconds. Cancellation discards an in-progress import. The confirmed model and its source metadata are cleared when the page is reloaded.

## Export and round-trip checks

- Generate a new `.xlsx` file locally with the supported worksheets and intentional column order. Keep source rows in order unless the user chooses otherwise. Leave the original file untouched and show warnings for unsupported content that could be omitted.
- Write typed data cells and explicit formats for supported dates and numbers. Use text cells for identifiers and formula-like literal values. Leave blank values blank and preserve supported worksheet names.
- Use synthetic fixtures to compare worksheet names and order, column mapping, values and types, empty cells, dates, leading zeros, and formula-like text after reimport.
- Define round-trip fidelity by supported normalized values and documented formatting. Byte-identical output and universal workbook compatibility are outside the target scope.

## Unsupported or unverified features

- Legacy `.xls`, `.xlsb`, macro-enabled formats such as `.xlsm`, and encrypted workbooks are outside the import scope.
- Formula recalculation, VBA, embedded objects, external data connections, and other active workbook behavior are unsupported.
- Preservation of charts, images, pivot tables, styles, conditional formatting, advanced table metadata, and custom properties is unverified. Workbooks that depend on these features need separate compatibility review.

The export is a new local XLSX, not a byte-identical copy. Unchanged sheets retain source cell positions, supported number formats and merged ranges. Edited sheets are rebuilt in current column and record order, with pre-header content retained; blank gaps and edited-sheet merges are not preserved. Formula cells are exported as cached literal values (blank if unavailable); formulas are not executed or copied. Excel errors become text. Hyperlinks and advanced features are not reproduced. Filtered export includes only the active sheet and all matching sorted records, without pagination. Select column values export as text; dropdown definitions are not persisted in Excel. A download initiation does not prove the file was saved; the user must explicitly confirm successful full export to clear the dirty indicator. Undo and redo retain up to 20 immutable workbook snapshots in RAM.

Compatibility: optional OOXML elements are read in normal SheetJS mode, while archive integrity, workbook type and worksheet limits remain enforced. Excel data-validation rules are not currently imported as application dropdown definitions.
