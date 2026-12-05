# Security and privacy

## Data boundary

The home page accepts a local `.xlsx` file and keeps the selected `File` in memory. Selection validates the extension, rejects empty files, and applies a size limit of 20 MB (20,000,000 bytes). Parsing runs in a browser worker within the active session. The confirmed workbook goes into a Zustand store without persistence middleware. Closing the file clears the session, and reloading resets the app. Import, editing, and export must run entirely in the user's browser.

- Keep patient data, worksheet contents, file metadata, and derived values in memory. Never send them to a server, telemetry system, logging service, or any external API.
- Prohibit LocalStorage, SessionStorage, IndexedDB, cookies, cache storage, and service-worker persistence for patient data. Exclude backend services, databases, accounts, sign-in, external analytics, and tracking.
- Keep runtime code and fonts in the static deployment. Keep workbook-derived content out of URLs, logs, diagnostic uploads, error reports, and screenshots.
- Use synthetic data for tests, examples, demos, and debugging. Never put real patient data in Git or GitHub, including repositories, issues, pull requests, or build artifacts.

## Dependencies and hosting

Use only dependencies required by the current work. Verify source, license, maintenance, and advisories before adoption and during updates. Review direct and transitive package changes and keep the lockfile reviewed and reproducible with `npm ci`. Evaluate and patch reported vulnerabilities according to actual exposure and impact.

SheetJS Community Edition 0.20.3 is pinned to the official distribution and bundled locally. The lockfile records the tarball integrity. The distribution includes the [SheetJS attribution and license](../public/third-party/sheetjs-license.txt). [Official distribution](https://docs.sheetjs.com/docs/getting-started/installation/nodejs/)

Zustand and TanStack Table are pinned in the lockfile and bundled locally. Their notices travel with the static build. [Workspace dependency licenses](../public/third-party/workspace-licenses.txt)

The planned Render Static Site will serve code and assets over HTTPS. Review deployment access, allowed asset origins, Content Security Policy, and other applicable security headers before production. Verify in a browser network inspection that workbook operations have no outbound data transfers.

## Continuous integration

- Keep workflow permissions at `contents: read` for source checkout and disable checkout credential persistence. Review any proposal to expand permissions or introduce secret inputs.
- Pin official GitHub Actions to full commit SHAs. When updating a reference, verify the SHA against its release in the upstream repository and review the change. Install npm dependencies with `npm ci` and key the npm download cache to `package-lock.json`.
- Keep real patient data and sensitive files out of the repository, GitHub Actions inputs and logs, caches, and build artifacts. Review staged content and build contents when appropriate. Ignore rules help prevent accidental inclusion, and staged review is still required. Add explicit path exceptions under `tests/fixtures/` only for reviewed synthetic workbook fixtures.

## Handling of untrusted workbooks

- Validate the package structure, expanded sizes and entry checksums ahead of parsing. Reject encrypted and macro-enabled workbooks. Treat extension, media type, cell values, headings, links, and metadata as untrusted input.
- Apply [archive and worksheet limits](EXCEL_SPECIFICATION.md#import-limits), a worker deadline, and cancellation. Reject an over-limit workbook as a whole.
- Render cell strings as plain text. Formulas, links, and other metadata are passive data. Do not run formulas, macros, embedded content, or external data connections.

## Planned safeguards for editing and export

- Prevent formula injection by writing user-provided or imported literal values as typed string cells on export, including formula-like prefixes. Verify the generated cell types in round-trip tests and offer explicit warnings for unsupported formula content.
- Protect unsaved changes with in-app confirmation before replacing or closing an edited workspace, plus a browser navigation warning where supported. Keep the working copy available after an export failure and disclose that a browser download request does not confirm a saved file.

## Operational limitations

Local processing reduces exposure to external services. Browser extensions, shared devices, screen capture, system swap or crash recovery, malware, and local backups or cloud-synced folders can still expose information outside the application's control. Downloads are governed by the user's device and organization. A browser crash, tab closure, or reload can lose unsaved work. Offer explicit export guidance when the feature ships.

Production use with real medical records requires the adopting institution's approval, including its privacy, information security, device, and workflow reviews. The foundation is for software development with synthetic data.
