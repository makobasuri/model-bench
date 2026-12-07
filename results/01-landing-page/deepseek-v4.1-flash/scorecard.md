# Scorecard — Task 01 (landing page) — deepseek-v4.1-flash

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/deepseek-v4.1-flash |
| Date | 2026-12-06 |
| Duration | 822.9 s (~13.7 min) |
| Exit status | 0 |
| Tokens | in 138,201 / out 45,096 / reas 53,019 / cacheRead 6,449,536 / cacheWrite 0 |

## Automated checks
`check.mjs`: **PASS** — 0 violations, 0 warnings. 79,478 bytes, 2,383 lines (largest page of the suite).

## Rubric scores (reviewer: chat agent on qwen3.8-flash#low, code-inspection basis)
| Axis | Score | Evidence / notes |
|---|---|---|
| 1 Visual design & polish | 5 | Angular clip-path buttons, gradient-clipped title, data-URI film grain, SVG terrain/crown/artifact scenes, spotlight-tracking cards, token+clamp spacing system |
| 2 Theme coherence | 5 | Fully committed ember/gold-on-ink palette, unified serif/sans pairing across every section incl. footer |
| 3 Copy quality | 5 | Distinctive consistent lore ("Nine kingdoms", "Fragment I of IX"); Steam Deck claims reconciled via specs note; zero filler |
| 4 Interactions | 5 | 9 correct behaviors: header scroll, menu (aria+Escape+resize), spec toggle (aria-pressed), single-open FAQ (correct aria), IO reveals w/ fallback, form validation w/ cooldown, year, DPR-aware sprite ember canvas with pointer repulsion + visibility pausing + reduced-motion static frame |
| 5 Responsiveness | 5 | 6 breakpoints incl. 380px tier; table widths/fonts retuned; no 320px overflow |
| 6 Technical & self-containment | 5 | html.js gating, noscript FAQ override, valid landmarks/ARIA, null-guarded DOM refs |

**Total: 30 / 30**

Nits (outside rubric): mobile nav hidden with JS off at ≤860px (footer links mitigate); one unused gradient def.

## Verdict
Matches the qwen4-max#xhigh 30/30 anchor and arguably exceeds it: more sophisticated particle system, zero broken logic, size earns its place (no bloat). A "small" cross-family model producing flagship-grade creative work — the suite's biggest surprise so far. Cost: slowest T01 of the suite (13.7 min) and an unusual billing profile (no cache writes, 138k fresh input).
