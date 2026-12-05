# MEDREG — Medical Registry Workspace

MEDREG is a lightweight browser workspace for medical personnel who manage registries in Microsoft Excel. It aims to make common registry tasks approachable for users with limited computer experience and keep the Excel file as the permanent record.

## Current status

The Romanian home page lets users choose or drop one local `.xlsx` file, see its name and size, and replace or remove it. The selection stays in memory. Workbook parsing and the registry workspace are planned. Local development and CI use the same quality gate.

## Planned workflows

- Open an `.xlsx` file locally, detect worksheets, headers, columns, and records, and review the import before opening the workspace.
- Browse, search, sort, and filter records. Create, edit, and delete records using forms generated from column definitions.
- Add, rename, and remove columns as registry requirements change.
- Export the updated registry to Excel and keep the resulting file under the user's control.

## Technology

| Area               | Foundation                                                      | Planned                                                |
| ------------------ | --------------------------------------------------------------- | ------------------------------------------------------ |
| Application        | React, strict TypeScript, Vite, npm                             | Feature modules and an in-memory workspace             |
| Interface          | Tailwind CSS, locally bundled Manrope and Inter                 | shadcn/ui and Lucide React                             |
| Workbook and state | —                                                               | SheetJS, Web Workers, TanStack Table, Zustand, and Zod |
| Quality            | ESLint, Prettier, Vitest, React Testing Library, GitHub Actions | Playwright                                             |
| Infrastructure     | Git                                                             | GitHub and Render Static Site                          |

## Local development

Use a current patched Node.js 24 LTS release (`^24.0.0`) with its bundled npm. If your version manager reads `.nvmrc`, select the major version from that file. With nvm on Linux or macOS, run `nvm install` and `nvm use` from the repository directory. Use `npm ci` to install the exact dependency versions in `package-lock.json`.

```sh
npm ci
npm run dev
```

Open the local URL displayed by Vite. The development and preview servers serve frontend assets for local work. Production uses static files.

| Command                | Purpose                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| `npm run dev`          | Start Vite development mode.                                                               |
| `npm run build`        | Build the production frontend into `dist/`.                                                |
| `npm run preview`      | Serve the production build locally after building.                                         |
| `npm run lint`         | Run ESLint.                                                                                |
| `npm run typecheck`    | Check TypeScript without emitting files.                                                   |
| `npm run format`       | Apply Prettier formatting.                                                                 |
| `npm run format:check` | Check formatting without editing files.                                                    |
| `npm run test`         | Run Vitest once for non-interactive execution.                                             |
| `npm run test:watch`   | Run Vitest in watch mode.                                                                  |
| `npm run check`        | Run type checking, lint, formatting checks, tests, and the production build in that order. |

## Quality checks and CI

Before committing, run `npm run check` and review the staged diff. The command stops at the first failing step.

The [CI workflow](.github/workflows/ci.yml) runs on pushes to `main`, pull requests targeting `main`, and manual dispatch. It selects Node.js from `.nvmrc`, caches npm downloads using `package-lock.json`, runs `npm ci`, and invokes `npm run check`. Once the repository is connected to GitHub, confirm the workflow result in the Actions tab and review any failed step's log. Local checks alone do not verify execution on a GitHub-hosted runner.

## Architecture and privacy

The foundation keeps the app entry, home page, styles, and test setup separate. Planned domain modules own registry rules, feature modules handle workflows, and infrastructure isolates Excel and worker APIs. [Architecture](docs/ARCHITECTURE.md)

When workbook support is implemented, the browser will process selected files locally and hold changes only in memory until export. MEDREG prohibits backend services, accounts, databases, analytics, and patient data transmission or persistence in browser storage. Use synthetic data in development and testing. [Security and privacy](docs/SECURITY.md)

## Planned deployment

Connect an authorized GitHub repository to a Render Static Site, build with `npm ci && npm run build`, and publish `dist/`. Production deployment is separate from CI and remains planned. [Render Static Sites](https://render.com/docs/static-sites)

## Project documentation

- [Agent instructions](AGENTS.md)
- [Requirements](docs/REQUIREMENTS.md)
- [Design direction](docs/DESIGN_SYSTEM.md)
- [Excel specification](docs/EXCEL_SPECIFICATION.md)
- [Roadmap](docs/ROADMAP.md)
