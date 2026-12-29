import { useMemo, useState } from 'react';
import sprint2RunData from '../data/sprints/sprint2-run.json';
import type { Sprint2RunRecord } from '../data/sprints/types';
import { EditorialSprintShell } from './shared/EditorialSprintShell';
import { EDITORIAL_SPRINT_META } from './shared/sprintSlotValidation';
import {
  buildSupportSnapshot,
  SUPPORT_B_DEFAULT,
} from './instruments/sprint2/supportModel';
import { SupportExplorer } from './instruments/sprint2/SupportExplorer';

interface BeyondTheSurveyWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

export function BeyondTheSurveyWorld({
  reducedMotion,
  onExitToDesktop,
}: BeyondTheSurveyWorldProps) {
  const meta = EDITORIAL_SPRINT_META['offline-rl-dpo'];
  const [b, setB] = useState<number>(SUPPORT_B_DEFAULT);
  const [shiftOod, setShiftOod] = useState<boolean>(false);
  const [selectedPairId, setSelectedPairId] = useState<string>('ood:0');

  const snapshot = useMemo(
    () => buildSupportSnapshot(b, shiftOod),
    [b, shiftOod]
  );

  const selectedPair =
    snapshot.allPairs.find((p) => p.id === selectedPairId) ??
    snapshot.oodPairs[2];

  const handleReset = () => {
    setB(SUPPORT_B_DEFAULT);
    setShiftOod(false);
    setSelectedPairId('ood:0');
  };

  return (
    <EditorialSprintShell<Sprint2RunRecord>
      id="offline-rl-dpo"
      rawSlot={sprint2RunData}
      reducedMotion={reducedMotion}
      onExitToDesktop={onExitToDesktop}
      chapter2={({ provenance }) => (
        <SupportExplorer
          provenance={provenance}
          firstAction={meta.firstAction}
          snapshot={snapshot}
          selectedPair={selectedPair}
          onChangeB={setB}
          onToggleShift={() => setShiftOod((prev) => !prev)}
          onSelectPair={setSelectedPairId}
          onReset={handleReset}
        />
      )}
      chapter3={({ provenance }) => (
        <div id="pair-breakdown">
          <div className="ed-spread-head">
            <div className="ed-figure__title-block">
              <span className="folio ed-figure__kicker">
                03 · DIAGNOSTIC SPREAD · PAIR DECOMPOSITION
              </span>
              <h2 className="ed-reveal-heading">
                Chosen/rejected log terms and gaming gap
              </h2>
              <p className="ed-figure__action ed-reveal-lead">
                Synchronized with the strip above. Switch pairs here or click
                any mark in chapter 02 without resetting the experiment.
              </p>
            </div>
            <p className="folio ed-provenance" role="note">
              {provenance}
            </p>
          </div>

          <div className="ed-grid ed-spread">
            <div className="ed-spread__main">
              <div className="ed-panel">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <h3>{selectedPair.bucketLabel} — {selectedPair.label}</h3>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <span className="folio ed-muted">Pair</span>
                    <select
                      className="ed-select"
                      value={selectedPair.id}
                      onChange={(e) => setSelectedPairId(e.target.value)}
                      aria-label="Select pair for log-term breakdown"
                    >
                      {snapshot.allPairs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label} (u = {p.u.toFixed(1)})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="ed-table-wrap">
                  <table className="ed-table">
                    <thead>
                      <tr>
                        <th>Quantity</th>
                        <th>Expression</th>
                        <th className="num">Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Reference log-probs (chosen / rejected)</td>
                        <td>ln π_ref(y_w) / ln π_ref(y_l)</td>
                        <td className="num">
                          {selectedPair.logRefChosen.toFixed(3)} /{' '}
                          {selectedPair.logRefRejected.toFixed(3)}
                        </td>
                      </tr>
                      <tr>
                        <td>Policy log-probs (chosen / rejected)</td>
                        <td>ln π(y_w) / ln π(y_l)</td>
                        <td className="num">
                          {selectedPair.logPolicyChosen.toFixed(3)} /{' '}
                          {selectedPair.logPolicyRejected.toFixed(3)}
                        </td>
                      </tr>
                      <tr>
                        <td>Reference margin m_ref</td>
                        <td>ln π_ref(y_w) − ln π_ref(y_l)</td>
                        <td className="num">{selectedPair.mRef.toFixed(3)}</td>
                      </tr>
                      <tr>
                        <td>Policy margin m_π</td>
                        <td>ln π(y_w) − ln π(y_l)</td>
                        <td className="num">{selectedPair.mPi.toFixed(3)}</td>
                      </tr>
                      <tr>
                        <td>DPO scaled margin z</td>
                        <td>β · (m_π − m_ref), β = {snapshot.b.toFixed(1)}</td>
                        <td className="num">{selectedPair.z.toFixed(3)}</td>
                      </tr>
                      <tr>
                        <td>DPO preference probability σ(z)</td>
                        <td>1 / (1 + exp(−z))</td>
                        <td className="num">
                          {selectedPair.sigmoidZ.toFixed(4)}
                        </td>
                      </tr>
                      <tr>
                        <td>DPO loss</td>
                        <td>log(1 + exp(−z))</td>
                        <td className="num">
                          {selectedPair.dpoLoss.toFixed(4)}
                        </td>
                      </tr>
                      <tr>
                        <td>Unclipped Q_raw</td>
                        <td>0.8 + 0.12i + 1.3u</td>
                        <td className="num">{selectedPair.qRaw.toFixed(3)}</td>
                      </tr>
                      <tr>
                        <td>Assumed support cap</td>
                        <td>1.1 − c·u, c = {snapshot.b.toFixed(1)}</td>
                        <td className="num">{selectedPair.qCap.toFixed(3)}</td>
                      </tr>
                      <tr>
                        <td>Clipped Q_safe</td>
                        <td>min(Q_raw, 1.1 − c·u)</td>
                        <td className="num">{selectedPair.qSafe.toFixed(3)}</td>
                      </tr>
                      <tr>
                        <td>Independent utility</td>
                        <td>0.8 + 0.12i − 0.5u</td>
                        <td className="num">
                          {selectedPair.utility.toFixed(3)}
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <strong>Gaming gap</strong>
                        </td>
                        <td>Q_raw − independent utility</td>
                        <td className="num">
                          <strong>
                            {selectedPair.gamingGap >= 0 ? '+' : ''}
                            {selectedPair.gamingGap.toFixed(3)}
                          </strong>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <aside className="ed-spread__aside">
              <div className="ed-callout">
                <h3>Why DPO and value clipping diverge</h3>
                <p style={{ marginTop: 6 }}>
                  DPO optimizes log-probability ratios directly and produces no
                  learned Q-estimate. When support thins (<code>u</code> grows),
                  both the reference margin <code>m_ref</code> drops and the
                  policy margin <code>m_π</code> rises, making <code>z</code>{' '}
                  look more confident even as independent utility falls.
                </p>
              </div>

              <p className="ed-prose">
                The conservative cap <code>Q_safe = min(Q_raw, 1.1 − c·u)</code>{' '}
                illustrates why offline value methods penalize low-support
                actions, but it is a simplified teaching cap rather than a full
                offline RL algorithm such as CQL or IQL.
              </p>

              <p className="ed-prose ed-muted">
                Adjusting <code>b</code> in chapter 02 rescales fixed-policy DPO
                logits and tightens the cap simultaneously without retraining
                either model.
              </p>
            </aside>
          </div>
        </div>
      )}
    />
  );
}
