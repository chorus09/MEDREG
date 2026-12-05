# Requirements

## Intended users

Medical personnel who maintain Excel registries, including users with limited computer experience. Common tasks should be easy to find, use clear Romanian labels, and provide next steps when a file or operation needs attention.

## Implemented in Commit #01

- Display a Romanian placeholder with MEDREG branding, the full product name, a short description, and foundation status.
- Provide a static build, strict TypeScript, and commands for development, preview, lint, formatting, type checking, and non-interactive smoke tests.
- Keep local fonts in the frontend build. The foundation has no registry data inputs, writes, or transfers.

## Implemented in Commit #04

- Choose or drop one local `.xlsx` file, see its name and size, and replace or remove it.
- Reject unsupported extensions, empty files, and files above the default 20 MB limit. Keep the selection in memory for future import.

## Implemented in Commit #05

- Parse bounded `.xlsx` files locally, retain all worksheets and original cell values, and build dynamic columns and records.
- Preview ten records, change the selected worksheet, header, or column types, and review warnings before confirming or canceling the import.

## Implemented in Commit #06

- Open a read-only workspace on import confirmation, switch between retained worksheets, and browse dynamically generated columns in pages of 25, 50, or 100 records.
- Show sequential display numbers independently of source row IDs. Return to Home and resume the current session, or close the file to clear it from app state.

## Planned functional requirements

| Area               | Requirement                                                                                                                                                                         |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Import             | Open local `.xlsx` files, list worksheets, and infer headers, columns, types, and records without a fixed schema. Show a preview and allow the user to correct uncertain detection. |
| Review             | Browse the selected worksheet and search, sort, filter, and paginate records. Preserve workbook row order unless the user explicitly changes the export order.                      |
| Record editing     | Create, update, and delete records. Generate labeled forms from column definitions and display field-level validation. Support multiple selection for deliberate bulk deletion.     |
| Column editing     | Add, rename, and remove columns. Keep stable internal IDs across renames and warn about data loss before deleting a populated column.                                               |
| Session and export | Track unsaved changes and warn before losing them. Generate a local `.xlsx` download with supported worksheet, column, and cell information.                                        |

## Non-functional requirements

| Area            | Requirement                                                                                                                                                                            | Status                                    |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Runtime         | Serve a client-side static application. Backend services, databases, authentication, and user accounts are prohibited.                                                                 | Foundation                                |
| Privacy         | Keep workbook processing local and the workspace in memory. Prohibit patient data transmission, persistent browser storage, analytics, tracking, and real patient data in development. | Binding now and for every planned feature |
| Usability       | Use clear navigation, understandable error messages, and visible feedback for long operations.                                                                                         | Planned for feature workflows             |
| Accessibility   | Meet the [design accessibility requirements](DESIGN_SYSTEM.md) for keyboard operation, labeling, readable tables, contrast, and responsive layout.                                     | Production verification planned           |
| Reliability     | Validate imports and exports, preserve the source file, test supported round trips, and document unsupported workbook features.                                                        | Planned                                   |
| Responsiveness  | Move expensive workbook work to browser workers, set measured file and workbook bounds, and report actionable errors when limits are reached.                                          | Planned                                   |
| Maintainability | Use strict TypeScript and separate domain, presentation, workspace state, and infrastructure. Extend regression tests with the features they cover.                                    | Foundation and ongoing                    |
| Quality checks  | Run the same sequential quality gate with `npm run check` locally and in GitHub Actions after a locked install.                                                                        | Configured in Commit #02                  |
| Deployment      | Use a GitHub-connected Render Static Site.                                                                                                                                             | Planned                                   |

Refer to the [roadmap](ROADMAP.md) for sequencing and the [Excel specification](EXCEL_SPECIFICATION.md) for format boundaries.
