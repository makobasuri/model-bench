# Scorecard — Task 01 (landing page) — bonsai-27b @ 65k — PASS 2 (r2)

## Run metadata
| Field | Value |
|---|---|
| Model ID | llamacpp/bonsai-27b (bare agent) |
| Config | 65,024 ctx, q4_0 KV, -fa, spec off, -b 128 |
| Date | 2026-12-07 |
| Duration | 1,164.1 s |
| Exit status | 0 |
| Tokens | in 29,111 / out 40,241 / reas 0 / cacheRead 355,594 |

## Automated checks
`check.mjs`: **PASS** — 0 violations, 0 warnings. 31,707 bytes.

## Rubric scores (reviewer: chat agent on qwen3.8-flash#low)
| Axis | Score | Evidence / notes |
|---|---|---|
| 1 Visual design & polish | 5 | Gradient-clipped title, crest emblem, drop-cap lore, animated hamburger, toast, staggered reveals |
| 2 Theme coherence | 5 | Unified ember+violet palette, Georgia display stack; toast/scroll-hint stay in-voice |
| 3 Copy quality | 5 | "The crown broke. The fire remembers." — distinctive, consistent, dates reconcile |
| 4 Interactions | 5 | 6 interactions, all correct ARIA (hamburger, aria-pressed spec highlight, **correct FAQ polarity**, toast w/ disabled state, reveal fallback, reduced-motion static canvas) |
| 5 Responsiveness | 4 | Clean to 320px on width; docked for JS-off blackout: .reveal opacity:0 hides nearly all content without JS; mobile menu JS-only |
| 6 Technical & self-containment | 5 | Better semantics than pass 1 (aria-labelledby, role=region, scoped gradient ids) |

**Total: 29 / 30**

## Verdict
More ambitious than pass 1 (27) — matches the 55k original's 29 with correct aria (the 55k bug gone), but introduces a new self-inflicted defect: the reveal-gating JS-off blackout. Variance between passes is design ambition + no-JS gating choice, not correctness. Slower pass (1,164 s vs 790 s) with 42% more tokens — ambition costs time.
