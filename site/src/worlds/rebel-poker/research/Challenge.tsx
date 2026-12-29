import { useState } from 'react';

const HYPOTHETICAL_HOLDINGS = [
  {
    label: 'A♠ K♠',
    role: 'Top pair, top kicker',
    note: 'Wants to bet for value across streets.',
  },
  {
    label: '9♥ 8♥',
    role: 'Open-ended straight + flush draw',
    note: 'Semi-bluffs profitably with strong equity when called.',
  },
  {
    label: '6♣ 5♣',
    role: 'Missed low cards',
    note: 'Pure bluff candidate that folds to heavy pressure.',
  },
] as const;

export function Challenge() {
  const [selectedHolding, setSelectedHolding] = useState<number>(0);
  const [rockPct, setRockPct] = useState<number>(55);
  const [paperPct, setPaperPct] = useState<number>(25);

  // Keep three frequencies summing to 100%
  const clampedRock = Math.max(0, Math.min(100, rockPct));
  const clampedPaper = Math.max(0, Math.min(100 - clampedRock, paperPct));
  const scissorsPct = 100 - clampedRock - clampedPaper;

  const pR = clampedRock / 100;
  const pP = clampedPaper / 100;
  const pS = scissorsPct / 100;

  // Best-response expected payoff against (pR, pP, pS) in zero-sum RPS (+1 win, -1 loss)
  const brPaper = pR - pS;
  const brScissors = pP - pR;
  const brRock = pS - pP;
  const exploitability = Math.max(0, brPaper, brScissors, brRock);

  let bestResponse = 'Uniform (unexploitable)';
  if (exploitability > 0.005) {
    if (brPaper >= brScissors && brPaper >= brRock) {
      bestResponse = 'Always play Paper';
    } else if (brScissors >= brRock) {
      bestResponse = 'Always play Scissors';
    } else {
      bestResponse = 'Always play Rock';
    }
  }

  return (
    <section id="rp-beat-01" className="rp-beat">
      <div className="rp-beat__inner">
        <span className="rp-kicker">BEAT 01 · THE CHALLENGE OF IMPERFECT INFORMATION</span>
        <h2 className="rp-beat__headline">You cannot see the whole game.</h2>

        <div className="rp-beat__grid">
          <div className="rp-beat__prose">
            <p>
              Perfect-information search—as in chess or Go—can evaluate a single
              observed board state. In heads-up poker, the exact same public
              board conceals 1,326 possible private holdings for each player.
            </p>
            <p>
              Because the value of betting, calling, or folding depends on the
              probability distribution over hidden cards, an AI cannot search
              isolated states. Worse, any predictable pattern creates an
              exploitable leak.
            </p>

            {/* Same public board, multiple hidden holdings */}
            <div className="rp-holding-demo">
              <div className="rp-holding-demo__board">
                <span className="rp-kicker">SAME PUBLIC BOARD</span>
                <div className="rp-mini-cards">
                  <span>K♦</span>
                  <span className="is-red">7♥</span>
                  <span className="is-red">6♥</span>
                </div>
              </div>

              <div
                className="rp-holding-demo__tabs"
                role="tablist"
                aria-label="Possible opponent holdings"
              >
                {HYPOTHETICAL_HOLDINGS.map((h, i) => (
                  <button
                    key={h.label}
                    type="button"
                    role="tab"
                    aria-selected={selectedHolding === i}
                    className={`rp-pill-tab${selectedHolding === i ? ' is-active' : ''}`}
                    onClick={() => setSelectedHolding(i)}
                  >
                    {h.label}
                  </button>
                ))}
              </div>

              <div className="rp-holding-demo__caption">
                <strong>{HYPOTHETICAL_HOLDINGS[selectedHolding].role}</strong>
                <p>{HYPOTHETICAL_HOLDINGS[selectedHolding].note}</p>
              </div>
            </div>
          </div>

          {/* Interactive Rock-Paper-Scissors Exploitability Diagram */}
          <div className="rp-rps-card">
            <div className="rp-rps-card__head">
              <span className="rp-kicker">INTERACTIVE · EXPLOITABILITY IN RPS</span>
              <button
                type="button"
                className="rp-link-btn"
                onClick={() => {
                  setRockPct(33);
                  setPaperPct(34);
                }}
              >
                Set Nash (⅓, ⅓, ⅓)
              </button>
            </div>

            <p className="rp-rps-card__sub">
              Drag your action frequencies. Any deviation from uniform play lets
              a best-response opponent extract positive expected value.
            </p>

            <div className="rp-rps-sliders">
              <label>
                <span>
                  Rock <strong className="rp-mono">{clampedRock}%</strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={clampedRock}
                  onChange={(e) => {
                    const r = parseInt(e.target.value, 10);
                    setRockPct(r);
                    if (r + clampedPaper > 100) setPaperPct(100 - r);
                  }}
                />
              </label>

              <label>
                <span>
                  Paper <strong className="rp-mono">{clampedPaper}%</strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100 - clampedRock}
                  value={clampedPaper}
                  onChange={(e) => setPaperPct(parseInt(e.target.value, 10))}
                />
              </label>

              <div className="rp-rps-readonly">
                <span>Scissors (remainder)</span>
                <strong className="rp-mono">{scissorsPct}%</strong>
              </div>
            </div>

            <div className="rp-rps-meter">
              <div>
                <span className="rp-kicker">BEST-RESPONSE COUNTER</span>
                <strong>{bestResponse}</strong>
              </div>
              <div>
                <span className="rp-kicker">EXPLOITABILITY</span>
                <strong
                  className={`rp-mono ${
                    exploitability > 0.05 ? 'rp-negative' : 'rp-positive'
                  }`}
                >
                  {(exploitability * 100).toFixed(1)}% / game
                </strong>
              </div>
            </div>
          </div>
        </div>

        <blockquote className="rp-transition-quote">
          What if the state being searched included uncertainty itself?
        </blockquote>
      </div>
    </section>
  );
}
