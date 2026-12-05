# MEDREG agent instructions

## Purpose and architecture

MEDREG (Medical Registry Workspace) helps medical personnel work with Excel registries in the browser. The Excel file is the permanent source of registry data. Keep work focused on the requested commit in [the roadmap](docs/ROADMAP.md).

- Produce a static frontend with React, strict TypeScript, Vite, and npm. Use Tailwind CSS and locally bundled Manrope and Inter. Use shadcn/ui and Lucide React when shared UI work calls for them.
- Keep pure domain models and validation independent of React and workbook libraries. Features coordinate domain use cases, presentation handles interaction, and infrastructure isolates Excel and browser worker APIs. See [the architecture](docs/ARCHITECTURE.md).
- Introduce SheetJS, TanStack Table, Zustand, Zod, and Web Workers only when their roadmap work requires them. Use ESLint, Prettier, Vitest, and React Testing Library. Playwright and GitHub Actions are planned. Deploy only as an authorized Render Static Site connected to GitHub.

## Privacy rules

- Process workbook contents entirely in the browser and keep the working copy only in memory. The user saves changes by exporting an Excel file.
- Backend services, databases, authentication, user accounts, server-side workbook processing, persistent patient data storage, external analytics, tracking, and transmission of patient data to any API are prohibited. This includes persistence through LocalStorage, SessionStorage, IndexedDB, cookies, or caches.
- Never include real patient data in source code, fixtures, examples, screenshots, logs, prompts, Git history, issues, pull requests, or any other external service. Generate synthetic test data from scratch. Follow [the security requirements](docs/SECURITY.md) when introducing file handling.

## Engineering standards

- Keep `strict` enabled. Declare clear types at module boundaries and narrow `unknown` input before using it. Use explicit nullability and stable IDs for dynamic data. Avoid `any`, unchecked casts, and non-null assertions that bypass validation.
- Prefer small, focused functions and use existing modules where they fit. Keep domain decisions in the domain layer and user-facing behavior near its feature. Put reusable controls in `components/ui`, page structure in `components/layout`, and shared composed components in `components/shared` as those modules become necessary.
- Use semantic HTML, visible focus, keyboard-operable controls, and plain Romanian for user-facing instructions. Keep visual decisions aligned with [the design direction](docs/DESIGN_SYSTEM.md).
- Introduce a dependency only for a current requirement. Verify compatibility and licensing, review dependency changes, and keep `package-lock.json` synchronized with `package.json`. Use `npm ci` to verify clean installs. The supported Node.js range is `^22.13.0 || ^24.0.0 || >=26.0.0`.

## Ownership and verification

- Lead assigns explicit file ownership and agrees on interfaces before parallel work. For the foundation workflow, Developer A owns application and tooling files, Developer B owns documentation, QA owns its verification tests, and Lead owns integration, the lockfile, and the final commit. Coordinate any overlap before editing.
- When subagents are requested, use actual subagents and report if they are unavailable. Developers work in parallel on disjoint files. QA independently reviews the integrated change, runs checks, and reports findings as Critical, High, Medium, or Low. QA reports production defects to Lead for resolution.
- Add focused tests for required behavior and regressions using synthetic fixtures. Keep unit tests for domain logic, integration tests for cross-module behavior, and future Playwright tests for complete workflows.
- Run `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test`, and `npm run build` before acceptance. Report the actual command results and exit statuses, and identify any verification that could not run.

## Commits and definition of done

- Keep commits focused on the authorized scope. Use a conventional prefix and a concise imperative description, such as `chore: initialize MEDREG project foundation`. Only Lead creates the integrated commit in a multi-agent workflow. Automatic pushes are prohibited. Push or deploy only with explicit authorization.
- Review the Git diff and staged files before committing. Exclude generated output, secrets, real patient data, and unrelated changes. Preserve existing user work and never modify global Git identity.
- A change is done when its requested behavior and documentation agree, required checks pass, regression coverage matches the scope, privacy and architecture rules are satisfied, and no Critical or High findings remain open. Include known limitations and actual verification evidence in the handoff.
