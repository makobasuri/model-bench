# Scorecard — Task 01 (landing page) — qwen3.8-max-xhigh

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen3.8-max#xhigh |
| Date | 2026-12-06 |
| Duration | 1,042.5 s (~17.4 min — slowest T01 of the suite) |
| Exit status | 0 |
| Tokens | in 54 / out 26,359 / reas 21,199 / cacheRead 389,582 / cacheWrite 59,646 |

## Automated checks
`check.mjs`: **PASS** — 0 violations, 0 warnings. 65,530 bytes, 1,928 lines.

## Rubric scores (reviewer: chat agent on qwen3.8-flash#low, code-inspection basis)
| Axis | Score | Evidence / notes |
|---|---|---|
| 1 Visual design & polish | 5 | Gradient-clipped h1, layered hero (mountain SVG, citadel with SMIL flickering windows, rotating rune medallion, sprite canvas embers), noise texture, corner-bracket ornaments, deliberate favicon |
| 2 Theme coherence | 5 | Committed ember/gold/blood palette, dual type system, unified "the fire remembers" motif through form feedback |
| 3 Copy quality | 5 | Exceptional, fully consistent (release date matches hero+FAQ; coherent Valdris/Emberbound lore); zero filler |
| 4 Interactions | 5 | 6 systems all correct: dpr-aware embers w/ visibility+IO pause and reduced-motion static frame, spec toggle w/ aria-pressed+live status, single-open FAQ w/ correct aria pairs, nav w/ Escape-return-focus, IO reveal w/ fallback, validated form |
| 5 Responsiveness | 3 | **320px spec-toggle overflow**: ~345px fixed-flex button row vs 288px content box, no wrap, no media-query relief; masked by overflow-x:hidden. Same failure mode as flash#xhigh. Everything else clean to 320px |
| 6 Technical & self-containment | 5 | Valid, self-contained (data-URI favicon), null-guarded JS; nits: dead CSS rule, aria-label on roleless div |

**Total: 28 / 30**

Functional bugs: (1) 320px toggle clipping; (2) SMIL animations not gated by reduced-motion (CSS override can't stop <animate>); (3) JS-off mobile nav loss (visibility:hidden, no no-JS escape); no skip link.

## Verdict
Design and copy sit in the 30/30 tier, but one real responsive bug plus two robustness gaps land it at 28 — just under bonsai's 29. Notable: the suite's most expensive T01 (17.4 min, 47.6k out+reas) did not buy flawlessness; the 320px overflow is a recurring blind spot across Qwen tiers.
