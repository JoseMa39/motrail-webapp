# MotRail — F01.1 Visual Refinement

**Status:** approved visual direction; implementation details are proposed and may be adjusted with justification. This is the visual reference for refining F00/F01, not a pixel-perfect mandate.

## Design intent
A recognizable, calm, high-density operational workspace for independent automotive repair workshops in Spain. Put useful information above decorative analytics. Maintain a clear reading hierarchy and make common actions easy to find on a phone.

## Precedence and continuity
This document supersedes the earlier *blue primary action / generic light sidebar* guidance for the application shell and shared primary action role. It does not replace the approved logo or brand identity. Update shared semantic tokens and relevant existing design documentation consistently, including any outdated primary-button guidance. Retain the technology stack, existing routes, mock services, data contracts, theme modes (system/light/dark), and translation infrastructure. Do not introduce business functionality.

## Layout
| Role | Desktop | Tablet | Mobile |
| --- | --- | --- | --- |
| Breakpoint | >=1024 px | 768–1023 px | <=767 px |
| Navigation | 240 px navy sidebar | 72 px rail or existing accessible collapsible nav | Fixed bottom bar, four destinations |
| Header | 64 px | 64 px | 60 px, sticky |
| Content padding | 32 px | 24 px | 16 px horizontal, 18 px top |
| Content max width | 1264 px including padding | Fluid | Fluid |
| Metrics | Four equal columns | Two columns | Two columns |
| Main panels | 1.35:1 columns | Adapt to available space | Single column |
| Bottom navigation | — | — | 44 px minimum targets plus safe-area inset |

Use these dimensions as initial targets; prefer robust responsive layout to fixed widths. Check 320, 390, 768, 1024, 1440 and wide desktop. Sidebar has approved dark wordmark even in light mode, workshop name, active destination with orange icon, settings and workshop profile display at the bottom. Mobile header uses original wordmark, theme control and profile display. Keep the existing theme choice including system mode; the static reference only demonstrates a light/dark toggle. Do not invent account actions or notification features. Tablet icon-only navigation must retain accessible names and tooltips or labels.

## Dashboard hierarchy
1. Workshop identity, compact greeting and demo indication.
2. Four operational counters: pending approvals, repairs in progress, ready for collection, active vehicles. Use existing data source; do not hardcode counts in production.
3. Full-width orange primary action, then two equal secondary actions (vehicle registration and voice quotation). Keep future actions explicitly marked `Próximamente` and preserve existing route behavior. Turquoise accent for voice icon.
4. `Requiere tu atención`: combine existing pending approvals and ready-for-collection entries visually, with clear status labels, identifiers and amounts when applicable. Retain all available timestamps and other information from existing F01, even where the screenshot abbreviates them. No status-changing actions.
5. Existing recently approved quotations and recent activity. Desktop shows activity to the right; mobile stacks all content, with no hidden data. Each activity event uses a corresponding icon and semantic color.

## Shared semantic palette
| Token role | Light | Dark |
| --- | --- | --- |
| App background | #F4F6F9 | #101B2B |
| Surface | #FFFFFF | #172638 |
| Foreground | #0B2D5B | #EAF1FB |
| Muted text | #52647A | #B0C0D4 |
| Border | #DFE5ED | #34465D |
| Sidebar | #0B2D5B | #0B203B |
| Primary action | #F97316 | #F97316 |
| Primary foreground | #172334 | #172334 |
| AI brand accent | #00B8C5 | #00B8C5 |
| AI readable foreground | #00777F | #81E6EC |
| Pending text / fill | #92400E / #FFF2DC | #FFD397 / #49331E |
| In-progress text / fill | #1D4ED8 / #EAF1FF | #B2CCFF / #233B60 |
| Success text / fill | #166534 / #E5F5EA | #9BE4B5 / #1E4636 |
| Neutral metric text / fill | #0B2D5B / #E6EDF5 | #C8D9EE / #293D55 |

Use semantic tokens rather than raw page-specific color values. Keep turquoise brand accents separate from readable AI foregrounds. Do not use white normal-sized text on the orange CTA. Statuses always include text, not color alone. Validate hover, focus, disabled and destructive states in both themes. Reuse existing destructive/error tokens if accessible.

## Typography and components
Use existing Inter/system fallback, no new font dependency. Desktop heading 32px, mobile heading 25px; panel headings 14–15px; body 14–16px, metadata 11–13px where readable. Reference screenshots use compact metadata; increase it if needed for real workshop usage. Use 4/8/12/16/24/32px spacing rhythm, 8–12px component radii, thin borders, subtle shadows. Metrics approximately 100px desktop and 76px mobile; use minimum heights rather than clipping. Buttons minimum 48px, accessible touch targets at least 44px. Reuse existing Lucide icons and shadcn primitives. Reference SVG icons are only illustrative. Respect text scaling, long labels and safe-area insets. Keep keyboard navigation, visible focus, screen-reader names, loading/empty/error states and reduced-motion behavior.

## Visual review
Use `desktop.png` and `dark.png` (1440×1000), `mobile.png` and `mobile-dark.png` (390×844) for initial comparison. The HTML reference is responsive and can be scrolled; screenshots deliberately represent the first viewport. All demo values are illustrative. No new backend, notifications, profile editing, recording or analytics. Do not copy static markup into production or hardcode translations. The production theme selector and navigation remain functional. Verify WCAG 2.2 AA contrast and keyboard behavior in the actual implementation; the reference is not an accessibility certification.
