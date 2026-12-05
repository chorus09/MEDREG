# Architecture

## Runtime and dependency direction

MEDREG is a client-side React application compiled by Vite to static assets. Render will serve the built files from a GitHub-connected Static Site. All registry work will execute in the user's browser. The Excel file is the permanent source of registry data, and the working copy will live in memory for the active session.

The app entry composes pages and features. Presentation owns user interaction and rendering. Features coordinate use cases against domain models and workspace state. The domain owns workbook-independent rules and types. Infrastructure translates between browser or Excel APIs and domain data.

- `app` → `pages`, features, and styles for composition.
- Pages and feature views → feature operations and shared presentation components.
- Feature operations → domain rules, workspace state, and infrastructure adapters as needed.
- Storage-free workspace state → domain types. Excel adapters and worker messages → domain types or explicit transferable payloads.
- Domain → TypeScript and any validation dependency specifically approved for that layer. Keep React, browser APIs, stores, and Excel library objects outside the domain.

## Dynamic workbook model

The model represents a workbook as an ordered collection of worksheets. Each worksheet carries its own ordered column definitions and records. Stable internal IDs identify sheets, columns, and records even when users change labels or reorder data. Record values are keyed by column ID. Preserve worksheet names and column ordering for export.

Keep source cell information needed for normalization within the import boundary, including original text, display formatting, and row position where available. The normalized model represents empty values explicitly and distinguishes them from zero, false, identifiers, and dates. Column inference supplies an initial type with a user override. See [the Excel specification](EXCEL_SPECIFICATION.md).

## Local import

1. The user selects a local `.xlsx` file. The import feature validates selection and hands it to a dedicated browser worker.
2. The Excel adapter bounds the input, reads it with SheetJS CE and extracts source cells and worksheet metadata. The domain proposes a header and column types and builds records keyed by stable physical row and column IDs.
3. The preview lets the user select a worksheet, change the header or column types, and inspect the first ten records and warnings. Corrections rebuild the affected worksheet from its source cells.
4. Confirmation hands a typed `ConfirmedImport` with the workbook and selected worksheet ID to the workspace store. All worksheets stay in the workbook. Cancellation drops the import draft and preserves any workspace already open.

## Workspace

The Zustand store keeps the confirmed workbook, active worksheet ID, and pagination in memory. Returning to Home preserves the session for resumption. Closing the file clears it. Opening another confirmed workbook replaces it, and reloading ends the session.

TanStack Table derives columns from the active worksheet and reads the existing records without mutating them. Pages contain 25, 50, or 100 rows. Switching worksheets resets the page index. Visual numbering follows display order and stays independent of the source IDs and original Excel row positions.

Record editing, filtering, selection, and dirty-state handling are planned. The workspace retains source metadata for future export.

## Planned export

1. Validate the active workbook snapshot and map ordered sheets, columns, and rows to supported Excel cell types and formats.
2. Generate an `.xlsx` payload in the browser, with blocking workbook work moved to a worker when needed. Write user-entered text as text cells.
3. Offer the output as a local download. Report generation errors while keeping the working copy available. A download request gives the user a file to save and does not confirm a write to a chosen destination.

## Module ownership

The foundation contains the app entry, home page, reusable local file selector, styles, tests, documentation, and CI configuration. The remaining modules are introduced by the roadmap as needed.

| Planned area                                               | Responsibility                                                         |
| ---------------------------------------------------------- | ---------------------------------------------------------------------- |
| `src/app/`                                                 | Application startup and composition.                                   |
| `src/domain/{models,types,validation}/`                    | Workbook, worksheet, column and record types, and pure validation.     |
| `src/features/excel-import/`, `src/features/excel-export/` | File selection and import preview, and export validation and download. |
| `src/features/workspace/`                                  | Workspace lifecycle and sheet selection.                               |
| `src/features/records/`, `src/features/columns/`           | Record editing, dynamic forms, and schema changes.                     |
| `src/features/filters/`, `src/features/history/`           | Query and sort behavior, and editing history.                          |
| `src/infrastructure/{excel,workers}/`                      | Workbook adapter and typed worker transport.                           |
| `src/components/{ui,layout,shared}/`                       | Reusable primitives, page structure, and shared presentation.          |
| `src/pages/{Home,Workspace}/`                              | Welcome and registry workspace screens.                                |
| `src/{store,hooks,utils,styles}/`                          | In-memory state, reusable hooks, focused utilities, and global styles. |
| `tests/{unit,integration,fixtures,e2e}/`                   | Domain tests, workflow tests, synthetic fixtures, and browser tests.   |
| `docs/`, `public/`, `.github/workflows/`                   | Project documentation, static assets as needed, and CI configuration.  |
