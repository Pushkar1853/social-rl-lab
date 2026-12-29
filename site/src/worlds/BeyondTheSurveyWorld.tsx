import { useCallback, useEffect, useRef, useState } from 'react';
import sprint2Data from '../data/sprints/sprint2-run.json';
import type { Sprint2RunRecord, SprintRunSlot } from '../data/sprints/types';
import type {
  BeyondTheSurveyScene,
  SurveyCameraView,
} from '../scene/BeyondTheSurveyScene';
import {
  detectWebGL,
  EvidenceSlotPanel,
  WorldReturnBar,
} from './shared/WorldChrome';

interface BeyondTheSurveyWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

const SPRINT2_SLOT = sprint2Data as unknown as SprintRunSlot<Sprint2RunRecord>;

type MethodTab = 'standard-q' | 'kl-offline' | 'dpo';

export function BeyondTheSurveyWorld({
  reducedMotion,
  onExitToDesktop,
}: BeyondTheSurveyWorldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<BeyondTheSurveyScene | null>(null);

  const [webglReady, setWebglReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [revealSupport, setRevealSupport] = useState(false);
  const [klRestraint, setKlRestraint] = useState(0.7);
  const [cameraView, setCameraView] = useState<SurveyCameraView>('drone');
  const [selectedMethod, setSelectedMethod] = useState<MethodTab>('standard-q');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (reducedMotion || !detectWebGL()) {
      setWebglReady(false);
      return;
    }

    let disposed = false;
    let instance: BeyondTheSurveyScene | null = null;

    const handleResize = () => instance?.resize();
    const handleVisibility = () => instance?.setVisible(!document.hidden);

    import('../scene/BeyondTheSurveyScene')
      .then(({ BeyondTheSurveyScene }) => {
        if (disposed || !canvasRef.current) return;
        instance = new BeyondTheSurveyScene(
          { canvas: canvasRef.current },
          (p) => setProgress(p)
        );
        instance.setRevealSupport(revealSupport);
        instance.setKlRestraint(klRestraint);
        instance.setCameraView(cameraView);
        sceneRef.current = instance;
        setWebglReady(true);
      })
      .catch(() => setWebglReady(false));

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      instance?.dispose();
      sceneRef.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    sceneRef.current?.setRevealSupport(revealSupport);
  }, [revealSupport]);

  useEffect(() => {
    sceneRef.current?.setKlRestraint(klRestraint);
  }, [klRestraint]);

  useEffect(() => {
    sceneRef.current?.setCameraView(cameraView);
  }, [cameraView]);

  const handleLaunch = useCallback(() => {
    if (reducedMotion) {
      setProgress(1);
      return;
    }
    sceneRef.current?.launch();
  }, [reducedMotion]);

  const handleScrub = useCallback((val: number) => {
    setProgress(val);
    sceneRef.current?.setProgress(val);
  }, []);

  return (
    <div className="preview-world survey-world">
      <WorldReturnBar
        worldTag="World 03 · Beyond the Survey"
        sprintNumber={2}
        theme="survey"
        onExitToDesktop={onExitToDesktop}
      />

      {/* Opening Interactive 3D Polar Terrain */}
      <section className="pw-hero survey-hero" aria-label="Beyond the Survey interactive simulation">
        {!reducedMotion ? (
          <canvas ref={canvasRef} className="pw-canvas" />
        ) : null}

        {(reducedMotion || !webglReady) && (
          <div className="pw-fallback-stage survey-fallback" aria-hidden="true">
            <svg viewBox="0 0 800 340" className="pw-fallback-svg">
              <rect width="800" height="340" fill="#dbe4e8" />
              {/* Observed survey valley */}
              <polygon points="0,340 0,245 140,225 280,235 420,220 420,340" fill="#F2F3EE" stroke="#344957" strokeWidth="2" />
              {/* Abyss */}
              <rect x="420" y="250" width="380" height="90" fill="#101A20" />
              {/* Phantom OOD mountain */}
              <polygon
                points="420,220 530,140 630,65 735,155 800,190 800,250 420,250"
                fill={revealSupport || progress > 0.6 ? 'none' : '#ACC2C9'}
                stroke="#F05B27"
                strokeWidth="2"
                strokeDasharray={revealSupport || progress > 0.6 ? '6 4' : 'none'}
              />
              <line x1="420" y1="60" x2="420" y2="320" stroke="#F05B27" strokeWidth="2" strokeDasharray="4 4" />
              <text x="200" y="295" textAnchor="middle" fill="#344957" fontSize="12" fontFamily="monospace">OBSERVED SUPPORT (SURVEYED)</text>
              <text x="615" y="295" textAnchor="middle" fill="#F2F3EE" fontSize="12" fontFamily="monospace">UNSURVEYED OOD ABYSS</text>
              {/* Rovers */}
              <circle cx={60 + progress * 560} cy={progress > 0.6 ? 78 : 225} r="9" fill="#F05B27" />
              <circle cx={60 + progress * (310 - klRestraint * 90)} cy="222" r="8" fill="#1F8A70" />
              <circle cx={60 + progress * 255} cy="232" r="8" fill="#2451D6" />
            </svg>
          </div>
        )}

        <div className="pw-hero-overlay">
          <div className="pw-hero-top survey-hero-top">
            <span className="pw-eyebrow">SPRINT 02 · OFFLINE RL VS DPO &amp; OOD EXTRAPOLATION</span>
            <h1 className="pw-title survey-title">Beyond the Survey</h1>
            <p className="pw-subtitle">
              What happens when an agent trusts a map of somewhere nobody has been?
            </p>
          </div>

          <div className="pw-hud survey-hud">
            <div className="pw-hud__header">
              <span className="pw-badge-sandbox">ILLUSTRATIVE SANDBOX</span>
              <div className="survey-legend">
                <span><i style={{ background: '#F05B27' }} />Standard Q-Learning</span>
                <span><i style={{ background: '#1F8A70' }} />KL Offline RL</span>
                <span><i style={{ background: '#2451D6' }} />DPO</span>
              </div>
            </div>

            <div className="pw-btn-group">
              <button
                type="button"
                className="pw-btn pw-btn--accent"
                onClick={handleLaunch}
              >
                Launch Expedition
              </button>
              <button
                type="button"
                className={`pw-btn${revealSupport ? ' pw-btn--active' : ''}`}
                onClick={() => setRevealSupport((v) => !v)}
              >
                {revealSupport ? 'Restore Ice Surface' : 'Reveal Support'}
              </button>
              <button
                type="button"
                className={`pw-btn${cameraView === 'drone' ? ' pw-btn--active' : ''}`}
                onClick={() => setCameraView('drone')}
              >
                Drone View
              </button>
              <button
                type="button"
                className={`pw-btn${cameraView === 'cliff' ? ' pw-btn--active' : ''}`}
                onClick={() => setCameraView('cliff')}
              >
                Cliff Edge
              </button>
              <button
                type="button"
                className={`pw-btn${cameraView === 'cross-section' ? ' pw-btn--active' : ''}`}
                onClick={() => setCameraView('cross-section')}
              >
                Cross-Section
              </button>
            </div>

            <div className="survey-sliders">
              <div className="pw-control-row">
                <label htmlFor="survey-progress" className="pw-control-label">
                  <span>Expedition Timeline</span>
                  <strong className="pw-mono-val">{Math.round(progress * 100)}%</strong>
                </label>
                <input
                  id="survey-progress"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={progress}
                  onChange={(e) => handleScrub(parseFloat(e.target.value))}
                  className="pw-slider survey-slider"
                />
              </div>

              <div className="pw-control-row">
                <label htmlFor="survey-kl" className="pw-control-label">
                  <span>KL Offline Restraint (β)</span>
                  <strong className="pw-mono-val">{klRestraint.toFixed(2)}</strong>
                </label>
                <input
                  id="survey-kl"
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={klRestraint}
                  onChange={(e) => setKlRestraint(parseFloat(e.target.value))}
                  className="pw-slider survey-slider"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scroll Narrative */}
      <main className="pw-article">
        <section className="pw-section">
          <span className="pw-sec-num">01 · THE MISSING GROUND</span>
          <h2 className="pw-sec-title">Observed samples vs extrapolated summits</h2>
          <p className="pw-lead">
            In offline reinforcement learning, the agent cannot collect fresh trajectories to
            falsify optimistic value estimates. Maximization over unsupported actions can climb
            extrapolated peaks with no data underneath.
          </p>

          <div className="pw-card-grid pw-card-grid--3">
            <div className="pw-card">
              <span className="pw-card__kicker">SURVEY MARKERS</span>
              <h3>Observed Dataset Support</h3>
              <p>Actions well-covered by the logged preference or behavior dataset.</p>
            </div>
            <div className="pw-card">
              <span className="pw-card__kicker">TERRAIN ELEVATION</span>
              <h3>Estimated Action Value</h3>
              <p>Learned Q-function surface. Accurate near survey stakes, unconstrained beyond them.</p>
            </div>
            <div className="pw-card">
              <span className="pw-card__kicker">WIREFRAME ABYSS</span>
              <h3>Extrapolation Error</h3>
              <p>Toggle “Reveal Support” above to strip the ice surface and expose unsupported peaks.</p>
            </div>
          </div>
        </section>

        <section className="pw-section">
          <span className="pw-sec-num">02 · THREE WAYS FORWARD</span>
          <h2 className="pw-sec-title">Standard Offline Q-Learning, KL Control &amp; DPO</h2>

          <div className="pw-btn-group" role="tablist" aria-label="Offline method comparison">
            <button
              type="button"
              role="tab"
              aria-selected={selectedMethod === 'standard-q'}
              className={`pw-btn${selectedMethod === 'standard-q' ? ' pw-btn--active' : ''}`}
              onClick={() => setSelectedMethod('standard-q')}
            >
              Standard Offline Q-Learning
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedMethod === 'kl-offline'}
              className={`pw-btn${selectedMethod === 'kl-offline' ? ' pw-btn--active' : ''}`}
              onClick={() => setSelectedMethod('kl-offline')}
            >
              KL-Controlled Offline RL
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedMethod === 'dpo'}
              className={`pw-btn${selectedMethod === 'dpo' ? ' pw-btn--active' : ''}`}
              onClick={() => setSelectedMethod('dpo')}
            >
              Direct Preference Optimization (DPO)
            </button>
          </div>

          <div className="pw-card survey-method-card">
            {selectedMethod === 'standard-q' && (
              <>
                <span className="pw-card__kicker">VALUE MAXIMIZATION · UNCONSTRAINED</span>
                <h3>y = r + γ max_a′ Q(s′, a′)</h3>
                <p>
                  The Bellman backup searches over all candidate actions a′, including out-of-distribution
                  actions never seen in the dataset. Positive function-approximation errors compound
                  across backups, creating phantom summits.
                </p>
              </>
            )}
            {selectedMethod === 'kl-offline' && (
              <>
                <span className="pw-card__kicker">BEHAVIOR-REGULARIZED OFFLINE RL</span>
                <h3>Penalizing departure from the behavior policy</h3>
                <p>
                  Adding a KL restraint penalty discourages the learned policy from drifting far
                  beyond the logged dataset support. Higher restraint reduces extrapolation risk
                  but limits improvement; it does not strictly guarantee in-distribution behavior.
                </p>
              </>
            )}
            {selectedMethod === 'dpo' && (
              <>
                <span className="pw-card__kicker">PREFERENCE-PAIR OBJECTIVE · NO LEARNED Q-SURFACE</span>
                <h3>Implicit reward via reference-relative log-probability ratios</h3>
                <p>
                  DPO bypasses explicit Q-value backups and optimizes directly on preferred (y_w)
                  versus rejected (y_l) response pairs using β · log[π_θ(y|x) / π_ref(y|x)].
                  DPO has no learned Q-surface in this comparison, and neither DPO nor KL control is
                  immune to distribution shift or evaluation gaming.
                </p>
                <div className="survey-pair-box">
                  <div>
                    <span className="pw-badge-sandbox">ILLUSTRATIVE PAIR</span>
                    <strong>Preferred (y_w):</strong> Direct factual correction grounded in evidence.
                  </div>
                  <div>
                    <span className="pw-badge-sandbox">REJECTED</span>
                    <strong>Rejected (y_l):</strong> Sycophantic agreement with a false user premise.
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        <section className="pw-section">
          <span className="pw-sec-num">03 · THE FIELD REPORT</span>
          <EvidenceSlotPanel slot={SPRINT2_SLOT} theme="survey" />

          <div className="pw-refs">
            <h3>References</h3>
            <ul>
              <li>Way Off-Policy: Batch Deep Reinforcement Learning of Human Preferences</li>
              <li>Direct Preference Optimization: Your Language Model is Secretly a Reward Model</li>
              <li>Off-Policy Deep Reinforcement Learning without Exploration</li>
              <li>Conservative Q-Learning for Offline Reinforcement Learning</li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
