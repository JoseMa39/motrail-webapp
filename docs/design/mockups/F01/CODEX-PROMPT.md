# F01.1 — Visual Refinement

Read `AGENTS.md`, the existing feature specifications and `docs/features/F01.1.md`. Inspect the current frontend implementation and the reference HTML, CSS, PNGs and `DESIGN.md` in `docs/design/mockups/F01/`.

The references are the approved initial visual direction, not production code. Adopt the navy navigation, orange primary actions, turquoise voice accent, compact metrics, semantic status labels and mobile hierarchy. Keep the original MotRail assets. Apply changes to shared semantic tokens, layout and reusable components so future features inherit the same identity. Where earlier brand/UI guidance conflicts with the newly approved primary action or navigation treatment, update the relevant documentation and tokens; preserve the original brand artwork.

Preserve existing routes, mock data, business behavior, data models, accessible navigation, light/dark/system theme behavior and internationalization. All user-facing content remains Spanish (es-ES); technical content remains English. Preserve future-action placeholder routes and labels. Do not hardcode the screenshot demo values, remove existing information, introduce new business features, or rebuild the app from scratch. Use the existing stack and dependencies.

First provide a concise plan listing affected files, reusable components, baseline visual differences, any proposed deviations, and validation strategy. Stop for owner approval before modifying code.

After approval, implement incrementally. Run existing lint, typecheck, tests and build, verify responsive and theme behavior, compare actual screenshots at 1440×1000 and 390×844 in light and dark themes, and report real results and known limitations. Update affected documentation; mark the feature complete only after review.
