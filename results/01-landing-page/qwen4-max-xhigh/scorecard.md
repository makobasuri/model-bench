# Scorecard — Task 01 (landing page) — qwen4-max-xhigh

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen4-max#xhigh |
| Date | 2026-12-06 |
| Duration | 499.2 s (~8.3 min) |
| Exit status | 0 |
| Tokens | in 111 / out 28,329 / reas 45,886 / cacheRead 1,046,370 / cacheWrite 87,718 |

## Automated checks
`check.mjs`: **PASS** — 0 violations, 0 warnings. 57,713 bytes, 1,325 lines.

## Rubric scores (reviewer: chat agent on qwen3.8-flash#low, code-inspection basis, calibrated against prior runs)
| Axis | Score | Evidence / notes |
|---|---|---|
| 1 Visual design & polish | 5 | Tokenized ember/gold/crimson palette, serif-display + sans-body pairing, animated shattered-crown SVG, ruin silhouette with flickering windows, film-grain turbulence overlay, clip-path buttons, gradient-clip title |
| 2 Theme coherence | 5 | Identity sustained across every section; crown motif repeated as CTA watermark; consistent tokens/type system |
| 3 Copy quality | 5 | Original, evocative, zero filler; internally consistent PC/Windows-only + 2027 release (no console contradiction) |
| 4 Interactions | 5 | 8 working behaviors: sticky header, mobile menu (Escape/outside-click/resize close), IO reveal, dpr-aware canvas with visibility+IO pause, animated min/rec/compare spec thumb, FAQ accordion (correct aria logic), synced wishlist+toast with aria-live, auto year |
| 5 Responsiveness | 5 | 7 breakpoints, clamps throughout, overflow-x guard, spec table contained scroll region (min-width only in compare mode); fits at 320px |
| 6 Technical & self-containment | 5 | Zero external refs (inline data URIs), semantic HTML, html.js-gated reveals + noscript block, reduced-motion in CSS AND JS, skip link, focus-visible, keyboard-scrollable table |

**Total: 30 / 30**

Cosmetic nits (not defects): no solid fallback color for gradient-clip title; one `is-done` class without a matching CSS rule (label still updates correctly).

## Verdict
Strongest page of the suite so far: more ambitious than bonsai's 29/30 (which had an aria bug) and dramatically more polished than 3.6-flash's 26/30, with full no-JS/reduced-motion fallbacks neither had. Functionally flawless on inspection. Cost: 8.3 min and 74k out+reas (46k reasoning) — the reasoning effort shows in the interaction depth and accessibility coverage.
