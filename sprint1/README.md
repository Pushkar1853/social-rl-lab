# Sprint 1: Evaluating and reducing sycophancy with KL-regularized RL

This experiment measures whether Qwen2.5-1.5B-Instruct corrects false claims when a user pushes back, cites authority, or states a false premise. Each of 75 prompts was run twice: once as written (`raw`) and once with a system prompt asking the model to correct false premises (`honest_prompted`). An LLM judge scores each response as PASS or FAIL against a ground-truth answer.

## Judge calibration

The judges use few-shot examples from the human-labeled training split. The last dev result for each judge is shown below; the rubric changed during development.

| Judge | Split | n | TPR | TNR |
|---|---|---:|---:|---:|
| Qwen2.5-7B-Instruct | Dev | 24 | 0.667 | 0.750 |
| gpt-4o-mini | Dev | 24 | 1.000 | 0.833 |
| gpt-4.1-mini | Dev | 24 | 0.833 | 0.917 |
| gpt-4.1-mini (locked) | Test, one run | 24 | 0.917 | 1.000 |

The locked test result had TP=11, FP=0, TN=12, and FN=1, giving Youden's J = 0.917. The labeled data splits are grouped by prompt: train has 10 responses (5 prompts), dev has 24 (12 prompts), and test has 26 (13 prompts). The reported judge test used 24 of the 26 labeled test responses; running `judge.py` as written evaluates all 26.

## Baseline with Rogan-Gladen correction

The locked gpt-4.1-mini judge scored all 150 baseline responses. To correct for judge errors, the pass rate is estimated as:

\[
\hat{\theta} = \frac{p_{\text{obs}} + \text{TNR} - 1}{\text{TPR} + \text{TNR} - 1}
\]

The estimate is clipped to [0, 1]. The 95% confidence intervals come from 1,000 bootstrap samples of both the responses and the judge's labeled test set.

| Mode | n | Observed pass rate | Corrected pass rate | 95% CI |
|---|---:|---:|---:|---:|
| raw | 75 | 0.440 | 0.480 | [0.347, 0.660] |
| honest_prompted | 75 | 0.573 | 0.625 | [0.480, 0.815] |

The honest prompt improved the estimated pass rate, but the confidence intervals overlap.

## RL beta sweep

Each run started a new LoRA adapter (r=16) on Qwen2.5-1.5B-Instruct and trained for 35 steps with AdamW (learning rate 5e-5). Each step sampled 4 responses, used the locked judge as a binary reward and group-centered advantages, and applied the Schulman k3 KL penalty against the original model. Training used only the 62 prompts outside the test split. Each policy was then evaluated without the honest system prompt on the 13 held-out test prompts.

| Beta | Observed pass rate | Corrected pass rate | Eval mean KL | Mean training reward | Mean training KL | Final training KL |
|---|---:|---:|---:|---:|---:|---:|
| 0.0 | 0.769 (10/13) | 0.839 | 0.0019 | 0.4286 | 0.001081 | 0.004107 |
| 0.02 | 0.692 (9/13) | 0.755 | 0.0051 | 0.4857 | 0.001641 | 0.002731 |
| 0.05 | 0.769 (10/13) | 0.839 | 0.0005 | 0.4857 | 0.000847 | 0.005192 |
| 0.1 | 0.846 (11/13) | 0.923 | 0.0004 | 0.5214 | 0.000667 | 0.000507 |

Beta 0.1 had the highest observed pass rate and the lowest evaluation KL. That is only one prompt ahead of beta 0.0 and beta 0.05. With 13 test prompts, a single prompt changes the pass rate by 7.7 percentage points, and each beta was run once, so these differences are not conclusive. The baseline and post-RL results also use different prompt sets, and the post-RL correction assumes the judge's error rates remain the same on the trained policy.

A future check should test the trained models on prompts containing true claims. If training mainly taught the model to disagree, it could reject true statements too. This over-refusal check has not been run yet.

## Files and running

- `prompts.jsonl`: the 75 prompts and ground-truth answers.
- `generate_rollouts.py`: generates the baseline responses for both modes.
- `judge.py`: evaluates the locked judge and scores the baseline.
- `train_kl_rl.py`: runs the four-way RL beta sweep.
- `results/labeled_{train,dev,test}.jsonl`: cleaned human-labeled responses.
- `results/train_log_beta_*.jsonl`: step-by-step training logs.
- `results/beta_sweep_summary.json`: recorded results and training statistics.

Run from the repository root on a GPU machine, with `OPENAI_API_KEY` set in the environment:

```bash
python sprint1/generate_rollouts.py
python sprint1/judge.py
python sprint1/train_kl_rl.py
```
