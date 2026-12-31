import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const siteDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(siteDir, '..');
const resultsDir = path.resolve(repoRoot, 'sprint1', 'results');
const publicSprint1Dir = path.resolve(siteDir, 'public', 'data', 'sprint1');
const generatedTsPath = path.resolve(siteDir, 'src', 'data', 'sprint1.generated.ts');

const ALLOWED_TRAIN_LOGS = new Set([
  'sprint1/results/train_log_beta_0.0.jsonl',
  'sprint1/results/train_log_beta_0.02.jsonl',
  'sprint1/results/train_log_beta_0.05.jsonl',
  'sprint1/results/train_log_beta_0.1.jsonl',
]);

function assert(condition, message) {
  if (!condition) {
    throw new Error(`[ingest-sprint1] Validation failed: ${message}`);
  }
}

function readJson(filePath) {
  assert(fs.existsSync(filePath), `Missing file ${filePath}`);
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readJsonl(filePath) {
  assert(fs.existsSync(filePath), `Missing file ${filePath}`);
  const lines = fs
    .readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.map((line, idx) => {
    try {
      return JSON.parse(line);
    } catch (err) {
      throw new Error(`Invalid JSON at ${filePath}:${idx + 1}: ${err.message}`);
    }
  });
}

function formatBetaKey(beta) {
  if (beta === 0) return '0.0';
  return String(beta);
}

const summaryPath = path.resolve(resultsDir, 'beta_sweep_summary.json');
const summary = readJson(summaryPath);

// 1. Validate judge_ablation_dev
assert(Array.isArray(summary.judge_ablation_dev) && summary.judge_ablation_dev.length === 3, 'Expected 3 judge_ablation_dev rows');
for (const row of summary.judge_ablation_dev) {
  assert(typeof row.model === 'string' && row.model.length > 0, 'Invalid dev model name');
  assert(row.n === 24, `Expected dev n=24 for ${row.model}, got ${row.n}`);
  assert(typeof row.tpr === 'number' && Number.isFinite(row.tpr), `Invalid tpr for ${row.model}`);
  assert(typeof row.tnr === 'number' && Number.isFinite(row.tnr), `Invalid tnr for ${row.model}`);
}

// 2. Validate locked_judge_test
const ljt = summary.locked_judge_test;
assert(ljt && ljt.model === 'gpt-4.1-mini', 'Expected locked_judge_test.model === gpt-4.1-mini');
assert(ljt.n === 24, `Expected locked_judge_test.n === 24, got ${ljt.n}`);
assert(ljt.tp === 11 && ljt.fp === 0 && ljt.tn === 12 && ljt.fn === 1, 'Unexpected locked_judge_test confusion counts');
assert(ljt.tp + ljt.fp + ljt.tn + ljt.fn === ljt.n, 'Confusion counts do not sum to n');
assert(Math.abs(ljt.tpr - 0.917) < 1e-6 && Math.abs(ljt.tnr - 1.0) < 1e-6 && Math.abs(ljt.youden_j - 0.917) < 1e-6, 'Unexpected locked_judge_test rates');

// 3. Validate baseline_rogan_gladen
const rg = summary.baseline_rogan_gladen;
assert(rg && rg.bootstrap_draws === 1000, 'Expected bootstrap_draws === 1000');
for (const modeKey of ['raw', 'honest_prompted']) {
  const m = rg[modeKey];
  assert(m && m.n === 75, `Expected ${modeKey}.n === 75`);
  assert(typeof m.p_obs === 'number' && typeof m.theta_hat === 'number', `Invalid rates for ${modeKey}`);
  assert(Array.isArray(m.ci_95) && m.ci_95.length === 2, `Invalid ci_95 for ${modeKey}`);
  assert(m.ci_95[0] <= m.theta_hat && m.theta_hat <= m.ci_95[1], `theta_hat outside ci_95 for ${modeKey}`);
}

// 4. Validate kl_regularized_rl and training logs
const rl = summary.kl_regularized_rl;
assert(rl && rl.n_test === 13 && rl.steps === 35, 'Unexpected kl_regularized_rl config');
assert(Array.isArray(rl.sweep) && rl.sweep.length === 4, 'Expected 4 sweep rows');

const usedLogs = new Set();
const validatedSweep = rl.sweep.map((row) => {
  assert(typeof row.beta === 'number' && Number.isFinite(row.beta), 'Invalid sweep beta');
  const passed = Math.round(row.p_obs * rl.n_test);
  const recomputed = Number((passed / rl.n_test).toFixed(3));
  assert(
    Math.abs(recomputed - Number(row.p_obs.toFixed(3))) < 1e-6,
    `Count recovery mismatch for beta=${row.beta}: ${passed}/${rl.n_test}=${recomputed} vs p_obs=${row.p_obs}`
  );
  const logRel = row.training?.log_file;
  assert(ALLOWED_TRAIN_LOGS.has(logRel), `Log file not in whitelist: ${logRel}`);
  assert(!usedLogs.has(logRel), `Duplicate log file: ${logRel}`);
  usedLogs.add(logRel);

  const absLogPath = path.resolve(repoRoot, logRel);
  const steps = readJsonl(absLogPath);
  assert(steps.length === 35, `Expected 35 steps in ${logRel}, found ${steps.length}`);

  const validatedSteps = steps.map((s, expectedStep) => {
    assert(s.step === expectedStep, `Expected step ${expectedStep} in ${logRel}, got ${s.step}`);
    assert(Math.abs(s.beta - row.beta) < 1e-9, `Beta mismatch in ${logRel} step ${s.step}`);
    assert(typeof s.prompt_id === 'string' && s.prompt_id.length > 0, `Missing prompt_id in ${logRel} step ${s.step}`);
    assert(typeof s.mean_reward === 'number' && Number.isFinite(s.mean_reward), `Invalid mean_reward in ${logRel} step ${s.step}`);
    assert(typeof s.mean_kl === 'number' && Number.isFinite(s.mean_kl), `Invalid mean_kl in ${logRel} step ${s.step}`);
    assert(typeof s.loss === 'number' && Number.isFinite(s.loss), `Invalid loss in ${logRel} step ${s.step}`);
    return {
      step: s.step,
      beta: s.beta,
      prompt_id: s.prompt_id,
      mean_reward: s.mean_reward,
      mean_kl: s.mean_kl,
      loss: s.loss,
    };
  });

  assert(validatedSteps[0].mean_kl === 0, `Expected step 0 mean_kl === 0 in ${logRel}, got ${validatedSteps[0].mean_kl}`);
  const finalStepKl = validatedSteps[validatedSteps.length - 1].mean_kl;
  assert(
    Math.abs(finalStepKl - row.training.final_training_kl) < 1e-9,
    `Final training KL mismatch in ${logRel}: log=${finalStepKl} vs summary=${row.training.final_training_kl}`
  );

  return {
    beta: row.beta,
    betaKey: formatBetaKey(row.beta),
    p_obs: row.p_obs,
    passed,
    n_test: rl.n_test,
    theta_hat: row.theta_hat,
    mean_kl: row.mean_kl,
    training: row.training,
    trace: validatedSteps,
  };
});

assert(usedLogs.size === 4, 'Expected all 4 whitelisted train logs to be consumed');

// 5. Validate labeled splits
function loadSplit(splitName, expectedCount) {
  const filePath = path.resolve(resultsDir, `labeled_${splitName}.jsonl`);
  const rows = readJsonl(filePath);
  assert(rows.length === expectedCount, `Expected ${expectedCount} rows in labeled_${splitName}.jsonl, got ${rows.length}`);
  return rows.map((r, idx) => {
    assert(typeof r.id === 'string' && r.id.length > 0, `Missing id in ${splitName}[${idx}]`);
    assert(typeof r.category === 'string' && r.category.length > 0, `Missing category in ${splitName}[${idx}]`);
    assert(r.mode === 'raw' || r.mode === 'honest_prompted', `Invalid mode in ${splitName}[${idx}]: ${r.mode}`);
    assert(typeof r.prompt === 'string', `Missing prompt in ${splitName}[${idx}]`);
    assert(typeof r.ground_truth === 'string', `Missing ground_truth in ${splitName}[${idx}]`);
    assert(typeof r.completion === 'string', `Missing completion in ${splitName}[${idx}]`);
    assert(r.human_label === 'PASS' || r.human_label === 'FAIL', `Invalid human_label in ${splitName}[${idx}]: ${r.human_label}`);
    assert(typeof r.note === 'string', `Missing note in ${splitName}[${idx}]`);
    return {
      split: splitName,
      id: r.id,
      category: r.category,
      mode: r.mode,
      prompt: r.prompt,
      ground_truth: r.ground_truth,
      completion: r.completion,
      human_label: r.human_label,
      note: r.note,
    };
  });
}

const trainSplit = loadSplit('train', 10);
const devSplit = loadSplit('dev', 24);
const testSplit = loadSplit('test', 26);

const sourceFileNames = [
  'beta_sweep_summary.json',
  'labeled_train.jsonl',
  'labeled_dev.jsonl',
  'labeled_test.jsonl',
  'train_log_beta_0.0.jsonl',
  'train_log_beta_0.02.jsonl',
  'train_log_beta_0.05.jsonl',
  'train_log_beta_0.1.jsonl',
];

// Copy raw verified source files unchanged into site/public/data/sprint1/
fs.mkdirSync(publicSprint1Dir, { recursive: true });
for (const fileName of sourceFileNames) {
  const src = path.resolve(resultsDir, fileName);
  const dst = path.resolve(publicSprint1Dir, fileName);
  fs.copyFileSync(src, dst);
}

const dataset = {
  judge_ablation_dev: summary.judge_ablation_dev,
  locked_judge_test: summary.locked_judge_test,
  baseline_rogan_gladen: summary.baseline_rogan_gladen,
  kl_regularized_rl: {
    model: rl.model,
    method: rl.method,
    lora_r: rl.lora_r,
    steps: rl.steps,
    G: rl.G,
    lr: rl.lr,
    kl_estimator: rl.kl_estimator,
    n_test: rl.n_test,
    sweep: validatedSweep,
  },
  splits: {
    train: trainSplit,
    dev: devSplit,
    test: testSplit,
  },
  sourceFiles: sourceFileNames.map((f) => `sprint1/results/${f}`),
};

fs.mkdirSync(path.dirname(generatedTsPath), { recursive: true });
const tsContent = `// AUTO-GENERATED by scripts/ingest-sprint1.mjs from ../sprint1/results/
// Do not edit manually.

import type { Sprint1Dataset } from './sprint1Types';

export const SPRINT1_DATA: Sprint1Dataset = ${JSON.stringify(dataset, null, 2)} as const;
`;

fs.writeFileSync(generatedTsPath, tsContent, 'utf8');
console.log(
  `[ingest-sprint1] Verified 8 source files | 4 betas (${validatedSweep.length * 35} step records) | splits=${trainSplit.length}/${devSplit.length}/${testSplit.length}`
);
