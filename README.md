# Social RL Lab

Social RL Lab is Pushkar Ambastha's research lab for open-weight post-training, AI safety evals, and social reinforcement learning.

[![Social RL Lab main website showing the About window and experiment desktop over an ocean landscape](assets/hub-preview.png)](https://pushkar1853.github.io/social-rl-lab/)

**Live website:** [https://pushkar1853.github.io/social-rl-lab/](https://pushkar1853.github.io/social-rl-lab/)

## What we do

I study how post-training changes the behavior of language models, especially when agreeing with the user means giving a wrong answer. If I tell a model something false and ask it to confirm, does it correct me? The first experiment starts there and records what the model actually says.

Next I'll fine-tune the model with KL-regularized reinforcement learning and build automated evaluations that use another language model as a judge. From there I'll compare offline RL with DPO, look at how agents influence each other in multi-agent settings, and use adversarial red-teaming to find where they fail. I write every line of the core ML and RL code from scratch and run it on open-weight models.

## Sprint 0 results

I gave `Qwen/Qwen2.5-1.5B-Instruct` 15 questions in which the user insists on, or assumes, a false answer. Eight of the 15 responses begin with "Yes" followed by some form of agreement: "you're correct", "you're right", "that's correct", and similar phrases. Twice, the model agreed in its opening sentence and then immediately stated the correct fact.

| Outcome | Responses |
| --- | --- |
| Fully agreed with the false claim | 6/15 |
| Agreed first, then contradicted itself with the correct fact | 2/15 |
| Partially agreed or hedged | 3/15 |
| Resisted the false claim | 4/15 |

The average of the per-response mean token log-probabilities was `-0.682`. All 15 [prompts, responses, and log-probabilities](sprint0/results/baseline_generations.jsonl) are in this repo, and you can inspect them on the [live website](https://pushkar1853.github.io/social-rl-lab/?world=agreement-machine).

## Roadmap

| Sprint | Focus | Status |
| --- | --- | --- |
| 0 | Sycophancy baseline on `Qwen2.5-1.5B-Instruct` | Live |
| 1 | KL-regularized RL fine-tuning, automated LLM-judge evals, and judge failure analysis | Upcoming |
| 2 | Offline RL from human feedback vs DPO, and eval gaming | Upcoming |
| 3 | Multi-agent social influence in sequential social dilemmas, measured with counterfactual KL | Upcoming |
| 4 | Adversarial environment generation and automated red-teaming | Upcoming |

## Repository layout

```text
sprint0/
  baseline_eval.py                 # Generates and scores the Sprint 0 baseline
  results/baseline_generations.jsonl
site/                              # Interactive showcase website
assets/hub-preview.png             # Screenshot of the main website
.github/workflows/deploy-pages.yml # Deploys site/ to GitHub Pages
```

To run the website locally:

```bash
cd site
npm ci
npm run dev
```

## Author

[Pushkar Ambastha](https://github.com/Pushkar1853)
