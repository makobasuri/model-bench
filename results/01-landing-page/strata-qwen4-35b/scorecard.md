# Scorecard — Task 01 (landing page) — strata-qwen4-35b

## Run metadata
| Field | Value |
|---|---|
| Task | 01-landing-page |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs (bare default agent, no variant) |
| Label | strata-qwen4-35b |
| Date | 2026-12-11 |
| Session ID | ses_d98ceeb6bffe20gnD0aJ4dxQ1y |
| Duration | 366.2 s |
| Exit status | 0 (self-terminated) |
| Config | Strata on host :8080 (not the documented :8081), UD-IQ4_XS, 131,072 ctx, single slot, MTP sidecar default-on, --vram-elastic reserve 1536 MiB; nonce-prefixed prompt |

## Tokens
| Type | Count |
|---|---|
| Input | 11,895 |
| Output | 20,364 |
| Reasoning | 16,404 |
| Cache read | 614,195 |
| Cache write | 0 |

## Automated checks
| Check | Result | Detail |
|---|---|---|
| File existence | PASS | index.html present, 41,576 bytes, 996 lines |
| External-reference scan | PASS | 0 violations, 0 warnings (data-URI favicon only) |
| Structural pre-check | PASS | viewport meta, 2 inline script blocks (7,787 JS bytes), 1 style block |

## Rendering evidence (headless Chromium, playwright-core 1.66)
- Widths 320/375/768/1280: **no page-level horizontal scroll at any width**; zero console/page errors at every width. All out-of-viewport elements are either the off-screen skip-link (a11y pattern) or the spec table inside its `overflow-x:auto` scroll container — the same contained-scroll pattern as the 30/30 anchor (qwen4-max-xhigh).
- 320px: segmented toggle fits the viewport (left 1, right 319 of 320) — **the recurring Qwen-family 320px toggle-overflow blind spot is absent** (flex-wrap + ≤640px media query hides the unselected spec column). Toggle swaps columns correctly at 320px; FAQ opens without overflow.
- Scroll-through at 1280 and 320: all 11 `.will-reveal` elements reveal (opacity 1), every section's text present; anchor-load at `#specs` reveals correctly. (Blank mid-page areas in a naive full-page screenshot are an IntersectionObserver capture artifact, not a user-facing defect — verified by scroll-through.)
- JS-off at 320/1280: all sections readable (reveal gating is `.js`-class-conditional — no blackout; this is the defect bonsai's 65k r2 page had, and it is absent here). Minor gaps: FAQ answers stay collapsed (max-height:0 needs JS) and the CTA button is inert without JS. Comparable in severity to the 30/30 anchor's JS-off gaps (mobile nav panel + spec toggle display:none).
- Reduced motion: 0 running animations; CSS neutralizes animations/transitions, reveals show immediately, canvas draws a single static frame.
- Interaction suite: **16/16 targeted checks pass** — spec toggle (aria-pressed, column dimming to 0.38, mobile column swap), single-open FAQ accordion with correct polarity (aria-expanded/aria-controls/role=region), CTA toast (role=status, aria-live=polite, auto-hide 3.2 s), ember canvas animates (642 sampled pixel diffs) and pauses off-screen/hidden-tab by design, skip link focusable and visible on focus.

## Rubric scores (reviewer: orchestrating frontier session, heavy agent on alibaba-token-plan/qwen4-max; rendering/interaction evidence from headless Chromium)
| Axis | Score | Evidence / notes |
|---|---|---|
| 1 Visual design & polish | 5 | Gradient-clipped display title, floating crown emblem, dual type system (Palatino display / system-ui body), custom SVG feature icons and lore art (ash isles, fire cracks), hover glows, ornaments, segmented control — deliberate and refined in screenshots at desktop and 320px |
| 2 Theme coherence | 5 | Unified ember/gold/violet palette via CSS custom properties; dark-fantasy voice sustained in every section and in microcopy ("Descend", "Whispers from the Ash", toast: "The call is answered. Your wish is recorded in ember.") |
| 3 Copy quality | 5 | "The crown lies broken. The embers remember." — distinctive, evocative, zero filler; lore (Valdris, Nine Days of Fire, Archivist Solen quote) internally consistent; dates reconcile (© 2026, release 2027); no placeholder text |
| 4 Interactions | 5 | 5 interactions, all verified working with correct ARIA and no console errors; reduced-motion static canvas; single-open accordion with correct polarity; resize handling for open panels |
| 5 Responsiveness | 5 | Empirically clean 320→1280 (no page h-scroll, no clipped controls); spec table uses a legitimate scroll container (anchor-equivalent); JS-off content visible except FAQ answers/CTA (minor, disclosed above, anchor-comparable) |
| 6 Technical & self-containment | 5 | check.mjs 0 violations; strong semantics (skip link, aria-labelledby sections, table caption+scope, h3>button FAQ, role=group segmented, focus-visible styles); zero console errors; reduced motion respected |

**Total: 30 / 30**

## Verdict
Flawless suite-grade page: matches the two 30/30 cloud anchors (qwen4-max#xhigh, deepseek-v4.1-flash) and avoids both recurring local-model defects — the Qwen-family 320px toggle overflow and bonsai's JS-off reveal blackout. Built in 366 s (vs bonsai's 790–1,164 s) with 36.8k out+reasoning tokens. n=1: adjacent-page scores carry ±2 reviewer/run noise, but the categorical robustness checks (overflow, JS-off, ARIA polarity, console) are all empirically clean.
