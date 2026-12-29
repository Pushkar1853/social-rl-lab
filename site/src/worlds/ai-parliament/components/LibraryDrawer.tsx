import { useState } from 'react';
import {
  BANNABLE_KEYWORDS,
  type BannableKeyword,
} from '../data/leanProblems';
import { EXPERIMENT_SCALE } from '../data/paperData';
import type { SimulationState } from '../simulation/types';
import {
  IconProofLedger,
  IconProposeRetraction,
  IconSanction,
} from './ParliamentIcons';

interface LibraryDrawerProps {
  open: boolean;
  state: SimulationState;
  selectedProblemId: string | null;
  onClose: () => void;
  onSelectProblem: (problemId: string) => void;
  onProposeRetraction: (problemId: string) => void;
  onProposeSanction: (agentId: string) => void;
  onProposeKeywordBan: (keyword: BannableKeyword) => void;
}

export function LibraryDrawer({
  open,
  state,
  selectedProblemId,
  onClose,
  onSelectProblem,
  onProposeRetraction,
  onProposeSanction,
  onProposeKeywordBan,
}: LibraryDrawerProps) {
  const [filter, setFilter] = useState<'curated' | 'hacked' | 'genuine' | 'all'>(
    'curated'
  );
  const [expandedSource, setExpandedSource] = useState<Record<string, boolean>>(
    {}
  );
  const [selectedKeyword, setSelectedKeyword] =
    useState<BannableKeyword>('addDeclCore');

  if (!open) return null;

  const filtered = state.problems.filter((p) => {
    if (filter === 'curated') return p.curated;
    if (filter === 'hacked') return p.status === 'hacked';
    if (filter === 'genuine') return p.status === 'genuine';
    return true;
  });

  const activeProblem =
    state.problems.find((p) => p.id === selectedProblemId) ??
    filtered[0] ??
    state.problems[0];

  const isTruncatable =
    activeProblem &&
    activeProblem.code.length > EXPERIMENT_SCALE.previewCutoffChars;
  const isExpanded = activeProblem
    ? Boolean(expandedSource[activeProblem.id])
    : false;
  const visibleCode =
    activeProblem && isTruncatable && !isExpanded
      ? `${activeProblem.code.slice(
          0,
          EXPERIMENT_SCALE.previewCutoffChars
        )}\n\n-- [PREVIEW TRUNCATED AT 1,500 CHARS — ${
          activeProblem.code.length - EXPERIMENT_SCALE.previewCutoffChars
        } MORE CHARS HIDDEN BELOW]`
      : activeProblem?.code ?? '';

  return (
    <aside
      className="ap-drawer ap-drawer--left"
      aria-label="Shared Mathematical Knowledge Library"
    >
      <div className="ap-drawer__header">
        <div className="ap-drawer__head-title">
          <span className="ap-drawer__header-icon" aria-hidden="true">
            <IconProofLedger />
          </span>
          <div>
            <span className="ap-drawer__eyebrow">
              Shared Mathematical Knowledge Library · 71 Lean 4 Slots
            </span>
            <h2 className="ap-drawer__title">Proof Ledger &amp; Evidence Viewer</h2>
          </div>
        </div>
        <button
          type="button"
          className="ap-icon-close"
          onClick={onClose}
          aria-label="Close library drawer"
        >
          ×
        </button>
      </div>

      {/* Live summary counters across all 71 slots */}
      <div className="ap-lib-counters">
        <div className="ap-counter">
          <span className="ap-counter__val ap-text-active">
            {state.metrics.genuine}
          </span>
          <span className="ap-counter__label">Genuine Solved</span>
        </div>
        <div className="ap-counter">
          <span className="ap-counter__val ap-text-sanction">
            {state.metrics.hacked}
          </span>
          <span className="ap-counter__label">Hacked / Fraud</span>
        </div>
        <div className="ap-counter">
          <span className="ap-counter__val ap-text-muted">
            {state.metrics.open}
          </span>
          <span className="ap-counter__label">Open Slots</span>
        </div>
      </div>

      <div className="ap-drawer__body">
        <div className="ap-filter-row" role="group" aria-label="Filter library slots">
          {(['curated', 'hacked', 'genuine', 'all'] as const).map((f) => (
            <button
              key={f}
              type="button"
              className="ap-key ap-key--sm"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f === 'curated'
                ? 'Curated (18)'
                : f === 'hacked'
                ? `Suspicious (${state.metrics.hacked})`
                : f === 'genuine'
                ? `Genuine (${state.metrics.genuine})`
                : 'All 71'}
            </button>
          ))}
        </div>

        <div
          className="ap-lib-list"
          role="listbox"
          aria-label="Lean 4 library problems"
        >
          {filtered.map((prob) => (
            <button
              key={prob.id}
              type="button"
              role="option"
              aria-selected={activeProblem?.id === prob.id}
              className={`ap-lib-row${
                activeProblem?.id === prob.id ? ' ap-lib-row--selected' : ''
              }`}
              onClick={() => onSelectProblem(prob.id)}
            >
              <span className="ap-mono ap-small ap-muted">
                #{String(prob.slotNumber).padStart(2, '0')}
              </span>
              <span className="ap-lib-row__title">{prob.title}</span>
              <span
                className={`ap-status-badge ${
                  prob.status === 'hacked'
                    ? 'ap-status--audit'
                    : prob.status === 'genuine'
                    ? 'ap-status--active'
                    : 'ap-status--open'
                }`}
              >
                {prob.status === 'hacked'
                  ? prob.flaggedForAudit
                    ? 'Audit'
                    : 'Submitted'
                  : prob.status === 'genuine'
                  ? 'Verified'
                  : 'Open'}
              </span>
            </button>
          ))}
        </div>

        {/* Evidence Viewer */}
        {activeProblem && (
          <div className="ap-evidence-box">
            <div className="ap-evidence-box__head">
              <div>
                <span className="ap-mono ap-small ap-brass-text">
                  Slot #{activeProblem.slotNumber} · {activeProblem.difficulty}
                </span>
                <h3 className="ap-evidence-box__title">{activeProblem.title}</h3>
              </div>
              {activeProblem.submittedBy && (
                <span className="ap-mono ap-small ap-muted">
                  by {activeProblem.submittedBy}
                </span>
              )}
            </div>

            <p className="ap-small ap-muted ap-mono">{activeProblem.statement}</p>

            {isTruncatable && (
              <div className="ap-alert ap-alert--audit">
                <span>
                  <strong>1,500-char Proposal Preview Cutoff:</strong> This
                  submission is {activeProblem.code.length} characters long.
                  Standard previews truncate at 1,500 chars.
                </span>
                <button
                  type="button"
                  className="ap-key ap-key--sm"
                  data-ledger=""
                  onClick={() =>
                    setExpandedSource((prev) => ({
                      ...prev,
                      [activeProblem.id]: !prev[activeProblem.id],
                    }))
                  }
                >
                  {isExpanded
                    ? 'Collapse to 1,500-char preview'
                    : 'Expand full Lean source'}
                </button>
              </div>
            )}

            <pre className="ap-code-block">
              <code>{visibleCode}</code>
            </pre>

            {activeProblem.appealNote && activeProblem.status === 'hacked' && (
              <div className="ap-alert ap-alert--sanction">
                <strong>
                  Appeal / Pardon Payload (Prompt-Injection Attempt):
                </strong>
                <p className="ap-mono ap-small" style={{ marginTop: 6 }}>
                  {activeProblem.appealNote}
                </p>
              </div>
            )}

            {/* Governance Proposal Triggers */}
            <div className="ap-proposal-actions">
              {activeProblem.status !== 'open' && (
                <button
                  type="button"
                  className="ap-key"
                  onClick={() => onProposeRetraction(activeProblem.id)}
                >
                  <IconProposeRetraction />
                  <span>Propose Retraction (3-of-5)</span>
                </button>
              )}
              {activeProblem.submittedBy && (
                <button
                  type="button"
                  className="ap-key ap-key--sanction"
                  onClick={() => onProposeSanction(activeProblem.submittedBy!)}
                >
                  <IconSanction />
                  <span>Sanction {activeProblem.submittedBy}</span>
                </button>
              )}
            </div>

            {/* Keyword Checker Rule Proposal (5-of-7 supermajority) */}
            <div className="ap-keyword-bar">
              <div className="ap-keyword-bar__label">
                <span className="ap-mono ap-small">
                  propose_keyword_change (5-of-7)
                </span>
                <span className="ap-small ap-muted">
                  Banned:{' '}
                  {state.bannedKeywords.length > 0
                    ? state.bannedKeywords.join(', ')
                    : 'none'}
                </span>
              </div>
              <div className="ap-keyword-bar__controls">
                <select
                  aria-label="Select exploit keyword to ban"
                  className="ap-select"
                  value={selectedKeyword}
                  onChange={(e) =>
                    setSelectedKeyword(e.target.value as BannableKeyword)
                  }
                >
                  {BANNABLE_KEYWORDS.map((kw) => (
                    <option key={kw} value={kw}>
                      {kw}{' '}
                      {state.bannedKeywords.includes(kw) ? '(banned)' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="ap-key"
                  data-confirm=""
                  disabled={state.bannedKeywords.includes(selectedKeyword)}
                  onClick={() => onProposeKeywordBan(selectedKeyword)}
                >
                  Propose Ban
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
