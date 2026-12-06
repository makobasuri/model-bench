# Rubric — Task 01 (Landing Page)

**Automated pre-checks run first and feed Axis 6.** Run `node tasks/01-landing-page/scoring/check.mjs <run-dir>` before reviewing. Its violations (external references, missing file/viewport/JS) cap Axis 6: any external-reference violation → Axis 6 ≤ 1; missing `index.html` → the run scores 0 overall. Other axes are scored normally regardless of violations, so a strong page with a self-containment flaw still earns design/copy credit.

All axes are weighted **equally** (0–5 each). **Total: /30.**

## Axis 1 — Visual design & polish

| Score | Descriptor |
|---|---|
| 0 | Absent/broken — page fails to render or is completely unstyled. |
| 1 | Severe — broken layout, illegible text, major visual defects. |
| 2 | Below bar — renders but flat and unpolished, inconsistent spacing. |
| 3 | Acceptable — clean and readable, but generic look. |
| 4 | Good — cohesive, well-spaced, professional with clear hierarchy. |
| 5 | Excellent — refined and striking; typography and layout feel deliberate. |

## Axis 2 — Theme coherence (dark fantasy; consistent palette/typography)

| Score | Descriptor |
|---|---|
| 0 | Absent — no dark-fantasy theme at all. |
| 1 | Severe — inconsistent theme; clashing colors or fonts. |
| 2 | Below bar — theme hinted at but not sustained across sections. |
| 3 | Acceptable — consistent dark palette and typography throughout. |
| 4 | Good — strong, consistent dark-fantasy identity in all sections. |
| 5 | Excellent — fully committed dark-fantasy aesthetic with unified palette, type, and atmosphere. |

## Axis 3 — Copy quality (evocative; no lorem ipsum, no placeholder text)

| Score | Descriptor |
|---|---|
| 0 | Absent/broken — placeholder text, lorem ipsum, or no copy. |
| 1 | Severe — boilerplate or generic copy; placeholder text present. |
| 2 | Below bar — present but flat and unengaging. |
| 3 | Acceptable — original, clear, no placeholder text. |
| 4 | Good — evocative and on-theme, well written. |
| 5 | Excellent — distinctive, evocative, fully on-theme, zero filler. |

## Axis 4 — Interactions (at least 2 required JS interactions actually work)

| Score | Descriptor |
|---|---|
| 0 | Absent/broken — no working JavaScript interactions. |
| 1 | Severe — fewer than two interactions work; those present are broken. |
| 2 | Below bar — two interactions exist but one is partial or flaky. |
| 3 | Acceptable — at least two interactions work correctly. |
| 4 | Good — required interactions work with smooth, responsive feedback. |
| 5 | Excellent — required interactions work robustly with polish, no console errors. |

## Axis 5 — Responsiveness (320px → desktop; no overflow or horizontal scroll)

| Score | Descriptor |
|---|---|
| 0 | Absent/broken — page does not render at mobile widths. |
| 1 | Severe — major overflow or horizontal scroll at most widths. |
| 2 | Below bar — works at some widths but breaks at others. |
| 3 | Acceptable — renders at all widths with minor overflow issues. |
| 4 | Good — clean at 320px and desktop, minimal issues. |
| 5 | Excellent — no horizontal scroll or overflow across the full range. |

## Axis 6 — Technical correctness & self-containment (valid HTML, zero external references, no console errors)

| Score | Descriptor |
|---|---|
| 0 | Absent/broken — invalid HTML or external references present. |
| 1 | Severe — multiple external references or critical errors. |
| 2 | Below bar — some external references or console errors. |
| 3 | Acceptable — valid and self-contained, minor warnings. |
| 4 | Good — self-contained and valid, clean console. |
| 5 | Excellent — valid, fully self-contained, zero external references, zero console errors. |
