# Model Bench

A reusable 3-task benchmark harness for answering a practical question:
**what work can each model actually be trusted with, and at what speed and cost?**
Designed for comparing small/local models against provider tiers — but it works
for any models you can reach through OpenCode.

This repo ships the harness (task kits, runner, graders, rubrics) and one
worked example ([FINDINGS.md](FINDINGS.md): a 7-model run including a
ternary-quantized local 27B). **Your scores will differ; the interpretation
guidance below is the part that transfers.**

## What each task actually discriminates

| Task | Measures | Discrimination profile |
|---|---|---|
| 01 — landing page | Greenfield creative build + robustness engineering (responsive, a11y, JS-off behavior) | Graded spread. Subjective rubric; ±2 points is reviewer/run noise. Real defects (overflow, broken logic) are signal |
| 02 — debugging | Bounded brownfield fix: 5 planted bugs, failing tests, tests untouchable | **Saturates at the top** — competent models all fix everything. Value: catches discipline slips (out-of-scope edits, test tampering) and measures speed. If all your models score ~100, it is a regression check, not a ranking |
| 03 — log extraction | Long-horizon precision: messy log → exact JSON+CSV, self-validation | **Categorical separator** — models either converge to a perfect/near-perfect result or fail (loops, context exhaustion, silent format-dropping). Among strong cloud models it saturates; then speed/tokens are the differentiators |

## How to read results (signal vs noise)

- **n=1 runs are demonstrations, not rankings.** LLM output is stochastic;
  a 1–3 point gap on a /30 rubric can reorder on a re-run. For ranking, run
  n≥3 per cell and compare distributions.
- **Categorical failures are signal at any n.** A crashed/DNF run, a silently
  wrong parser, tampered tests — these replicate and they matter operationally.
- **Equal quality → compare wall-clock and tokens.** A 5–17× speed/cost spread
  at identical scores is the most actionable finding for agent rosters.
- **Watch saturation.** A task where everyone scores 100 tells you the floor
  of your lineup, not the ceiling. Make it harder or use it as a gate.
- **Reasoning effort ≠ quality.** Higher-effort variants can overthink
  creative tasks and ship robustness defects; measure, don't assume.
- **Local-model specifics:** compaction/context limits can masquerade as
  capability failures. Check whether a failure is behavioral (loops, lost
  state) or configurational (output reserve too small for compaction
  summaries, context ceiling) before drawing conclusions — see FINDINGS.md
  for a worked diagnosis of exactly this.

## The lineup

Source of truth: `models.json` (edit `enabled` to trim). The example run's
lineup and roles are listed there; findings in FINDINGS.md.

## How to run

```bash
node runner/run.mjs --task 01|02|03 --model <provider/model[#variant]> [--label <name>] [--timeout <minutes>] [--dry-run]
```

Behavior:

- Creates `results/<task>/<label>/` and copies the task's model-facing
  materials there (rubrics and answer keys never enter run dirs).
- Prepends a unique nonce line to the prompt — **required for fair local
  timing**: llama.cpp-style servers reuse KV cache across identical prompts,
  making cached runs look 2–3× faster.
- Runs `opencode run` with that directory as cwd; records wall-clock timing
  and token counts from OpenCode's local database into `run-meta.json`;
  appends to `results/runs.jsonl`.
- `--dry-run` prepares everything without invoking the model.

Prerequisites: OpenCode CLI authenticated for your providers; Node v22+.

### Bringing your own models

Any `provider/model` string OpenCode accepts works. For a local
llama.cpp-style server, register an OpenAI-compatible provider in your
OpenCode config, e.g.:

```json
{
  "providers": {
    "local": {
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": { "baseURL": "http://localhost:8080/v1", "apiKey": "local" },
      "models": {
        "my-model": {
          "capabilities": { "tools": true },
          "limit": { "context": 32768, "output": 8192 }
        }
      }
    }
  }
}
```

Set `limit.context` to the `n_ctx` the server actually reports, and give
`limit.output` enough headroom for compaction summaries (a too-small output
reserve causes `compaction.failed` crashes on long runs — see FINDINGS.md).
Then run with `--model local/my-model`.

## Results workflow (per-model branches)

`main` holds only the benchmark project. Each model's results are committed
to their own branch, keeping `main` clean for sharing:

```bash
git checkout -b run/<label> main
node runner/run.mjs --task 01 --model <id> --label <label>   # repeat per task
# score the runs (see Scoring), then:
git add results/<task>/<label> && git commit -m "Results: <label>"
git checkout main
```

Review everything one model produced with `git diff main..run/<label>`.
Raw transcripts (`opencode-output.json`, `opencode-stderr.log`) are
gitignored because they contain local absolute paths.

## Fairness controls

- Identical prompts/materials per task (nonce is the only per-run difference).
- Isolated run dirs; sequential runs per block (no resource contention).
- Same rubrics and graders for every model; private answer keys never leak.
- Token + time logging for every run.
- Disclose reviewer identity and serving-config differences (see the
  disclosures in scoring/matrix.md and FINDINGS.md).

## Scoring

- Rubrics: `tasks/*/RUBRIC.md`.
- Task 01: `node tasks/01-landing-page/scoring/check.mjs <run-dir>` (self-containment
  pre-checks), then rubric review of the page.
- Task 02: `node tasks/02-debugging/scoring/check.mjs <run-dir>` (test-integrity
  hashes + suite results), then diff audit against `tasks/02-debugging/scoring/answer-key.md`.
- Task 03: model-facing `validate.mjs` (structural) vs private
  `tasks/03-extraction/scoring/score.mjs` (exactness, 0–100).
- Per-run scorecards: `scoring/scorecard-template.md`; summary: `scoring/matrix.md`.

## Privacy note

Run metadata contains token counts and timings only. Never commit billing/quota
figures or personal infrastructure details to this repo.

## Repo layout

```
model-bench/
├── README.md            # this file: harness + interpretation guide
├── FINDINGS.md          # worked example: 7-model run, with caveats
├── models.json          # lineup config
├── tasks/               # 01-landing-page, 02-debugging, 03-extraction
├── runner/run.mjs
├── results/             # per-run artifacts (committed on run/<label> branches)
└── scoring/             # scorecard template + comparison matrix
```
