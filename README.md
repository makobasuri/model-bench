# Model Bench

## What this is

A 3-task benchmark comparing language models on complementary axes:

- **Task 01 — greenfield creative build**: fantasy RPG landing page (one self-contained `index.html`).
- **Task 02 — brownfield debugging**: fix a buggy JS repo without weakening its tests.
- **Task 03 — precision extraction**: messy log → validated JSON + CSV.

Designed to place a small local quantized model against cloud tiers.

## The lineup

Source of truth: `models.json`.

| Label | ID | Tier | Role |
|---|---|---|---|
| bonsai-27b | llamacpp/bonsai-27b | local | Subject: ternary-quantized qwen3.8-27B derivative, served locally |
| qwen3.6-flash | alibaba-token-plan/qwen3.6-flash | cheap | Floor anchor: older Qwen small tier |
| qwen3.8-flash-low | alibaba-token-plan/qwen3.8-flash#low | cheap | Same-gen small, low reasoning effort — trimmed (budget) |
| qwen3.8-flash-xhigh | alibaba-token-plan/qwen3.8-flash#xhigh | cheap | Same-gen small, max reasoning effort |
| qwen3.7-plus | alibaba-token-plan/qwen3.7-plus | mid | Peer anchor: Qwen mid tier |
| qwen3.8-max-xhigh | alibaba-token-plan/qwen3.8-max#xhigh | frontier | Qwen frontier, same generation as bonsai's base |
| qwen4-max-high | alibaba-token-plan/qwen4-max#high | frontier | Current Qwen flagship, high effort — trimmed (budget) |
| qwen4-max-xhigh | alibaba-token-plan/qwen4-max#xhigh | frontier | Current Qwen flagship, max effort (pilot model) |
| deepseek-v4.1-flash | alibaba-token-plan/deepseek-v4.1-flash | cheap | Cross-family small |
| deepseek-v4-pro | alibaba-token-plan/deepseek-v4-pro-0813 | frontier | Cross-family big, pairs with v4.1-flash |

## How to run

CLI contract (the runner implements this):

```bash
node runner/run.mjs --task 01|02|03 --model <provider/model[#variant]> [--label <name>] [--timeout <minutes>] [--dry-run]
```

Behavior:

- Creates `results/<task>/<label>/`.
- Copies the task's model-facing materials there (the run dir *is* the working directory for the model; rubrics and answer keys never enter run dirs).
- Prepends a unique nonce line to the prompt (KV-cache fairness for local servers).
- Runs `opencode run` with that directory as cwd.
- Records wall-clock timing and token counts from OpenCode's local database into `run-meta.json`.
- Appends a summary line to `results/runs.jsonl`.
- `--dry-run` prepares everything but skips the model call.

Prerequisites:

- OpenCode CLI installed and authenticated for the chosen provider.
- Node v22+.

## Results workflow (per-model branches)

`main` holds only the benchmark project — kits, runner, docs. Each model's
results are committed to their own branch, keeping `main` clean for sharing:

```bash
git checkout -b run/<label> main
node runner/run.mjs --task 01 --model <id> --label <label>   # repeat per task
# score the runs (see Scoring), then:
git add results/<task>/<label> scoring/... && git commit -m "Results: <label>"
git checkout main
```

Review everything one model produced with `git diff main..run/<label>`.
Raw transcripts (`opencode-output.json`, `opencode-stderr.log`) are
gitignored because they contain local absolute paths; they stay on the
machine that ran the benchmark.

## Fairness controls

- Identical prompts/materials per task (nonce line is the only per-run difference in the prompt).
- Isolated run dirs (`results/<task>/<label>/`).
- Unique nonce per run.
- Same rubrics for all models on a given task.
- Token + time logging for every run.

## Scoring

- Rubrics live in `tasks/*/RUBRIC.md`.
- Task 02 also has automated test-integrity hashes and a private answer key.
- Task 03 has a private exactness grader (`scoring/score.mjs`) separate from the model-facing structural validator.
- Use `scoring/scorecard-template.md` per run; summarize in `scoring/matrix.md`.

## Privacy note

Run metadata contains token counts and timings only. Never commit billing/quota figures or personal infrastructure details to this repo.

## Repo layout

```
model-bench/
├── README.md
├── models.json
├── tasks/
│   ├── 01-landing-page/
│   ├── 02-debugging/
│   └── 03-extraction/
├── runner/
│   └── run.mjs
├── results/
└── scoring/
    ├── scorecard-template.md
    └── matrix.md
```
