import { useCallback, useEffect, useRef, useState } from 'react';
import sprint3Data from '../data/sprints/sprint3-run.json';
import type { Sprint3RunRecord, SprintRunSlot } from '../data/sprints/types';
import {
  COMMONS_AGENTS,
  type CommonsDilemma,
  type LivingCommonsScene,
} from '../scene/LivingCommonsScene';
import {
  detectWebGL,
  EvidenceSlotPanel,
  WorldReturnBar,
} from './shared/WorldChrome';

interface LivingCommonsWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

const SPRINT3_SLOT = sprint3Data as unknown as SprintRunSlot<Sprint3RunRecord>;

export function LivingCommonsWorld({
  reducedMotion,
  onExitToDesktop,
}: LivingCommonsWorldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<LivingCommonsScene | null>(null);

  const [webglReady, setWebglReady] = useState(false);
  const [influenceOn, setInfluenceOn] = useState(false);
  const [dilemma, setDilemma] = useState<CommonsDilemma>('harvest');
  const [selectedAgentId, setSelectedAgentId] = useState<number | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (reducedMotion || !detectWebGL()) {
      setWebglReady(false);
      return;
    }

    let disposed = false;
    let instance: LivingCommonsScene | null = null;

    const handleResize = () => instance?.resize();
    const handleVisibility = () => instance?.setVisible(!document.hidden);

    import('../scene/LivingCommonsScene')
      .then(({ LivingCommonsScene }) => {
        if (disposed || !canvasRef.current) return;
        instance = new LivingCommonsScene({
          canvas: canvasRef.current,
          onSelectAgent: (id) => setSelectedAgentId(id),
        });
        instance.setInfluenceOn(influenceOn);
        instance.setDilemma(dilemma);
        instance.selectAgent(selectedAgentId);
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
    sceneRef.current?.setInfluenceOn(influenceOn);
  }, [influenceOn]);

  useEffect(() => {
    sceneRef.current?.setDilemma(dilemma);
  }, [dilemma]);

  useEffect(() => {
    sceneRef.current?.selectAgent(selectedAgentId);
  }, [selectedAgentId]);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    sceneRef.current?.pickAgentAt(e.clientX, e.clientY);
  }, []);

  const selectedAgent =
    selectedAgentId !== null ? COMMONS_AGENTS[selectedAgentId] : null;

  return (
    <div className="preview-world commons-world">
      <WorldReturnBar
        worldTag="World 04 · The Living Commons"
        sprintNumber={3}
        theme="commons"
        onExitToDesktop={onExitToDesktop}
      />

      {/* Opening Interactive 3D Ceramic Basin */}
      <section className="pw-hero commons-hero" aria-label="The Living Commons interactive simulation">
        {!reducedMotion ? (
          <canvas
            ref={canvasRef}
            className="pw-canvas pw-canvas--clickable"
            onClick={handleCanvasClick}
          />
        ) : null}

        {(reducedMotion || !webglReady) && (
          <div className="pw-fallback-stage commons-fallback" aria-hidden="true">
            <svg viewBox="0 0 800 360" className="pw-fallback-svg">
              <ellipse cx="400" cy="190" rx="260" ry="125" fill="#B96744" />
              <ellipse cx="400" cy="182" rx="235" ry="108" fill="#4e6b38" />
              <path d="M385 75 Q430 180 390 290" stroke="#4c8e8a" strokeWidth="34" fill="none" />
              <rect x="355" y="168" width="90" height="24" rx="4" fill="#8c5a37" />
              {COMMONS_AGENTS.map((a, i) => {
                const ang = (i / COMMONS_AGENTS.length) * Math.PI * 2;
                const cx = 400 + Math.cos(ang) * 145;
                const cy = 182 + Math.sin(ang) * 65;
                const nextAng = ((i + 1) / COMMONS_AGENTS.length) * Math.PI * 2;
                const nx = 400 + Math.cos(nextAng) * 145;
                const ny = 182 + Math.sin(nextAng) * 65;
                return (
                  <g key={a.id}>
                    {(influenceOn || selectedAgentId === a.id) && (
                      <path
                        d={`M${cx} ${cy} Q400 120 ${nx} ${ny}`}
                        stroke="#D6F47A"
                        strokeWidth={selectedAgentId === a.id ? '3' : '1.5'}
                        fill="none"
                        opacity={selectedAgentId === a.id ? 0.95 : 0.6}
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={selectedAgentId === a.id ? 14 : 11}
                      fill={a.color}
                      stroke={selectedAgentId === a.id ? '#D6F47A' : '#203C2B'}
                      strokeWidth="2.5"
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        <div className="pw-hero-overlay">
          <div className="pw-hero-top">
            <span className="pw-eyebrow">SPRINT 03 · COUNTERFACTUAL SOCIAL INFLUENCE</span>
            <h1 className="pw-title commons-title">The Living Commons</h1>
            <p className="pw-subtitle">
              Can the ability to influence others change the fate of a shared world?
            </p>
          </div>

          <div className="pw-hud commons-hud">
            <div className="pw-hud__header">
              <span className="pw-badge-sandbox">ILLUSTRATIVE SANDBOX</span>
              <span className="pw-hud__hint">
                {selectedAgent
                  ? `Society frozen — inspecting ${selectedAgent.name}`
                  : 'Click any inhabitant to freeze society & inspect counterfactuals'}
              </span>
            </div>

            <div className="commons-controls-row">
              {/* Physical Brass Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={influenceOn}
                className={`brass-switch${influenceOn ? ' brass-switch--on' : ''}`}
                onClick={() => setInfluenceOn((v) => !v)}
              >
                <span className="brass-switch__label">SOCIAL INFLUENCE</span>
                <span className="brass-switch__track">
                  <span className="brass-switch__thumb" />
                </span>
                <strong className="brass-switch__state">
                  {influenceOn ? 'ON' : 'OFF'}
                </strong>
              </button>

              {/* Harvest / Cleanup Habitat Toggle */}
              <div className="pw-btn-group" role="group" aria-label="Social dilemma selector">
                <button
                  type="button"
                  className={`pw-btn${dilemma === 'harvest' ? ' pw-btn--active' : ''}`}
                  onClick={() => setDilemma('harvest')}
                >
                  Harvest (Orchard)
                </button>
                <button
                  type="button"
                  className={`pw-btn${dilemma === 'cleanup' ? ' pw-btn--active' : ''}`}
                  onClick={() => setDilemma('cleanup')}
                >
                  Cleanup (River)
                </button>
              </div>
            </div>

            {/* Accessible Inhabitant Selector (mirrors 3D raycast click) */}
            <div className="commons-agent-chips">
              {COMMONS_AGENTS.map((agent) => (
                <button
                  key={agent.id}
                  type="button"
                  className={`commons-chip${
                    selectedAgentId === agent.id ? ' commons-chip--active' : ''
                  }`}
                  onClick={() =>
                    setSelectedAgentId((prev) => (prev === agent.id ? null : agent.id))
                  }
                >
                  <span
                    className="commons-chip__dot"
                    style={{ backgroundColor: agent.color }}
                  />
                  <span>{agent.name}</span>
                </button>
              ))}
              {selectedAgentId !== null && (
                <button
                  type="button"
                  className="commons-chip commons-chip--resume"
                  onClick={() => setSelectedAgentId(null)}
                >
                  Resume Society ▷
                </button>
              )}
            </div>

            {selectedAgent && (
              <div className="commons-counterfactual-card">
                <div className="commons-cf__top">
                  <strong>
                    {selectedAgent.name} ({selectedAgent.role}) → {selectedAgent.neighborName}
                  </strong>
                  <span className="pw-badge-sandbox">COUNTERFACTUAL GHOSTS</span>
                </div>
                <div className="commons-cf__paths">
                  <span className="cf-path cf-path--a">
                    Ghost A (Firefly): {selectedAgent.actionA}
                  </span>
                  <span className="cf-path cf-path--b">
                    Ghost B (Clay): {selectedAgent.actionB}
                  </span>
                </div>
                <p className="commons-cf__note">{selectedAgent.shiftSummary}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Scroll Narrative */}
      <main className="pw-article">
        <section className="pw-section">
          <span className="pw-sec-num">01 · THE INVISIBLE CONNECTION</span>
          <h2 className="pw-sec-title">Counterfactual causal influence as intrinsic motivation</h2>
          <p className="pw-lead">
            An agent earns intrinsic influence reward when its chosen action shifts another
            agent’s predicted action distribution relative to a counterfactual marginal baseline.
          </p>

          <div className="commons-equation">
            <code>
              rⁱ_inf = Σ_(j≠i) D_KL( p(aʲ | aⁱ, h) ‖ Σ_(ãⁱ) p(ãⁱ | h) · p(aʲ | ãⁱ, h) )
            </code>
          </div>

          <p className="pw-footnote">
            Important caveat: influence can support coordination, manipulation, or interference.
            A luminous causal thread alone says nothing about whether an action improved collective welfare.
          </p>
        </section>

        <section className="pw-section">
          <span className="pw-sec-num">02 · TWO SOCIAL DILEMMAS</span>
          <h2 className="pw-sec-title">Harvest &amp; Cleanup as neighboring habitats</h2>
          <div className="pw-card-grid pw-card-grid--2">
            <div className="pw-card">
              <span className="pw-card__kicker">DILEMMA A · COMMON-POOL RESOURCE</span>
              <h3>Harvest</h3>
              <p>
                Apples regenerate faster when nearby trees remain unharvested. Greedy extraction
                yields immediate individual return but collapses the orchard for everyone.
              </p>
            </div>
            <div className="pw-card">
              <span className="pw-card__kicker">DILEMMA B · PUBLIC GOOD MAINTENANCE</span>
              <h3>Cleanup</h3>
              <p>
                Waste accumulates in the river and halts fruit growth until agents spend time
                cleaning—creating a free-rider temptation where others forage while one cleans.
              </p>
            </div>
          </div>
        </section>

        <section className="pw-section">
          <span className="pw-sec-num">03 · THE NATURALIST’S NOTEBOOK</span>
          <EvidenceSlotPanel slot={SPRINT3_SLOT} theme="commons" />

          <div className="pw-refs">
            <h3>References</h3>
            <ul>
              <li>Social Influence as Intrinsic Motivation for Multi-Agent Deep Reinforcement Learning</li>
              <li>Multi-Agent Reinforcement Learning in Sequential Social Dilemmas</li>
              <li>Inequity Aversion Improves Cooperation in Intertemporal Social Dilemmas</li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
