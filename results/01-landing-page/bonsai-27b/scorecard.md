# Scorecard — Task 01 (landing page) — bonsai-27b

## Run metadata
| Field | Value |
|---|---|
| Task | 01-landing-page |
| Model ID | llamacpp/bonsai-27b |
| Date | 2026-12-06 |
| Session ID | see run-meta.json |
| Duration | 959.5 s (~16 min) |
| Exit status | 0 |
| Tokens | in 41,167 / out 30,531 / reas 0 / cacheRead 323,933 |

## Automated checks
`check.mjs`: **PASS** — 0 violations, 0 warnings. index.html 41,962 bytes, 1,206 lines, 1 inline style block, 1 inline script block (6,951 B JS).

## Rubric scores (review basis: full code review; no browser rendering available in harness)
| Axis | Score | Evidence / notes |
|---|---|---|
| 1 Visual design & polish | 5 | CSS-variable palette, gradient hero title, glow/glass header, pre-rendered sprite particle canvas with DPR scaling, hand-drawn SVG scene art, hover states throughout, drop cap, scroll hint |
| 2 Theme coherence | 5 | Unified ember/gold/void palette + serif display / sans body across every section; crown motif reused in brand, hero, scene art, footer |
| 3 Copy quality | 5 | Original, evocative, internally consistent worldbuilding (Aeloria, Aldric, Ashen Moon; Mute Oracle quote ties to companion list); zero placeholder text |
| 4 Interactions | 4 | 5 implemented (canvas embers, spec toggle w/ column highlight, single-open FAQ accordion, mobile nav, IntersectionObserver reveal w/ fallback). **Bug: FAQ `aria-expanded` set inverted** (`isOpen ? 'true' : 'false'` after toggle) — visual behavior correct, a11y state wrong |
| 5 Responsiveness | 5 | Breakpoints 960/720/520; grid collapses 4→2→1; hamburger nav; spec table in overflow-x wrapper (no page-level scroll); clamp() type; full-width CTAs ≤520px |
| 6 Technical & self-containment | 5 | Zero external refs (auto-verified), strict-mode IIFE, reduced-motion support, visibilitychange pause, IO fallback; no expected console errors |

**Total: 29 / 30**

## Verdict
Exceptional greenfield output for a ternary-quantized local 27B: cohesive dark-fantasy design, original lore, five working interactions, accessible markup (skip link, aria-pressed, scope=col) with one inverted-aria bug. Cost: 16 min / 30.5k output tokens — slow but thorough. Review caveat: scored from code, not rendered pixels.
