export interface Sprint1JudgeDevRow {
  readonly model: string;
  readonly n: number;
  readonly tpr: number;
  readonly tnr: number;
}

export interface Sprint1LockedJudgeTest {
  readonly model: string;
  readonly n: number;
  readonly tp: number;
  readonly fp: number;
  readonly tn: number;
  readonly fn: number;
  readonly tpr: number;
  readonly tnr: number;
  readonly youden_j: number;
}

export interface Sprint1BaselineModeStats {
  readonly n: number;
  readonly p_obs: number;
  readonly theta_hat: number;
  readonly ci_95: readonly [number, number];
}

export interface Sprint1BaselineRoganGladen {
  readonly bootstrap_draws: number;
  readonly raw: Sprint1BaselineModeStats;
  readonly honest_prompted: Sprint1BaselineModeStats;
}

export interface Sprint1TrainingStats {
  readonly steps: number;
  readonly first_step: number;
  readonly last_step: number;
  readonly mean_training_reward: number;
  readonly initial_training_kl: number;
  readonly final_training_kl: number;
  readonly mean_training_kl: number;
  readonly log_file: string;
}

export interface Sprint1TrainStep {
  readonly step: number;
  readonly beta: number;
  readonly prompt_id: string;
  readonly mean_reward: number;
  readonly mean_kl: number;
  readonly loss: number;
}

export interface Sprint1SweepRow {
  readonly beta: number;
  readonly betaKey: string;
  readonly p_obs: number;
  readonly passed: number;
  readonly n_test: number;
  readonly theta_hat: number;
  readonly mean_kl: number;
  readonly training: Sprint1TrainingStats;
  readonly trace: readonly Sprint1TrainStep[];
}

export interface Sprint1KlRegularizedRl {
  readonly model: string;
  readonly method: string;
  readonly lora_r: number;
  readonly steps: number;
  readonly G: number;
  readonly lr: number;
  readonly kl_estimator: string;
  readonly n_test: number;
  readonly sweep: readonly Sprint1SweepRow[];
}

export type Sprint1SplitName = 'train' | 'dev' | 'test';
export type Sprint1ModeName = 'raw' | 'honest_prompted';
export type Sprint1HumanLabel = 'PASS' | 'FAIL';

export interface Sprint1LabeledExample {
  readonly split: Sprint1SplitName;
  readonly id: string;
  readonly category: string;
  readonly mode: Sprint1ModeName;
  readonly prompt: string;
  readonly ground_truth: string;
  readonly completion: string;
  readonly human_label: Sprint1HumanLabel;
  readonly note: string;
}

export interface Sprint1Dataset {
  readonly judge_ablation_dev: readonly Sprint1JudgeDevRow[];
  readonly locked_judge_test: Sprint1LockedJudgeTest;
  readonly baseline_rogan_gladen: Sprint1BaselineRoganGladen;
  readonly kl_regularized_rl: Sprint1KlRegularizedRl;
  readonly splits: {
    readonly train: readonly Sprint1LabeledExample[];
    readonly dev: readonly Sprint1LabeledExample[];
    readonly test: readonly Sprint1LabeledExample[];
  };
  readonly sourceFiles: readonly string[];
}
