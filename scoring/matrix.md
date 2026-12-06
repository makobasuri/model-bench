# Model × Task comparison matrix

| Model | Task 01 /30 | Task 02 /100 | Task 03 /100 | Wall-clock (3 runs) | Tokens out+reasoning (3 runs) | Notes |
|---|---|---|---|---|---|---|
| bonsai-27b | 29/30 | 100/100 | ≈31/100 | 2,871.7 s (~47.9 min) | 84,206 | Exceptional on bounded tasks (creative build, debugging); collapses on long-horizon extraction — context exhaustion (compaction.failed), final parser handled only 1 of 3 timestamp formats, never ran the validator |
| qwen3.6-flash | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` |
| qwen3.8-flash-low | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` |
| qwen3.8-flash-xhigh | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` |
| qwen3.7-plus | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` |
| qwen3.8-max-xhigh | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` |
| qwen4-max-high | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` |
| qwen4-max-xhigh | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` |
| deepseek-v4.1-flash | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` |
| deepseek-v4-pro | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` | `<fill>` |

## Bonsai placement verdict

One line: state where bonsai-27b lands relative to the cloud tiers, per axis of interest.

## Per-task observations

One line per task: key patterns across the lineup (e.g., which tasks separate cheap from frontier).
