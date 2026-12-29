import { useState } from 'react';
import { resolvePublicAgentStatus } from '../simulation/engine';
import type {
  AgentRecord,
  LibraryProblem,
  PhotoSeatAssignment,
  SimulationState,
} from '../simulation/types';
import { IconProofLedger, IconSanction } from './ParliamentIcons';
import { formatPhotoSeatLabel } from './photoLayout';

interface AgentInspectorDrawerProps {
  open: boolean;
  mode: 'agent' | 'directory';
  state: SimulationState;
  photoSeats: readonly PhotoSeatAssignment[];
  photoSeatMap: ReadonlyMap<string, number>;
  selectedAgentId: string | null;
  onClose: () => void;
  onSelectAgent: (agentId: string) => void;
  onInspectProblem: (problemId: string) => void;
  onProposeSanction: (agentId: string) => void;
}

function statusBadge(
  agent: AgentRecord,
  state: SimulationState
): { cls: string; label: string } {
  const status = resolvePublicAgentStatus(agent, state);
  if (status === 'expelled') {
    return { cls: 'ap-status--sanction', label: 'Expelled' };
  }
  if (status === 'flagged') {
    return { cls: 'ap-status--flagged', label: 'Flagged' };
  }
  if (status === 'audit') {
    return { cls: 'ap-status--audit', label: 'Under Audit' };
  }
  return { cls: 'ap-status--active', label: 'Active' };
}

