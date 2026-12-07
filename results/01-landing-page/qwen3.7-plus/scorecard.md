# Scorecard — Task 01 (landing page) — qwen3.7-plus

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen3.7-plus |
| Date | 2026-12-06 |
| Duration | 140.5 s |
| Exit status | 0 |
| Tokens | in 24 / out 7,916 / reas 309 / cacheRead 51,090 / cacheWrite 19,917 |

## Automated checks
`check.mjs`: **PASS** — 0 violations, 0 warnings. 20,438 bytes, 656 lines (smallest page of the suite).

## Rubric scores (reviewer: chat agent on qwen3.8-flash#low, code-inspection basis)
| Axis | Score | Evidence / notes |
|---|---|---|
| 1 Visual design & polish | 4 | Cohesive ember/gold palette, custom SVG crown + 4 hand-drawn icons, clamp hierarchy; competent but modest — one gradient does all the scenery |
| 2 Theme coherence | 4 | Dark fantasy sustained via Georgia serif + consistent vars; single type system, thin atmosphere vs dual-font pages |
| 3 Copy quality | 4 | Original, evocative, zero placeholders; docked for immersion-breaking meta disclaimer ("No actual product exists") |
| 4 Interactions | 4 | Exactly the 2 required, both correct (canvas embers, spec toggle); no dpr scaling, no aria-pressed, no reduced-motion handling |
| 5 Responsiveness | 5 | Breakpoints 600/380; 320px math passes (toggle ≈278px vs 288px box); no overflow |
| 6 Technical & self-containment | 5 | Valid, fully inline, no error-prone paths; content survives JS-off (default-open pattern) |

**Total: 26 / 30**

Functional bugs: none.

## Verdict
Ties qwen3.6-flash's 26: minimalism executed well, stops exactly at the requirements — no bugs, no ambition surplus. The 28+ tier is separated by design ambition and fallback engineering (reduced-motion, aria states, dpr), which this page doesn't attempt. Fastest cloud T01 (140 s) and leanest tokens (8.2k).
