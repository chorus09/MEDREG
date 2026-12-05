# MEDREG — Medical Registry Workspace

MEDREG is a lightweight browser workspace for medical personnel who manage registries in Microsoft Excel. It aims to make common registry tasks approachable for users with limited computer experience and keep the Excel file as the permanent record.

## Current status

Commit #01 provides a Romanian placeholder, a static React build, strict TypeScript, Tailwind CSS integration, locally bundled fonts, and foundational checks. Workbook processing and the registry interface are planned.

## Planned workflows

- Open an `.xlsx` file locally, detect worksheets, headers, columns, and records, and review the import before opening the workspace.
- Browse, search, sort, and filter records. Create, edit, and delete records using forms generated from column definitions.
- Add, rename, and remove columns as registry requirements change.
- Export the updated registry to Excel and keep the resulting file under the user's control.

## Technology

| Area               | Foundation                                      | Planned                                                |
| ------------------ | ----------------------------------------------- | ------------------------------------------------------ |
| Application        | React, strict TypeScript, Vite, npm             | Feature modules and an in-memory workspace             |
| Interface          | Tailwind CSS, locally bundled Manrope and Inter | shadcn/ui and Lucide React                             |
| Workbook and state | —                                               | SheetJS, Web Workers, TanStack Table, Zustand, and Zod |
| Quality            | ESLint, Prettier, Vitest, React Testing Library | GitHub Actions and Playwright                          |
| Infrastructure     | Git                                             | GitHub and Render Static Site                          |

## Local development

Use Node.js in the supported range (`^22.13.0 || ^24.0.0 || >=26.0.0`) with npm. From the repository directory, install the locked dependencies and start the Vite development server.

```sh
npm ci
npm run dev
```

Open the local URL displayed by Vite. The development and preview servers serve frontend assets for local work. Production uses static files.

| Command                | Purpose                                            |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Start Vite development mode.                       |
| `npm run build`        | Build the production frontend into `dist/`.        |
| `npm run preview`      | Serve the production build locally after building. |
| `npm run lint`         | Run ESLint.                                        |
| `npm run typecheck`    | Check TypeScript without emitting files.           |
| `npm run format`       | Apply Prettier formatting.                         |
| `npm run format:check` | Check formatting without editing files.            |
| `npm run test`         | Run Vitest once for non-interactive execution.     |
| `npm run test:watch`   | Run Vitest in watch mode.                          |

## Architecture and privacy

The foundation keeps the app entry, home page, styles, and test setup separate. Planned domain modules own registry rules, feature modules handle workflows, and infrastructure isolates Excel and worker APIs. [Architecture](docs/ARCHITECTURE.md)

When workbook support is implemented, the browser will process selected files locally and hold changes only in memory until export. MEDREG prohibits backend services, accounts, databases, analytics, and patient data transmission or persistence in browser storage. Use synthetic data in development and testing. [Security and privacy](docs/SECURITY.md)

## Planned deployment

Connect an authorized GitHub repository to a Render Static Site, build with `npm ci && npm run build`, and publish `dist/`. GitHub Actions checks and production deployment are later roadmap work. [Render Static Sites](https://render.com/docs/static-sites)

## Project documentation

- [Agent instructions](AGENTS.md)
- [Requirements](docs/REQUIREMENTS.md)
- [Design direction](docs/DESIGN_SYSTEM.md)
- [Excel specification](docs/EXCEL_SPECIFICATION.md)
- [Roadmap](docs/ROADMAP.md)
