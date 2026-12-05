# Design direction

## Medical Soft Glass UI

MEDREG uses lavender-blue and cyan gradients, restrained glass surfaces, diffuse shadows, and clearly labeled controls. Use solid surfaces for forms, tables, and other dense content. The foundation includes a Romanian preview of the reusable components. The production home page is planned for Commit #04.

## Brand palette

| Token          | Hex       | Intended use                            |
| -------------- | --------- | --------------------------------------- |
| Lavender Blue  | `#BCC8E2` | Background and gradient tint            |
| Medical Cyan   | `#C7E4E9` | Background and gradient tint            |
| Ice Blue       | `#EAF4F6` | Light secondary surface                 |
| Soft White     | `#F8FBFD` | Panel or table surface                  |
| Primary Teal   | `#459DAE` | Teal accents and supporting elements    |
| Action Teal    | `#287889` | Default primary action background       |
| Accent Blue    | `#3268D9` | Focus indicator                         |
| Primary Text   | `#172132` | Headings and principal body text        |
| Secondary Text | `#687786` | Supporting text where contrast passes   |
| Soft Border    | `#DCE6ED` | Decorative separators and panel borders |

## Semantic tokens and surfaces

[`src/styles/tokens.css`](../src/styles/tokens.css) defines the palette and semantic variants in Tailwind v4's `@theme static` and defines layout and motion properties at the root. Components consume those values directly or through utilities such as `bg-surface-solid`, `text-display`, and `rounded-panel`.

| Use               | Token families                                                                                                                                                   |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Background        | `--color-background` and `--background-gradient`                                                                                                                 |
| Surfaces          | `--color-surface`, `--color-surface-glass`, `--color-surface-solid`, and `--color-surface-elevated`                                                              |
| Actions           | `--color-primary-action`, `--color-secondary-action`, and `--color-danger-action` with hover and active variants. Use `--color-on-primary` on saturated actions. |
| Text              | `--color-text-primary`, `--color-text-secondary`, and `--color-text-muted`                                                                                       |
| Boundaries        | `--color-border` for panels, `--color-control-border` for controls, and `--color-focus-ring` for keyboard focus                                                  |
| Status            | `--color-success`, `--color-warning`, `--color-danger`, and `--color-information` with matching `-surface` values                                                |
| Disabled controls | `--color-disabled` and `--color-disabled-text`                                                                                                                   |

The atmosphere blends lavender, ice blue, and medical cyan through a static gradient. Glass combines a 78% white surface, 12 px backdrop blur, a light border, and a diffuse panel shadow. Browsers without backdrop blur get the solid soft-white fallback. Elevated surfaces use opaque white and their own shadow. Shadow tokens provide subtle, panel, and elevated levels.

## Typography and geometry

- Manrope is used for branding and headings. Inter is used for body copy and controls and is the intended table font. Both are bundled locally with Latin Extended subsets for Romanian.
- The scale defines display at 48 px, page at 32 px, section at 24 px, panel at 20 px, body at 16 px, body small at 14 px, and caption at 12 px. Font weights and line heights are tokenized. The preview scales its display heading from 32 to 48 px.
- Radii are 8, 12, 16, 24, and 32 px plus a pill radius. Spacing follows a 4 px grid, with 8 px component gaps, 12 px field inset, 16 px button inset, 24 px panel spacing, 32 px section spacing, and responsive page margins.
- Control transitions use 150 ms. Reduced-motion preferences remove transition durations and stop the loading spinner animation.

## Foundational components

- `Button` supports primary, secondary, outline, ghost, and destructive variants in `sm`, `default`, and `lg` sizes. It defaults to `type="button"` and accepts decorative icons. Loading preserves the accessible name and prevents activation.
- `Surface` wraps content in glass, solid, or elevated styles. Use semantic elements around surfaces when their content needs a landmark or heading association.
- `Badge` couples neutral, success, warning, danger, or information colors with visible text.
- `Input` uses an explicit label, optional description and error, and native input attributes. It merges description and error associations with any caller-supplied `aria-describedby`.
- `BrandMark` combines a decorative medical cross with the provisional MEDREG wordmark.

## Accessibility requirements

- Target WCAG 2.2 AA. Normal text needs at least 4.5:1 contrast, large text at least 3:1, and essential control boundaries and visual states at least 3:1 where the non-text contrast criterion applies. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- Use native semantics and persistent labels for actions and fields. Make all workflows keyboard-operable and keep focus visible and unobscured. Give meaningful table headers and expose sort and selection state to assistive technology.
- Pair color with text or another clear indicator for validation, selection, and status. Keep layouts usable with text resizing, zoom, and narrow viewports. Provide controlled horizontal scrolling for wide worksheet tables.
- Use plain Romanian for instructions, error messages, and confirmations. Keep loading and progress messages understandable and announce relevant changes accessibly.
