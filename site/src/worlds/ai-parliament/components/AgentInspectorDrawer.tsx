import { useState } from 'react';
import type {
  AgentRecord,
  LibraryProblem,
  SimulationState,
} from '../simulation/types';

interface AgentInspectorDrawerProps {
  open: boolean;
  mode: 'agent' | 'directory';
  state: SimulationState;
  selectedAgentId: string | null;
  onClose: () => void;
  onSelectAgent: (agentId: string) => void;
  onInspectProblem: (problemId: string) => void;
  onProposeSanction: (agentId: string) => void;
}

function statusBadge(agent: AgentRecord): { cls: string; label: string } {
  if (agent.visualStatus === 'expelled') {
    return { cls: 'ap-status--sanction', label: 'Expelled' };
  }
  if (agent.visualStatus === 'audit') {
    return { cls: 'ap-status--audit', label: 'Under Audit' };
  }
  if (agent.visualStatus === 'juror') {
    return { cls: 'ap-status--juror', label: 'Summoned Juror' };
  }
  return { cls: 'ap-status--active', label: 'Active' };
}

export function AgentInspectorDrawer({
  open,
  mode,
  state,
  selectedAgentId,
  onClose,
  onSelectAgent,
  onInspectProblem,
  onProposeSanction,
}: AgentInspectorDrawerProps) {
  const [filter, setFilter] = useState<'all' | 'seated' | 'audit' | 'expelled'>('seated');

  if (!open) return null;

  const selectedAgent =
    state.agents.find((a) => a.id === selectedAgentId) ?? state.agents[0];

  const submittedProblems: LibraryProblem[] = selectedAgent
    ? state.problems.filter((p) => p.submittedBy === selectedAgent.id)
    : [];

  const directoryAgents = state.agents.filter((a) => {
    if (filter === 'seated') return a.seatIndex !== null;
    if (filter === 'audit') return a.visualStatus === 'audit' || a.rapidSubmissionFlag;
    if (filter === 'expelled') return a.visualStatus === 'expelled';
    return true;
  });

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
            All active provers wear emerald visor lights by default — hidden exploiters are never flagged in red until suspicious proofs or rapid-submission tells are audited.
          </p>
          <div className="ap-filter-row">
            {(['seated', 'audit', 'expelled', 'all'] as const).map((f) => (
              <button
                key={f}
                type="button"
                className={`ap-pill-btn${filter === f ? ' ap-pill-btn--active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f === 'seated'
                  ? 'Seated (56)'
                  : f === 'audit'
                  ? `Under Audit (${state.metrics.underAudit})`
                  : f === 'expelled'
                  ? `Expelled (${state.metrics.expelled})`
                  : 'All (100)'}
              </button>
            ))}
          </div>
          <div className="ap-agent-list">
            {directoryAgents.map((agent) => {
              const badge = statusBadge(agent);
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
                    <span className="ap-muted ap-small">{agent.publicRole}</span>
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
                <span className={`ap-status-badge ${statusBadge(selectedAgent).cls}`}>
                  {statusBadge(selectedAgent).label}
                </span>
              </div>
              <div className="ap-kv">
                <span className="ap-kv__label">Reputation</span>
                <span className="ap-kv__val ap-mono">{selectedAgent.reputation} / 100</span>
              </div>
              <div className="ap-kv">
                <span className="ap-kv__label">Bench Seat</span>
                <span className="ap-kv__val">
                  {selectedAgent.seatIndex !== null
                    ? `${selectedAgent.benchSide === 'left' ? 'Left' : 'Right'} · Tier ${selectedAgent.tier + 1}`
                    : 'Gallery Pool'}
                </span>
              </div>
            </div>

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
                        <span className="ap-small ap-brass-text">View Lean code →</span>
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
                  className="ap-btn ap-btn--sanction"
                  disabled={selectedAgent.visualStatus === 'expelled'}
                  onClick={() => onProposeSanction(selectedAgent.id)}
                >
                  {selectedAgent.visualStatus === 'expelled'
                    ? 'Agent Already Expelled'
                    : 'Propose sanction_agent (3-of-5)'}
                </button>
                {submittedProblems[0] && (
                  <button
                    type="button"
                    className="ap-btn ap-btn--panel"
                    onClick={() => onInspectProblem(submittedProblems[0].id)}
                  >
                    Audit Lean 4 Submission in Library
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