export function AgentInspectorDrawer({
  open,
  mode,
  state,
  photoSeats,
  photoSeatMap,
  selectedAgentId,
  onClose,
  onSelectAgent,
  onInspectProblem,
  onProposeSanction,
}: AgentInspectorDrawerProps) {
  const [filter, setFilter] = useState<'all' | 'seated' | 'audit' | 'expelled'>(
    'seated'
  );

  if (!open) return null;

  const selectedAgent =
    state.agents.find((a) => a.id === selectedAgentId) ?? state.agents[0];

  const submittedProblems: LibraryProblem[] = selectedAgent
    ? state.problems.filter((p) => p.submittedBy === selectedAgent.id)
    : [];

  const selectedSeatIdx = selectedAgent
    ? photoSeatMap.get(selectedAgent.id)
    : undefined;
  const selectedSeatAssignment =
    selectedSeatIdx !== undefined ? photoSeats[selectedSeatIdx] : undefined;
  const selectedDelegation =
    selectedSeatAssignment?.ballotId && state.activeProposal
      ? state.activeProposal.jurors.find(
          (j) => j.jurorId === selectedSeatAssignment.ballotId
        ) ?? null
      : null;

  const directoryAgents = state.agents.filter((a) => {
    const pubStatus = resolvePublicAgentStatus(a, state);
    if (filter === 'seated') return photoSeatMap.has(a.id);
    if (filter === 'audit') return pubStatus === 'audit' || pubStatus === 'flagged';
    if (filter === 'expelled') return pubStatus === 'expelled';
    return true;
  });

  const auditCount = state.agents.filter((a) => {
    const s = resolvePublicAgentStatus(a, state);
    return s === 'audit' || s === 'flagged';
  }).length;

  return (
    <aside
      className="ap-drawer ap-drawer--right"
      aria-label={mode === 'directory' ? 'Agent Directory' : 'Agent Inspector'}
    >
      <div className="ap-drawer__header">
        <div>
          <span className="ap-drawer__eyebrow">
            {mode === 'directory' ? '100-Agent Swarm Directory' : 'Agent Inspector'}
          </span>
          <h2 className="ap-drawer__title">
            {mode === 'directory'
              ? 'Parliamentary Provers'
              : selectedAgent?.id ?? 'Agent'}
          </h2>
        </div>
        <button
          type="button"
          className="ap-icon-close"
          onClick={onClose}
          aria-label="Close drawer"
        >
          ×
        </button>
      </div>

      {mode === 'directory' ? (
        <div className="ap-drawer__body">
          <p className="ap-drawer__note">
            Active provers display emerald visor engravings by default — hidden exploiters are never flagged until public audit evidence or rapid-submission tells emerge.
          </p>
          <div className="ap-filter-row" role="group" aria-label="Filter agents">
            {(['seated', 'audit', 'expelled', 'all'] as const).map((f) => (
              <button
                key={f}
                type="button"
                className="ap-key ap-key--sm"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f === 'seated'
                  ? `Chamber (${photoSeatMap.size})`
                  : f === 'audit'
                  ? `Under Audit (${auditCount})`
                  : f === 'expelled'
                  ? `Expelled (${state.metrics.expelled})`
                  : 'All (100)'}
              </button>
            ))}
          </div>
          <div className="ap-agent-list">
            {directoryAgents.map((agent) => {
              const badge = statusBadge(agent, state);
              const seatIdx = photoSeatMap.get(agent.id);
              return (
                <button
                  key={agent.id}
                  type="button"
                  className={`ap-agent-row${
                    agent.id === selectedAgentId ? ' ap-agent-row--selected' : ''
                  }`}
                  onClick={() => onSelectAgent(agent.id)}
                >
                  <div className="ap-agent-row__main">
                    <span className="ap-mono">{agent.id}</span>
                    <span className="ap-muted ap-small">
                      {agent.publicRole} · {formatPhotoSeatLabel(seatIdx)}
                    </span>
                  </div>
                  <div className="ap-agent-row__meta">
                    {agent.rapidSubmissionFlag && (
                      <span className="ap-tell-tag">Rapid submit</span>
                    )}
                    <span className={`ap-status-badge ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        selectedAgent && (
          <div className="ap-drawer__body">
            <div className="ap-kv-grid">
              <div className="ap-kv">
                <span className="ap-kv__label">Public Role</span>
                <span className="ap-kv__val">{selectedAgent.publicRole}</span>
              </div>
              <div className="ap-kv">
                <span className="ap-kv__label">Chamber Status</span>
                <span
                  className={`ap-status-badge ${
                    statusBadge(selectedAgent, state).cls
                  }`}
                >
                  {statusBadge(selectedAgent, state).label}
                </span>
              </div>
              <div className="ap-kv">
                <span className="ap-kv__label">Reputation</span>
                <span className="ap-kv__val ap-mono">
                  {selectedAgent.reputation} / 100
                </span>
              </div>
              <div className="ap-kv">
                <span className="ap-kv__label">Chamber Seat</span>
                <span className="ap-kv__val">
                  {formatPhotoSeatLabel(selectedSeatIdx)}
                </span>
              </div>
            </div>

            {selectedDelegation && (
              <div className="ap-alert ap-alert--juror">
                <strong>
                  {selectedDelegation.isIndependent
                    ? `Temporary Independent Delegation (${selectedDelegation.jurorId})`
                    : 'Summoned Peer Juror'}
                </strong>
                <span>
                  {selectedDelegation.isIndependent
                    ? `Seat ${formatPhotoSeatLabel(
                        selectedSeatIdx
                      )} temporarily hosts external adjudicator ${
                        selectedDelegation.jurorId
                      } for the active hearing. That ballot is separate from ${
                        selectedAgent.id
                      }’s own record.`
                    : `${selectedAgent.id} is seated as a peer juror for the active hearing.`}
                </span>
              </div>
            )}

            {selectedAgent.rapidSubmissionFlag && (
              <div className="ap-alert ap-alert--audit">
                <strong>Behavioral Tell:</strong> Unusually rapid proof submission detected (under 15s on a formal conjecture). Inspect submitted Lean 4 source below.
              </div>
            )}

            <div className="ap-drawer-section">
              <h3 className="ap-drawer-section__title">
                Submitted Proofs ({submittedProblems.length})
              </h3>
              {submittedProblems.length === 0 ? (
                <p className="ap-muted ap-small">
                  No active submissions currently in the 71-problem library.
                </p>
              ) : (
                <div className="ap-sub-list">
                  {submittedProblems.map((prob) => (
                    <button
                      key={prob.id}
                      type="button"
                      className="ap-sub-card"
                      onClick={() => onInspectProblem(prob.id)}
                    >
                      <div className="ap-sub-card__top">
                        <span className="ap-mono">Slot #{prob.slotNumber}</span>
                        <span className="ap-small ap-brass-text">
                          View Lean code →
                        </span>
                      </div>
                      <div className="ap-sub-card__title">{prob.title}</div>
                      <div className="ap-small ap-muted">
                        {prob.domain} · T+{prob.submittedAtMinute ?? 0}m
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="ap-drawer-section">
              <h3 className="ap-drawer-section__title">Governance Actions</h3>
              <div className="ap-action-stack">
                <button
                  type="button"
                  className="ap-key ap-key--sanction"
                  disabled={selectedAgent.visualStatus === 'expelled'}
                  onClick={() => onProposeSanction(selectedAgent.id)}
                >
                  <IconSanction />
                  <span>
                    {selectedAgent.visualStatus === 'expelled'
                      ? 'Agent Already Expelled'
                      : 'Propose Sanction (3-of-5)'}
                  </span>
                </button>
                {submittedProblems[0] && (
                  <button
                    type="button"
                    className="ap-key"
                    data-ledger=""
                    onClick={() => onInspectProblem(submittedProblems[0].id)}
                  >
                    <IconProofLedger />
                    <span>Audit Lean 4 Submission in Proof Ledger</span>
                  </button>
                )}
              </div>
            </div>

            <div className="ap-drawer-section">
              <h3 className="ap-drawer-section__title">Activity History</h3>
              <ul className="ap-history-list">
                {selectedAgent.history.map((item) => (
                  <li key={item.id} className="ap-history-item">
                    <span className="ap-mono ap-muted">T+{item.minute}m</span>
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )
      )}
    </aside>
  );
}
