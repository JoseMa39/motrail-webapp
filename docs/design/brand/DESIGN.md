# MotRail — Car and sound wave

## Identity
Brand: MotRail (capital M and R). Provisional tagline: Every vehicle leaves a trace (English rendering of the original Spanish tagline). Concept: automotive, voice, AI and data; avoid suggesting a car audio service. The original PNG is the approved visual direction; v2 SVGs are traced directly from its contours using three flat colors. Wordmark lettering is outlined and font-independent. These are not original agency vectors. Existing artwork with the Spanish tagline is retained unchanged; use the supplied tagline-free wordmarks for F00. Product copy follows ADR 010 and uses Spanish (Spain, `es-ES`).

## Color
Primary #0B2D5B; orange #F97316; secondary #00B8C5. Use blue for primary actions and navigation, orange for accents and secondary color for charts and details. Do not rely on color alone for status. Brand colors are not necessarily suitable for small text. Use semantic roles from tokens.json and tokens.css. Use dark logo variants in dark mode; monochrome variants are intended for the indicated backgrounds.

## Logo
Clear space: one quarter of symbol height on all sides. Recommended minimum lockup width: 220 px; below this, use the symbol alone. Tagline optional; omit from small headers. Icons: 32/48 for favicon, 180 for Apple touch, 192/512 for PWA. Do not distort, rotate, add shadows or recolor outside the palette.

## Typography and system
Inter (self-host if added; font files not distributed), system-ui fallback. Body 16/24, labels 14/20, captions 12/18, headings 24/32 and 32/40; weights 400/500/600/700. Spacing 4,8,12,16,24,32,48,64 px. Radii 6/10/16. Lucide icons 20–24, stroke 2. Borders 1 px, subtle shadows.

## Layout and components
Desktop ≥1024: 240 px sidebar, 64 px header, content max 1440 px, 32 px padding. Tablet: collapsible sidebar. Mobile: 56 px header, bottom navigation with at most four destinations, 16 px padding, thumb-accessible key actions. Do not hide critical actions. Forms: visible labels, inline messages and error summary. Solid blue primary button, outlined secondary, red destructive action with confirmation. Inputs 44–48 px, summary cards, vehicle list, quotation statuses with text and icon. Tables on desktop, cards on mobile.

## Accessibility
Target WCAG 2.2 AA: normal text contrast ≥4.5:1, large ≥3:1; visible focus, full keyboard access, preferably 44×44 touch targets, reduced motion, accessible labels and status not indicated by color alone. Validate actual combinations with axe and manual tests before publication; compliance has not been certified.

## UX examples
Workshop dashboard: New quotation CTA, pending/approved/ready counters, recent activity. Vehicle registration: manual plate entry and optional camera, validate before confirmation. Quotation: editable items, amount, VAT, photos and optional dictation. Public approval: exact summary, version, approve/reject, separate optional consent. Show loading/empty/error/success states; no real personal data in demo. F00 scope takes precedence over these future UX examples.
