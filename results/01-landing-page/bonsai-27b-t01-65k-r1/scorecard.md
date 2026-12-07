# Scorecard — Task 01 (landing page) — bonsai-27b @ 65k — PASS 1 (r1)

## Run metadata
| Field | Value |
|---|---|
| Model ID | llamacpp/bonsai-27b (bare agent) |
| Config | 65,024 ctx, q4_0 KV, -fa, spec off, -b 128 |
| Date | 2026-12-07 |
| Duration | 789.6 s |
| Exit status | 0 |
| Tokens | in 30,693 / out 28,325 / reas 0 / cacheRead 379,245 |

## Automated checks
`check.mjs`: **PASS** — 0 violations, 0 warnings. 29,254 bytes.

## Rubric scores (reviewer: chat agent on qwen3.8-flash#low)
| Axis | Score | Evidence / notes |
|---|---|---|
| 1 Visual design & polish | 4 | Cohesive ember/gold system, custom SVG icons, glowing CTAs; conservative — no motion beyond canvas |
| 2 Theme coherence | 5 | Palatino display + sans body, consistent gradients across all sections |
| 3 Copy quality | 4 | Original lore (Vael, Emberwatch, Ashwalk); one awkward sentence; Wishlist CTA scrolls to specs |
| 4 Interactions | 4 | 5 working; **FAQ aria polarity CORRECT** (55k bug did not recur); no aria-pressed on spec buttons; reduced-motion+resize leaves canvas blank |
| 5 Responsiveness | 4 | No overflow to 320px; nav links vanish ≤560px with no hamburger; FAQ dead without JS |
| 6 Technical & self-containment | 5 | Valid semantics, guarded JS, no console-error paths |

**Total: 27 / 30**

## Verdict
Safer, more conventional than pass 2 (29). Correct aria this time; residual weaknesses: no noscript/skip-link, mobile nav gap. vs 55k original (29): within run-to-run noise, no clear config effect on quality; ~18% faster (790 s vs 959 s).
