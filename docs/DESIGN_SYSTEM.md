# Design direction

## Medical Soft Glass UI

Use soft medical pastels, lavender-blue and cyan backgrounds, subtle gradients, white translucent panels, soft shadows, and rounded corners. Pair clean typography with generous spacing, minimal navigation, and clearly labeled actions. Keep translucent surfaces subtle and use opaque or near-opaque backgrounds for tables and other dense content. Commit #01 contains a placeholder. The design system and production interface are future work.

## Preliminary color tokens

| Token          | Hex       | Intended use                            |
| -------------- | --------- | --------------------------------------- |
| Lavender Blue  | `#BCC8E2` | Background and gradient tint            |
| Medical Cyan   | `#C7E4E9` | Background and gradient tint            |
| Ice Blue       | `#EAF4F6` | Light secondary surface                 |
| Soft White     | `#F8FBFD` | Panel or table surface                  |
| Primary Teal   | `#459DAE` | Teal accents and supporting elements    |
| Action Teal    | `#287889` | Candidate for primary actions           |
| Accent Blue    | `#3268D9` | Candidate for focus and links           |
| Primary Text   | `#172132` | Headings and principal body text        |
| Secondary Text | `#687786` | Supporting text where contrast passes   |
| Soft Border    | `#DCE6ED` | Decorative separators and panel borders |

Verify contrast on the final rendered surfaces, including gradients and transparency. Use stronger borders where a control needs a visible boundary, and select text and action color pairs based on measured contrast.

## Typography and geometry

- Use locally bundled Manrope for headings and Inter for controls, body copy, and tables. Include Romanian diacritics in the bundled subsets.
- Use `24px` panel corners, `12px` button corners, and `24px` standard panel spacing. Adapt spacing to small screens while keeping controls easy to distinguish and operate.
- Keep tables quiet and readable. Use consistent alignment and clear headings so clinicians can follow values across rows and columns.

## Accessibility requirements

- Target WCAG 2.2 AA. Normal text needs at least 4.5:1 contrast, large text at least 3:1, and essential control boundaries and visual states at least 3:1 where the non-text contrast criterion applies. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- Use native semantics and persistent labels for actions and fields. Make all workflows keyboard-operable and keep focus visible and unobscured. Give meaningful table headers and expose sort and selection state to assistive technology.
- Pair color with text or another clear indicator for validation, selection, and status. Keep layouts usable with text resizing, zoom, and narrow viewports. Provide controlled horizontal scrolling for wide worksheet tables.
- Use plain Romanian for instructions, error messages, and confirmations. Keep loading and progress messages understandable and announce relevant changes accessibly.
