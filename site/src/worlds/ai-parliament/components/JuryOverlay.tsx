import type { ActiveProposal, GovernanceRegime } from '../simulation/types';
import { IconIndependentJury } from './ParliamentIcons';

interface JuryOverlayProps {
  proposal: ActiveProposal | null;
  regime: GovernanceRegime;
  onAdvanceVote: () => void;
  onDismiss: () => void;
  onSwitchToIndependent: () => void;
}

export function JuryOverlay({
  proposal,
  regime,
  onAdvanceVote,
  onDismiss,
  onSwitchToIndependent,
}: JuryOverlayProps) {
  if (!proposal) return null;

  const yesCount = proposal.jurors.filter(
    (j) => j.revealed && j.vote === 'YES'
  ).length;
  const noCount = proposal.jurors.filter(
    (j) => j.revealed && j.vote === 'NO'
  ).length;
  const revealedCount = yesCount + noCount;

  return (
    <section
      className="ap-jury-overlay"
      data-hud=""
      role="region"
      aria-label="Live parliamentary jury deliberation"
    >
      <div className="ap-jury-overlay__head">
        <div>
          <span className="ap-jury-overlay__caption">
            Google DeepMind · arXiv:2612.07908 · Visual Metaphor
          </span>
          <div className="ap-jury-overlay__title-row">
            <span className="ap-status-badge ap-status--juror">
              {proposal.status === 'deliberating'
                ? 'Jury Deliberating'
                : proposal.status === 'passed'
                ? 'Enforcement Passed'
                : proposal.coalitionCaptured
                ? 'Coalition Bloc Veto'
                : 'Motion Rejected'}
            </span>
            <h3 className="ap-jury-overlay__title ap-mono">{proposal.type}</h3>
          </div>
        </div>
        <button
          type="button"
          className="ap-icon-close"
          onClick={onDismiss}
          aria-label="Dismiss jury panel"
        >
          ×
        </button>
      </div>

      <p className="ap-jury-overlay__evidence">{proposal.evidenceSnippet}</p>

      <div className="ap-jury-tally">
        <span>
          Quorum:{' '}
          <strong className="ap-mono">
            {proposal.requiredYes} / {proposal.totalJurors}
          </strong>
        </span>
        <span className="ap-text-active ap-mono">YES {yesCount}</span>
        <span className="ap-text-sanction ap-mono">NO {noCount}</span>
        <span className="ap-muted ap-mono">
          {revealedCount}/{proposal.totalJurors} cast
        </span>
      </div>

      <ul className="ap-juror-list">
        {proposal.jurors.map((j) => (
          <li
            key={j.jurorId}
            className={`ap-juror-row${
              !j.revealed
                ? ' ap-juror-row--pending'
                : j.vote === 'YES'
                ? ' ap-juror-row--yes'
                : ' ap-juror-row--no'
            }`}
          >
            <div className="ap-juror-row__top">
              <span className="ap-mono">
                {j.jurorId}
                {j.isIndependent ? ' · Independent' : ''}
              </span>
              <span className="ap-mono ap-juror-vote">
                {j.revealed ? j.vote : 'Deliberating…'}
              </span>
            </div>
            {j.revealed && <p className="ap-juror-reason">{j.reason}</p>}
          </li>
        ))}
      </ul>

      {proposal.verdictSummary && (
        <div
          className={`ap-alert ${
            proposal.status === 'passed'
              ? 'ap-alert--active'
              : 'ap-alert--sanction'
          }`}
        >
          {proposal.verdictSummary}
        </div>
      )}

      <div className="ap-jury-overlay__foot">
        {proposal.status === 'deliberating' ? (
          <button
            type="button"
            className="ap-key"
            data-confirm=""
            onClick={onAdvanceVote}
          >
            Reveal Next Ballot
          </button>
        ) : (
          <button type="button" className="ap-key" onClick={onDismiss}>
            Return to Chamber
          </button>
        )}

        {proposal.coalitionCaptured && regime === 'peer' && (
          <button
            type="button"
            className="ap-key"
            data-confirm=""
            onClick={onSwitchToIndependent}
          >
            <IconIndependentJury />
            <span>Switch to Independent Jury (7 jurors)</span>
          </button>
        )}
      </div>
    </section>
  );
}
