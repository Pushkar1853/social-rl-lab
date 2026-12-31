import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const siteDir = path.resolve(__dirname, '..');

const PREVIEW_FILES = [
  { file: 'sprint2-run.json', sprint: 2, worldId: 'offline-rl-dpo' },
  { file: 'sprint3-run.json', sprint: 3, worldId: 'social-influence' },
  { file: 'sprint4-run.json', sprint: 4, worldId: 'paired-arena' },
];

for (const entry of PREVIEW_FILES) {
  const fullPath = path.resolve(siteDir, 'src', 'data', 'sprints', entry.file);
  if (!fs.existsSync(fullPath)) {
    console.error(`[verify-preview-slots] Missing ${fullPath}`);
    process.exit(1);
  }
  const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  if (parsed.sprint !== entry.sprint || parsed.worldId !== entry.worldId) {
    console.error(
      `[verify-preview-slots] Identity mismatch in ${entry.file}: got sprint=${parsed.sprint}, worldId=${parsed.worldId}`
    );
    process.exit(1);
  }
  if (parsed.status !== 'awaiting_run') {
    console.error(
      `[verify-preview-slots] ${entry.file} must retain status="awaiting_run", got "${parsed.status}"`
    );
    process.exit(1);
  }
  if (!Array.isArray(parsed.runs) || parsed.runs.length !== 0) {
    console.error(
      `[verify-preview-slots] ${entry.file} must retain runs=[], got length ${
        Array.isArray(parsed.runs) ? parsed.runs.length : typeof parsed.runs
      }`
    );
    process.exit(1);
  }
  if (parsed.updatedAt !== null) {
    console.error(
      `[verify-preview-slots] ${entry.file} must retain updatedAt=null, got ${JSON.stringify(
        parsed.updatedAt
      )}`
    );
    process.exit(1);
  }
}

console.log('[verify-preview-slots] Verified sprint{2,3,4}-run.json: awaiting_run, runs=[], updatedAt=null');
