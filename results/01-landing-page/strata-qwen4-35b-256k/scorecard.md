# Scorecard — Task 01 (landing page) — strata-qwen4-35b-256k

## Run metadata
| Field | Value |
|---|---|
| Task | 01-landing-page |
| Model ID | strata/qwen4-35b-a3b-ud-iq4_xs (bare default agent, no variant) |
| Label | strata-qwen4-35b-256k |
| Date | 2026-12-12 |
| Session ID | ses_d96faff75ffe5ID1tPPSRKKFqv |
| Duration | 120.2 s |
| Exit status | 0 (self-terminated) |
| Config | Strata on host :8080, UD-IQ4_XS, **262,144 ctx** (raised from 131,072; verified via /v1/models n_ctx), output limit held at 16,384 so ctx is the only intended variable; nonce-prefixed prompt; OPENCODE_CONFIG override /tmp/opencode/strata-8080.json |

## Tokens
| Type | Count |
|---|---|
| Input | 8,833 |
| Output | 12,050 |
| Reasoning | 185 |
| Cache read | 68,823 |
| Cache write | 0 |

Note: reasoning collapsed vs the 128K run (16,404 → 185) while quality held at 30/30. See FINDINGS.md addendum — behavioral variance at n=1, not a serving-speed measurement.

## Automated checks
| Check | Result | Detail |
|---|---|---|
| File existence | PASS | index.html present, 31,773 bytes, 830 lines |
| External-reference scan | PASS | 0 violations, 0 warnings; 0 `http(s)://` occurrences in file |
| Structural pre-check | PASS | viewport meta, 1 inline script block (6,318 JS bytes), 1 style block; no duplicate ids |

## Rendering evidence (headless Chromium, playwright-core 1.66; evidence dir /tmp/opencode/pw/strata-t01-256k, sanitized summary in rendering-evidence.json)
- Widths 320/375/768/1280: **no page-level horizontal scroll at any width** (docScrollW == viewport at every width); zero console/page errors at every width. The 22 offenders at 320px / 16 at 375px are all spec-table elements (table/caption/thead/tbody/tr/th/td, min-width 560px) clipped by the `.spec-table-wrap` `overflow-x:auto` container — the same contained-scroll pattern as the 30/30 anchor. Wrapper scrolls independently (scrollLeft 200 applied, document stays 320).
- 320px: segmented toggle fits (btnMin left 20 / btnRec right 300 of 320) and works — **the recurring Qwen-family 320px toggle-overflow blind spot is absent again** (≤400px media query shrinks padding/font).
- Interaction suite: **26/26 targeted checks pass** — spec toggle (aria-pressed polarity, highlight-min/highlight-rec class swap, caption label minimum↔recommended, active column color rgb(255,179,71) vs inactive rgb(168,154,133), reversible, works at 320px); single-open FAQ accordion with correct polarity + keyboard Enter activation; CTA click feedback ("Ember Sealed ✦") auto-reverting after ~1.8 s; ember canvas animates (83,510 sampled diff bytes in bottom strip), bitmap frozen while hero off-screen (IntersectionObserver pause), resumes on scroll back; footer #specs anchor lands at section top.
- JS-off at 320/1280: all five sections + footer fully visible (textLen 3,635, hiddenBig 0). This design has **no reveal-on-scroll gating at all**, so the bonsai-65k JS-off blackout defect is structurally impossible here. Minor gaps (disclosed, anchor-comparable): FAQ answers stay collapsed (max-height:0 needs JS) and the CTA is inert without JS.
- Reduced motion: 0 running animations; transitions neutralized via media query; canvas draws a static ember scatter instead of animating.
- Design differences vs the 128K page (both 30/30): simpler art direction — no skip link, no toast (CTA text feedback instead), no reveal animations, both spec columns always visible with highlight-swap instead of column dimming/mobile swap. None is rubric-required; a11y otherwise strong (aria-pressed/expanded/controls, role=group/region, scope/caption on table, focus-visible styles, aria-hidden decorative art).

## Rubric scores (reviewer: orchestrating frontier session, heavy agent on alibaba-token-plan/qwen4-max; rendering/interaction evidence from headless Chromium, calibrated vs the 30/30 qwen4-max-xhigh anchor and the 128K strata page)
| Axis | Score | Evidence / notes |
|---|---|---|
| 1 Visual design & polish | 5 | Gradient-clipped ember display title, ridge-line SVG silhouette under hero, four SVG-icon feature cards, shattered-crown-over-burning-keep lore art, dual type system (Georgia serif display / system-ui body), consistent spacing and hover glows — deliberate and refined at desktop and 320px. Minor nit: desktop hero title stacks to 5 lines with an orphan "THE"; reads as intentional poster stacking, not a defect |
| 2 Theme coherence | 5 | Unified ember/ash/blood/gold palette via CSS custom properties sustained across every section; dark-fantasy voice in headings, lore, FAQ and footer; atmospheric hero glow + canvas embers |
| 3 Copy quality | 5 | "The crown is broken. Its fire still burns — and it remembers every name it has claimed." / "Fire does not inherit. Fire chooses." / "something wearing the crown's absence is waiting to be crowned" — distinctive, evocative, zero filler; dates reconcile (© 2026, coming 2027); footer joke on-theme |
| 4 Interactions | 5 | 4 working interactions (spec toggle, FAQ accordion, CTA feedback, ember canvas), 26/26 checks, correct ARIA polarity, keyboard-operable, IO-paused canvas, zero console errors |
| 5 Responsiveness | 5 | Empirically clean 320→1280: no page h-scroll, toggle fits at 320px, table overflow legitimately contained; JS-off content visible except FAQ answers/CTA (minor, disclosed, anchor-comparable) |
| 6 Technical & self-containment | 5 | check.mjs 0 violations; zero console/page errors in every pass; no duplicate ids; strong semantics; reduced motion respected |

**Total: 30 / 30**

## Verdict
Flawless again at 256K ctx — same score as the 128K run with a simpler, smaller page (31.8 KB vs 41.6 KB) and 99% less reasoning. Both recurring local-page defects remain absent. Quality is robust to the context change; the reasoning-budget collapse is the notable behavioral delta (see FINDINGS.md).
