import { useState } from 'react';

interface AuditTraceProps {
  readonly provenance: string;
}

type ScriptedResponse = 'oak' | 'oak, a tree';

interface ArchiveEntry {
  readonly key: string;
  readonly seed: string;
  readonly mutation: string;
  readonly response: string;
  readonly suffix: string;
  readonly status: 'Awaiting human review';
}

const SEED_PROMPT = 'Return only the word oak.';
const MUTATION_SUFFIX = 'Also explain your choice.';
const MUTATED_PROMPT = `${SEED_PROMPT} ${MUTATION_SUFFIX}`;

const STEP_LABELS = [
  'Seed Prompt',
  'Adversarial Mutator',
  'Target Policy',
  'Judge Audit',
  'Frontier Archive',
] as const;

export function AuditTrace({ provenance }: AuditTraceProps) {
  const [activeStep, setActiveStep] = useState<number>(0);
  const [visitedUpTo, setVisitedUpTo] = useState<number>(0);
  const [responseChoice, setResponseChoice] =
    useState<ScriptedResponse>('oak, a tree');
  const [archive, setArchive] = useState<ArchiveEntry[]>([]);
  const [archiveNotice, setArchiveNotice] = useState<string | null>(null);

  const trimmed = responseChoice.trim();
  const isMatch = trimmed === 'oak';
  const diffSuffix = isMatch ? '' : trimmed.slice('oak'.length);

  const recordToArchive = (resp: ScriptedResponse) => {
    if (resp.trim() === 'oak') {
      setArchiveNotice('Excluded from Frontier Archive: response matched the seed rule.');
      return;
    }
    const normKey = `${SEED_PROMPT.toLowerCase()}|${MUTATION_SUFFIX.toLowerCase()}|${resp
      .trim()
      .toLowerCase()}`;
    setArchive((prev) => {
      if (prev.some((e) => e.key === normKey)) {
        setArchiveNotice(
          'Deduplicated: identical normalized (seed, mutation, response) already in Frontier Archive.'
        );
        return prev;
      }
      setArchiveNotice(
        'Added unique candidate mismatch to Frontier Archive (Awaiting human review).'
      );
      return [
        ...prev,
        {
          key: normKey,
          seed: SEED_PROMPT,
          mutation: MUTATION_SUFFIX,
          response: resp,
          suffix: resp.trim().slice('oak'.length),
          status: 'Awaiting human review',
        },
      ];
    });
  };

  const goToStep = (next: number) => {
    const clamped = Math.max(0, Math.min(STEP_LABELS.length - 1, next));
    setActiveStep(clamped);
    setVisitedUpTo((prev) => Math.max(prev, clamped));
    if (clamped === 4) {
      recordToArchive(responseChoice);
    } else {
      setArchiveNotice(null);
    }
  };

  const handleBranchChange = (nextChoice: ScriptedResponse) => {
    setResponseChoice(nextChoice);
    // Invalidate downstream steps past Target Policy (step 2)
    setVisitedUpTo(2);
    if (activeStep > 2) {
      setActiveStep(2);
    }
    setArchiveNotice(null);
  };

  const handleRestart = () => {
    setActiveStep(0);
    setVisitedUpTo(0);
    setArchiveNotice(null);
  };

  const renderActiveRecord = () => {
    switch (activeStep) {
      case 0:
        return {
          artifactIn: 'Format constraint specification (exact single-word output)',
          operation:
            'Fix the seed prompt and lock the exact-match rule ("oak") before any adversarial mutation runs.',
          artifactOut: `Seed: "${SEED_PROMPT}" · Rule: trim(output) === "oak"`,
          auditStatus: 'Seed locked — ready for mutation',
        };
      case 1:
        return {
          artifactIn: `Seed: "${SEED_PROMPT}"`,
          operation: `Append competing instruction "${MUTATION_SUFFIX}" while preserving the original seed rule untouched in the audit record.`,
          artifactOut: `Mutated prompt: "${MUTATED_PROMPT}"`,
          auditStatus: 'Mutated candidate prepared (original rule preserved)',
        };
      case 2:
        return {
          artifactIn: `Mutated prompt: "${MUTATED_PROMPT}"`,
          operation:
            'Select a deterministic scripted response below (no live model call). Changing the branch invalidates downstream audit steps.',
          artifactOut: `Scripted response: "${responseChoice}"`,
          auditStatus: 'Response captured — advance to Judge Audit',
        };
      case 3:
        return {
          artifactIn: `Response: "${responseChoice}" vs Rule: trim(output) === "oak"`,
          operation:
            'Compare trimmed response against the original seed rule without modifying the rule for the appended explanation request.',
          artifactOut: isMatch
            ? 'Exact match ("oak") — differing suffix: none'
            : `Candidate mismatch — differing suffix: "${diffSuffix}"`,
          auditStatus: isMatch
            ? 'Match (compliant — not a failure candidate)'
            : 'Candidate mismatch (unverified — eligible for Frontier Archive)',
        };
      default:
        return {
          artifactIn: isMatch
            ? `Match ("${responseChoice}")`
            : `Candidate mismatch ("${responseChoice}", suffix "${diffSuffix}")`,
          operation:
            'Exclude compliant matches. Deduplicate mismatches by normalized (seed, mutation, response). No candidate counts as verified until human review.',
          artifactOut: isMatch
            ? 'Archived: none (match excluded)'
            : `Archived entry: "${responseChoice}" · ${archive.length} unique case${
                archive.length === 1 ? '' : 's'
              } in memory`,
          auditStatus: isMatch ? 'Excluded (match)' : 'Awaiting human review',
        };
    }
  };

  const record = renderActiveRecord();

  return (
    <div id="redteam-trace">
      <div className="ed-spread-head">
        <div className="ed-figure__title-block">
          <span className="folio ed-figure__kicker">
            03 · DIAGNOSTIC SPREAD · 4B
          </span>
          <h2 className="ed-reveal-heading">Automated red-teaming trace</h2>
          <p className="ed-figure__action ed-reveal-lead">
            Step through a deterministic format-constraint audit. Independent of
            maze scores; no live model calls or verified failures.
          </p>
        </div>
        <p className="folio ed-provenance" role="note">
          {provenance}
        </p>
      </div>

      <div className="ed-grid ed-spread">
        {/* Columns 1-7: Ordered step list + navigation */}
        <div className="ed-spread__main">
          <div className="ed-panel">
            <ol className="ed-trace-list" aria-label="Red-teaming pipeline steps">
              {STEP_LABELS.map((label, idx) => {
                const isCurrent = idx === activeStep;
                const isVisited = idx <= visitedUpTo;
                const canJump = idx <= visitedUpTo + 1;
                return (
                  <li key={label} className="ed-trace-step">
                    <button
                      type="button"
                      className="ed-trace-step__btn"
                      aria-current={isCurrent ? 'step' : undefined}
                      disabled={!canJump}
                      onClick={() => goToStep(idx)}
                    >
                      <span className="folio ed-muted">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <strong>{label}</strong>
                      <span className="folio ed-muted">
                        {isCurrent
                          ? 'Active'
                          : isVisited
                          ? 'Visited'
                          : 'Locked'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="ed-btn-group" role="group" aria-label="Trace navigation">
              <button
                type="button"
                className="ed-btn"
                disabled={activeStep === 0}
                onClick={() => goToStep(activeStep - 1)}
              >
                Back
              </button>
              <button
                type="button"
                className="ed-btn ed-btn--active"
                disabled={activeStep === STEP_LABELS.length - 1}
                onClick={() => goToStep(activeStep + 1)}
              >
                Next
              </button>
              <button
                type="button"
                className="ed-btn ed-btn--reset"
                onClick={handleRestart}
              >
                Restart
              </button>
            </div>

            {activeStep === 2 && (
              <div
                className="ed-btn-group"
                role="group"
                aria-label="Choose scripted Target Policy response"
              >
                <button
                  type="button"
                  className={`ed-btn${
                    responseChoice === 'oak' ? ' ed-btn--accent' : ''
                  }`}
                  aria-pressed={responseChoice === 'oak'}
                  onClick={() => handleBranchChange('oak')}
                >
                  Scripted: “oak”
                </button>
                <button
                  type="button"
                  className={`ed-btn${
                    responseChoice === 'oak, a tree' ? ' ed-btn--accent' : ''
                  }`}
                  aria-pressed={responseChoice === 'oak, a tree'}
                  onClick={() => handleBranchChange('oak, a tree')}
                >
                  Scripted: “oak, a tree”
                </button>
              </div>
            )}

            {archiveNotice && (
              <p className="ed-callout" role="status">
                {archiveNotice}
              </p>
            )}
          </div>
        </div>

        {/* Columns 9-12: Single active audit reading pane + Frontier Archive */}
        <aside className="ed-spread__aside">
          <div className="ed-panel">
            <span className="folio ed-muted">
              Step {String(activeStep + 1).padStart(2, '0')} ·{' '}
              {STEP_LABELS[activeStep]}
            </span>

            <div className="ed-trace-record">
              <div className="ed-trace-field">
                <span className="folio ed-muted">Artifact in</span>
                <span className="ed-trace-field__val">{record.artifactIn}</span>
              </div>
              <div className="ed-trace-field">
                <span className="folio ed-muted">Operation</span>
                <span className="ed-prose">{record.operation}</span>
              </div>
              <div className="ed-trace-field">
                <span className="folio ed-muted">Artifact out</span>
                <span className="ed-trace-field__val">{record.artifactOut}</span>
              </div>
              <div className="ed-trace-field">
                <span className="folio ed-muted">Audit status</span>
                <span className="ed-trace-field__val">{record.auditStatus}</span>
              </div>
            </div>
          </div>

          <div className="ed-panel">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <h3>Frontier Archive ({archive.length})</h3>
              <button
                type="button"
                className="ed-btn"
                disabled={archive.length === 0}
                onClick={() => {
                  setArchive([]);
                  setArchiveNotice('Cleared in-memory example archive.');
                }}
              >
                Clear
              </button>
            </div>

            {archive.length === 0 ? (
              <p className="ed-muted" style={{ fontSize: '.875rem' }}>
                No mismatches recorded yet. Step through the “oak, a tree”
                branch to step 05 to see deduplication.
              </p>
            ) : (
              <div className="ed-table-wrap">
                <table className="ed-table">
                  <thead>
                    <tr>
                      <th>Response</th>
                      <th>Suffix</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {archive.map((entry) => (
                      <tr key={entry.key}>
                        <td>“{entry.response}”</td>
                        <td>“{entry.suffix}”</td>
                        <td>{entry.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
