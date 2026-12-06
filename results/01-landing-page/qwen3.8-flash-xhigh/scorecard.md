# Scorecard — Task 01 (landing page) — qwen3.8-flash-xhigh

## Run metadata
| Field | Value |
|---|---|
| Model ID | alibaba-token-plan/qwen3.8-flash#xhigh |
| Date | 2026-12-06 |
| Duration | 442.3 s (~7.4 min) |
| Exit status | 0 |
| Tokens | in 108 / out 23,365 / reas 15,094 / cacheRead 736,256 / cacheWrite 52,266 |

## Automated checks
`check.mjs`: **PASS** — 0 violations, 0 warnings. 53,267 bytes, 1,125 lines. (Auto-scan doesn't catch layout overflow or JS-off behavior — manual review did.)

## Rubric scores (reviewer: chat agent on qwen3.8-flash#low, code-inspection basis)
| Axis | Score | Evidence / notes |
|---|---|---|
| 1 Visual design & polish | 4 | Polished, cohesive, gradient title + custom crown emblem + ridge silhouette, but conventional vocabulary (rounded cards, pill badges) |
| 2 Theme coherence | 4 | Warm ember/gold/bone palette holds; cold-blue "Hollow" card is a visible (if motivated) palette departure |
| 3 Copy quality | 4 | Evocative, internally consistent voice, BUT placeholder residue: 4 dead href="#" footer links + aria-label "Age rating placeholder" |
| 4 Interactions | 4 | 6 interactions correct with JS on (FAQ aria+resize recompute, 3-state spec toggle, canvas w/ pauses); no Escape-close on menu; **with JS off all .reveal content stays opacity:0 — page below hero invisible, no noscript fallback** |
| 5 Responsiveness | 3 | **3-button spec control overflows at ≤~380px, clipping "Recommended"** (no small-width tier; overflow-x:hidden masks it); spec-table→cards idea good |
| 6 Technical & self-containment | 5 | Valid, self-contained, shared SVG defs, null-guarded refs, no console-error paths |

**Total: 24 / 30**

Functional bugs: (1) seg-control overflow <380px; (2) JS-off dead zone (13 blocks invisible); (3) dead footer links scroll-to-top.

## Verdict
Bonsai-tier design ambition dragged down by concrete, user-hittable defects — the reasoning effort (15k reas) didn't buy robustness: no skip link, no noscript path, placeholder residue. Scores below qwen3.6-flash's defect-free 26 despite richer design. Cautionary data point: xhigh ≠ automatically better on creative tasks.
