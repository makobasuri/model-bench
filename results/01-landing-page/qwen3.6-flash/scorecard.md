# Scorecard — Task 01 (landing page) — qwen3.6-flash

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen3.6-flash |
| Date | 2026-12-06 |
| Duration | 76.5 s |
| Exit status | 0 |
| Tokens | in 12 / out 8,377 / reas 336 / cacheRead 11,907 / cacheWrite 20,158 |

## Automated checks
`check.mjs`: **PASS** — 0 violations, 0 warnings. 24,658 bytes, 464 lines.

## Rubric scores (code review basis; no browser rendering in harness)
| Axis | Score | Evidence / notes |
|---|---|---|
| 1 Visual design & polish | 4 | Cohesive gold/ember/blood palette, fixed blur nav, gradient CTA, hover lifts, SVG crown with SMIL sparkles, canvas embers with glow. Professional but fewer deliberate layers than the best runs (no gradient type, no scene art, single serif for display+body) |
| 2 Theme coherence | 4 | Consistent dark-fantasy identity across all sections; typographic pairing absent (Georgia everywhere) |
| 3 Copy quality | 4 | Original, evocative tagline and coherent lore (Six Sovereigns, seven shards, Cinderborn). One contradiction: hero badge "PC Exclusive" vs FAQ "expanding to consoles within the first year" |
| 4 Interactions | 5 | 5 working: canvas embers, spec toggle (correct aria-selected), single-open FAQ accordion (**correct** aria-expanded logic), mobile nav, IO scroll reveal. No functional bugs found |
| 5 Responsiveness | 4 | Breakpoints 768/480, auto-fit grid, stacked lore, hamburger nav, clamp type; long spec values may crowd at 320px but no overflow expected |
| 6 Technical & self-containment | 5 | Zero external refs (auto-verified), valid HTML, no expected console errors. Minor: no reduced-motion support, no DPR canvas scaling, canvas runs while tab hidden |

**Total: 26 / 30**

## Verdict
Strong, clean, correct page in 76 seconds — interactions flawless (notably the aria logic bonsai got wrong), design good but less ambitious. Copy has one internal contradiction. Excellent speed/quality ratio for a two-gens-old small model.
