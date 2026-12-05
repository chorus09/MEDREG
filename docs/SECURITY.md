# Security and privacy

## Data boundary

The foundation loads static frontend assets and has no workbook input or processing. When workbook features are introduced, import, editing, and export must run entirely in the user's browser. Workers run in the browser and share the active session's lifetime. The Excel file remains the only permanent copy managed through MEDREG's workflow.

- Keep patient data, worksheet contents, file metadata, and derived values in memory. Never send them to a server, telemetry system, logging service, or any external API.
- Prohibit LocalStorage, SessionStorage, IndexedDB, cookies, cache storage, and service-worker persistence for patient data. Exclude backend services, databases, accounts, sign-in, external analytics, and tracking.
- Keep runtime code and fonts in the static deployment. Keep workbook-derived content out of URLs, logs, diagnostic uploads, error reports, and screenshots.
- Use synthetic data for tests, examples, demos, and debugging. Never put real patient data in Git or GitHub, including repositories, issues, pull requests, or build artifacts.

## Dependencies and hosting

Use only dependencies required by the current work. Verify source, license, maintenance, and advisories before adoption and during updates. Review direct and transitive package changes and keep the lockfile reviewed and reproducible with `npm ci`. Evaluate and patch reported vulnerabilities according to actual exposure and impact.

The planned Render Static Site will serve code and assets over HTTPS. Review deployment access, allowed asset origins, Content Security Policy, and other applicable security headers before production. Verify in a browser network inspection that workbook operations have no outbound data transfers.

## Continuous integration

- Keep workflow permissions at `contents: read` for source checkout and disable checkout credential persistence. Review any proposal to expand permissions or introduce secret inputs.
- Pin official GitHub Actions to full commit SHAs. When updating a reference, verify the SHA against its release in the upstream repository and review the change. Install npm dependencies with `npm ci` and key the npm download cache to `package-lock.json`.
- Keep real patient data and sensitive files out of the repository, GitHub Actions inputs and logs, caches, and build artifacts. Review staged content and build contents when appropriate. Ignore rules help prevent accidental inclusion, and staged review is still required. Add explicit path exceptions under `tests/fixtures/` only for reviewed synthetic workbook fixtures.

## Planned handling of untrusted workbooks

- Validate file type and workbook content before admitting a file. Treat extension, media type, cell values, headings, links, and workbook metadata as untrusted input.
- Set file size, expanded archive size, worksheet, row, column, and cell limits based on supported device performance. The limits and user-facing errors are future implementation work. Consider processing time limits and cancellation for large or malformed workbooks.
- Render cell strings as plain text and prevent imported content from loading remote resources, invoking active features, or injecting markup. Do not run formulas, macros, embedded content, or external data connections.
- Prevent formula injection by writing user-provided or imported literal values as typed string cells on export, including formula-like prefixes. Verify the generated cell types in round-trip tests and offer explicit warnings for unsupported formula content.
- Protect unsaved changes with in-app confirmation before replacing or closing an edited workspace, plus a browser navigation warning where supported. Keep the working copy available after an export failure and disclose that a browser download request does not confirm a saved file.

## Operational limitations

Local processing reduces exposure to external services. Browser extensions, shared devices, screen capture, system swap or crash recovery, malware, and local backups or cloud-synced folders can still expose information outside the application's control. Downloads are governed by the user's device and organization. A browser crash, tab closure, or reload can lose unsaved work. Offer explicit export guidance when the feature ships.

Production use with real medical records requires the adopting institution's approval, including its privacy, information security, device, and workflow reviews. The foundation is for software development with synthetic data.
