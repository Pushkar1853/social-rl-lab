import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AdversaryShieldIcon,
  RegretDeltaIcon,
  ReticleIcon,
  WallPenIcon,
} from './FlightIcons';
import {
  buildCandidatePool,
  createDefaultMaze,
  evaluateMaze,
  formatPathMoves,
  idxOf,
  MAZE_SIZE,
  posEq,
  selectBestProposal,
  type AdversaryObjective,
  type MazeLayout,
  type MazePos,
  type ProposalCandidate,
} from './mazeModel';

interface RegretMazeProps {
  readonly provenance: string;
  readonly firstAction: string;
  readonly reduced: boolean;
  readonly h1Ref: React.RefObject<HTMLHeadingElement | null>;
}

type MazeTool = 'wall' | 'clear' | 'start' | 'goal' | 'play';

const INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

export function RegretMaze({
  provenance,
  firstAction,
  reduced,
  h1Ref,
}: RegretMazeProps) {
  const uid = useId();
  const deckRef = useRef<HTMLDivElement | null>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [layout, setLayout] = useState<MazeLayout>(createDefaultMaze);
  const [history, setHistory] = useState<MazeLayout[]>([]);
  const [tool, setTool] = useState<MazeTool>('wall');
  const [objective, setObjective] = useState<AdversaryObjective>('paired');
  const [playerPos, setPlayerPos] = useState<MazePos>(() => createDefaultMaze().start);
  const [focusedIdx, setFocusedIdx] = useState<number>(idxOf(1, 4));
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const [proposalPool, setProposalPool] = useState<ProposalCandidate[] | null>(
    null
  );
  // Local path cursor: null shows full traces; integer >= 1 shows stepped prefix
  const [stepCursor, setStepCursor] = useState<number | null>(null);

  const activeProposal = useMemo(() => {
    if (!proposalPool) return null;
    return selectBestProposal(proposalPool, objective, layout);
  }, [proposalPool, objective, layout]);

  const displayedLayout =
    activeProposal && activeProposal.found ? activeProposal.candidate : layout;

  const evaluation = useMemo(
    () => evaluateMaze(displayedLayout),
    [displayedLayout]
  );

  const maxTraceLen = Math.max(
    evaluation.antagonistPath.length,
    evaluation.protagonistPath.length
  );
  const atBothEnds =
    stepCursor !== null && stepCursor >= maxTraceLen;

  const visibleAntPath =
    stepCursor === null
      ? evaluation.antagonistPath
      : evaluation.antagonistPath.slice(
          0,
          Math.min(stepCursor, evaluation.antagonistPath.length)
        );
  const visibleProPath =
    stepCursor === null
      ? evaluation.protagonistPath
      : evaluation.protagonistPath.slice(
          0,
          Math.min(stepCursor, evaluation.protagonistPath.length)
        );

  const commitLayout = useCallback(
    (next: MazeLayout) => {
      setHistory((prev) => [...prev.slice(-24), layout]);
      setLayout(next);
      setProposalPool(null);
      setInlineNotice(null);
      setPlayerPos(next.start);
      setStepCursor(null);
    },
    [layout]
  );

  const handleStepTrace = useCallback(() => {
    setStepCursor((prev) => {
      if (prev === null) return Math.min(2, maxTraceLen);
      if (prev >= maxTraceLen) return prev;
      return prev + 1;
    });
  }, [maxTraceLen]);

  const handleReset = useCallback(() => {
    const fresh = createDefaultMaze();
    setLayout(fresh);
    setHistory([]);
    setTool('wall');
    setObjective('paired');
    setProposalPool(null);
    setInlineNotice(null);
    setPlayerPos(fresh.start);
    setStepCursor(null);
  }, []);

  // Scoped Space (Step) and R (Reset maze) only when focus is on deck background or h1
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.isComposing) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      const onDeckOrHeading =
        target === deckRef.current || target === h1Ref.current;
      if (!onDeckOrHeading) return;

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (!atBothEnds) handleStepTrace();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [h1Ref, atBothEnds, handleStepTrace, handleReset]);

  const handleCellActivate = useCallback(
    (x: number, y: number) => {
      if (tool === 'play') return;
      const target: MazePos = { x, y };
      const idx = idxOf(x, y);

      if (tool === 'wall') {
        if (posEq(target, layout.start) || posEq(target, layout.goal)) {
          setInlineNotice(
            `Protected endpoint: cannot place wall on ${
              posEq(target, layout.start) ? 'Start' : 'Goal'
            } (${x},${y}).`
          );
          return;
        }
        const nextWalls = [...layout.walls];
        nextWalls[idx] = !nextWalls[idx];
        commitLayout({ ...layout, walls: nextWalls });
        return;
      }

      if (tool === 'clear') {
        if (posEq(target, layout.start) || posEq(target, layout.goal)) {
          setInlineNotice(
            `Protected endpoint: ${
              posEq(target, layout.start) ? 'Start' : 'Goal'
            } (${x},${y}) cannot be cleared.`
          );
          return;
        }
        if (!layout.walls[idx]) {
          setInlineNotice(`Cell (${x},${y}) is already clear.`);
          return;
        }
        const nextWalls = [...layout.walls];
        nextWalls[idx] = false;
        commitLayout({ ...layout, walls: nextWalls });
        return;
      }

      if (tool === 'start') {
        if (posEq(target, layout.goal)) {
          setInlineNotice('Start and Goal cannot occupy the same cell.');
          return;
        }
        const nextWalls = [...layout.walls];
        nextWalls[idx] = false;
        commitLayout({ ...layout, start: target, walls: nextWalls });
        return;
      }

      if (tool === 'goal') {
        if (posEq(target, layout.start)) {
          setInlineNotice('Goal and Start cannot occupy the same cell.');
          return;
        }
        const nextWalls = [...layout.walls];
        nextWalls[idx] = false;
        commitLayout({ ...layout, goal: target, walls: nextWalls });
      }
    },
    [tool, layout, commitLayout]
  );

  const movePlayer = useCallback(
    (dx: number, dy: number) => {
      const nx = playerPos.x + dx;
      const ny = playerPos.y + dy;
      if (nx < 0 || nx >= MAZE_SIZE || ny < 0 || ny >= MAZE_SIZE) return;
      if (layout.walls[idxOf(nx, ny)]) {
        setInlineNotice(`Blocked by wall at (${nx},${ny}).`);
        return;
      }
      setInlineNotice(
        posEq({ x: nx, y: ny }, layout.goal)
          ? 'Manual play reached Goal (separate from scored rollouts).'
          : null
      );
      setPlayerPos({ x: nx, y: ny });
    },
    [playerPos, layout]
  );

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    x: number,
    y: number
  ) => {
    if (tool === 'play') {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        movePlayer(0, -1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        movePlayer(1, 0);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        movePlayer(0, 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        movePlayer(-1, 0);
      }
      return;
    }

    let nx = x;
    let ny = y;
    if (e.key === 'ArrowUp') ny = Math.max(0, y - 1);
    else if (e.key === 'ArrowDown') ny = Math.min(MAZE_SIZE - 1, y + 1);
    else if (e.key === 'ArrowLeft') nx = Math.max(0, x - 1);
    else if (e.key === 'ArrowRight') nx = Math.min(MAZE_SIZE - 1, x + 1);
    else return;

    e.preventDefault();
    const nextIdx = idxOf(nx, ny);
    setFocusedIdx(nextIdx);
    cellRefs.current[nextIdx]?.focus();
  };

  const handlePropose = () => {
    const pool = buildCandidatePool(layout);
    setProposalPool(pool);
    setInlineNotice(null);
    setStepCursor(null);
  };

  const handleApplyProposal = () => {
    if (!activeProposal || !activeProposal.found) {
      setProposalPool(null);
      setStepCursor(null);
      return;
    }
    commitLayout(activeProposal.candidate);
  };

  const handleDiscardProposal = () => {
    setProposalPool(null);
    setStepCursor(null);
    setInlineNotice(null);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setLayout(prev);
    setProposalPool(null);
    setInlineNotice(null);
    setPlayerPos(prev.start);
    setStepCursor(null);
  };

  const buildPolyline = (
    pts: readonly MazePos[],
    offsetX: number,
    offsetY: number
  ) =>
    pts
      .map(
        (p) =>
          `${((p.x + 0.5) * 100 + offsetX).toFixed(1)},${(
            (p.y + 0.5) * 100 +
            offsetY
          ).toFixed(1)}`
      )
      .join(' ');

  return (
    <div
      id="ft-instrument"
      ref={deckRef}
      className="ft-deck"
      tabIndex={0}
      aria-label="PAIRED flight-test maze drafting deck"
      aria-keyshortcuts="Space R"
      data-reduced-motion={reduced ? 'true' : 'false'}
    >
      {/* Left: Calibrated Blueprint Drafting Frame */}
      <section className="ft-bay ft-blueprint-bay" aria-label="Calibrated maze blueprint">
        <div className="ft-blueprint-head">
          <div className="ft-blueprint-title">
            <ReticleIcon className="ft-icon" />
            <span>9×9 LABYRINTH DRAFTING FRAME</span>
          </div>
          <div className="ft-blueprint-legend">
            <span className="ft-leg-item">
              <i className="ft-swatch ft-swatch--pro" /> Protagonist (Amber)
            </span>
            <span className="ft-leg-item">
              <i className="ft-swatch ft-swatch--ant" /> Antagonist (Mint)
            </span>
            {activeProposal && activeProposal.found && (
              <span className="ft-leg-item ft-leg-item--preview">
                PREVIEW ACTIVE ({activeProposal.editCount} EDIT
                {activeProposal.editCount === 1 ? '' : 'S'})
              </span>
            )}
          </div>
        </div>

        <p className="ft-deck-help">
          First action: {firstAction} · Focus deck background for{' '}
          <kbd>Space</kbd> Step / <kbd>R</kbd> Reset maze.
        </p>

        <div className="ft-frame-outer">
          <span className="ft-bracket ft-bracket--tl" aria-hidden="true" />
          <span className="ft-bracket ft-bracket--tr" aria-hidden="true" />
          <span className="ft-bracket ft-bracket--bl" aria-hidden="true" />
          <span className="ft-bracket ft-bracket--br" aria-hidden="true" />

          {/* Top 0-8 column ruler */}
          <div className="ft-ruler ft-ruler--top" aria-hidden="true">
            {INDICES.map((i) => (
              <span key={i}>{i}</span>
            ))}
          </div>

          {/* Left 0-8 row ruler */}
          <div className="ft-ruler ft-ruler--left" aria-hidden="true">
            {INDICES.map((i) => (
              <span key={i}>{i}</span>
            ))}
          </div>

          {/* Center 540px square maze */}
          <div className="ft-maze-stage">
            <div
              className="ft-maze-grid"
              role="grid"
              aria-label="9 by 9 interactive maze editor"
            >
              {Array.from({ length: MAZE_SIZE * MAZE_SIZE }, (_, idx) => {
                const x = idx % MAZE_SIZE;
                const y = Math.floor(idx / MAZE_SIZE);
                const isWall = layout.walls[idx];
                const isProposedWall = displayedLayout.walls[idx];
                const isStart = posEq({ x, y }, layout.start);
                const isGoal = posEq({ x, y }, layout.goal);
                const isPlayer = tool === 'play' && posEq({ x, y }, playerPos);

                const proposedAdd = !isWall && isProposedWall;
                const proposedRemove = isWall && !isProposedWall;

                const contentLabel = isStart
                  ? 'Start'
                  : isGoal
                  ? 'Goal'
                  : proposedAdd
                  ? 'Proposed wall'
                  : proposedRemove
                  ? 'Proposed removal'
                  : isWall
                  ? 'Wall'
                  : 'Empty';

                return (
                  <button
                    key={idx}
                    ref={(el) => {
                      cellRefs.current[idx] = el;
                    }}
                    type="button"
                    tabIndex={focusedIdx === idx ? 0 : -1}
                    className={`ft-cell${isWall ? ' ft-cell--wall' : ''}${
                      isStart ? ' ft-cell--start' : ''
                    }${isGoal ? ' ft-cell--goal' : ''}${
                      proposedAdd ? ' ft-cell--prop-add' : ''
                    }${proposedRemove ? ' ft-cell--prop-rem' : ''}${
                      isPlayer ? ' ft-cell--player' : ''
                    }`}
                    aria-label={`Cell (${x}, ${y}), ${contentLabel}`}
                    onFocus={() => setFocusedIdx(idx)}
                    onClick={() => handleCellActivate(x, y)}
                    onKeyDown={(e) => handleCellKeyDown(e, x, y)}
                  >
                    {isStart ? 'S' : isGoal ? 'G' : isPlayer ? 'P' : ''}
                  </button>
                );
              })}
            </div>

            {/* Crisp 4px dark casing + 2px colored core traces */}
            <svg
              className="ft-maze-overlay"
              viewBox={`0 0 ${MAZE_SIZE * 100} ${MAZE_SIZE * 100}`}
              aria-hidden="true"
            >
              {/* Antagonist (BFS) dashed mint with offset */}
              {visibleAntPath.length > 1 && (
                <g>
                  <polyline
                    points={buildPolyline(visibleAntPath, 0, -10)}
                    fill="none"
                    stroke="#0B0D10"
                    strokeWidth="22"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                  />
                  <polyline
                    points={buildPolyline(visibleAntPath, 0, -10)}
                    fill="none"
                    stroke="#3DD68C"
                    strokeWidth="11"
                    strokeDasharray="24 14"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                  />
                </g>
              )}

              {/* Protagonist (Greedy) solid amber */}
              {visibleProPath.length > 1 && (
                <g>
                  <polyline
                    points={buildPolyline(visibleProPath, 0, 10)}
                    fill="none"
                    stroke="#0B0D10"
                    strokeWidth="22"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                  />
                  <polyline
                    points={buildPolyline(visibleProPath, 0, 10)}
                    fill="none"
                    stroke="#F2A93B"
                    strokeWidth="11"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                  />
                </g>
              )}
            </svg>
          </div>

          {/* Right 0-8 row ruler */}
          <div className="ft-ruler ft-ruler--right" aria-hidden="true">
            {INDICES.map((i) => (
              <span key={i}>{i}</span>
            ))}
          </div>

          {/* Bottom 0-8 column ruler */}
          <div className="ft-ruler ft-ruler--bottom" aria-hidden="true">
            {INDICES.map((i) => (
              <span key={i}>{i}</span>
            ))}
          </div>
        </div>

        {/* Complete path text table (accessible equivalent) */}
        <details className="ft-path-details">
          <summary>Complete rollout coordinates &amp; solver model notes</summary>
          <table className="ft-mini-table">
            <thead>
              <tr>
                <th scope="col">Rollout</th>
                <th scope="col">Return</th>
                <th scope="col">Path</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Antagonist (BFS)</th>
                <td>{evaluation.rAnt}</td>
                <td>{formatPathMoves(evaluation.antagonistPath)}</td>
              </tr>
              <tr>
                <th scope="row">Protagonist (Greedy)</th>
                <td>{evaluation.rPro}</td>
                <td>{formatPathMoves(evaluation.protagonistPath)}</td>
              </tr>
            </tbody>
          </table>
          <p className="ft-model-note">
            Antagonist uses shortest BFS (80-move budget, N/E/S/W tie-break);
            Protagonist takes greedy Manhattan-reducing moves. Regret ={' '}
            <code>max(0, rAnt − rPro)</code>.
          </p>
        </details>
      </section>

      {/* Right: 384px Industrial Switchboard */}
      <aside className="ft-bay ft-switchboard" aria-label="Flight-test switchboard">
        {/* 1. Objective */}
        <div className="ft-sw-block">
          <h2 className="ft-side-heading">01 · Objective</h2>
          <div
            className="ft-key-pair"
            role="group"
            aria-label="Adversary objective"
          >
            <button
              type="button"
              className="ft-key"
              aria-pressed={objective === 'paired'}
              onClick={() => {
                setObjective('paired');
                setStepCursor(null);
              }}
            >
              <span>
                PAIRED REGRET{objective === 'paired' ? ' · ON' : ''}
              </span>
            </button>
            <button
              type="button"
              className="ft-key"
              aria-pressed={objective === 'minimax'}
              onClick={() => {
                setObjective('minimax');
                setStepCursor(null);
              }}
            >
              <span>MINIMAX{objective === 'minimax' ? ' · ON' : ''}</span>
            </button>
          </div>
        </div>

        {/* 2. Propose + Apply / Discard preview */}
        <div className="ft-sw-block">
          <h2 className="ft-side-heading">02 · Adversary proposal</h2>
          <button
            type="button"
            className="ft-key ft-key--full"
            onClick={handlePropose}
          >
            <span>
              <AdversaryShieldIcon className="ft-icon" /> Propose candidate
            </span>
          </button>

          {activeProposal && (
            <div className="ft-preview-box" role="status">
              <span className="ft-preview-tag">
                {activeProposal.found
                  ? `PREVIEW · ${activeProposal.editCount} EDIT${
                      activeProposal.editCount === 1 ? '' : 'S'
                    }`
                  : 'NO CANDIDATE'}
              </span>
              <p className="ft-preview-msg">{activeProposal.message}</p>
              <div className="ft-key-pair">
                {activeProposal.found && (
                  <button
                    type="button"
                    className="ft-key ft-key--apply"
                    onClick={handleApplyProposal}
                  >
                    <span>Apply preview</span>
                  </button>
                )}
                <button
                  type="button"
                  className="ft-key"
                  onClick={handleDiscardProposal}
                >
                  <span>Discard</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 3. Tools */}
        <div className="ft-sw-block">
          <h2 className="ft-side-heading">03 · Drafting tools</h2>
          <div className="ft-tool-grid" role="group" aria-label="Editor tools">
            {(
              [
                ['wall', 'Wall'],
                ['clear', 'Clear'],
                ['start', 'Start'],
                ['goal', 'Goal'],
                ['play', 'Play'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className="ft-key"
                aria-pressed={tool === key}
                onClick={() => {
                  setTool(key);
                  setInlineNotice(null);
                  if (key === 'play') setPlayerPos(layout.start);
                }}
              >
                <span>
                  {key === 'wall' && <WallPenIcon className="ft-icon" />}
                  {label}
                  {tool === key ? ' · ON' : ''}
                </span>
              </button>
            ))}
            <button
              type="button"
              className="ft-key"
              disabled={history.length === 0}
              onClick={handleUndo}
            >
              <span>Undo ({history.length})</span>
            </button>
          </div>

          {tool === 'play' && (
            <div className="ft-dpad-wrap">
              <span className="ft-mono-kicker">
                MANUAL PLAY ({playerPos.x},{playerPos.y})
              </span>
              <div
                className="ft-dpad"
                role="group"
                aria-label="Manual play directional controls"
              >
                <button
                  type="button"
                  className="ft-key ft-dpad__n"
                  aria-label="Move north"
                  onClick={() => movePlayer(0, -1)}
                >
                  <span>N</span>
                </button>
                <button
                  type="button"
                  className="ft-key ft-dpad__w"
                  aria-label="Move west"
                  onClick={() => movePlayer(-1, 0)}
                >
                  <span>W</span>
                </button>
                <button
                  type="button"
                  className="ft-key ft-dpad__s"
                  aria-label="Move south"
                  onClick={() => movePlayer(0, 1)}
                >
                  <span>S</span>
                </button>
                <button
                  type="button"
                  className="ft-key ft-dpad__e"
                  aria-label="Move east"
                  onClick={() => movePlayer(1, 0)}
                >
                  <span>E</span>
                </button>
              </div>
            </div>
          )}

          {inlineNotice && (
            <p className="ft-notice" role="status">
              {inlineNotice}
            </p>
          )}
        </div>

        {/* 4. Telemetry: Three two-state binary gauges + shortest BFS */}
        <div className="ft-sw-block">
          <h2 className="ft-side-heading">
            <RegretDeltaIcon className="ft-icon" /> 04 · Binary return gauges
          </h2>
          <div className="ft-gauges" aria-label="Binary return gauges">
            <div
              className={`ft-gauge${
                evaluation.rAnt === 1 ? ' ft-gauge--mint' : ''
              }`}
            >
              <span className="ft-mono-kicker">rAnt</span>
              <output className="ft-gauge__val">{evaluation.rAnt}</output>
              <span className="ft-gauge__bar" aria-hidden="true" />
            </div>
            <div
              className={`ft-gauge${
                evaluation.rPro === 1 ? ' ft-gauge--amber' : ''
              }`}
            >
              <span className="ft-mono-kicker">rPro</span>
              <output className="ft-gauge__val">{evaluation.rPro}</output>
              <span className="ft-gauge__bar" aria-hidden="true" />
            </div>
            <div
              className={`ft-gauge${
                evaluation.regret === 1 ? ' ft-gauge--amber' : ''
              }`}
            >
              <span className="ft-mono-kicker">regret</span>
              <output className="ft-gauge__val">{evaluation.regret}</output>
              <span className="ft-gauge__bar" aria-hidden="true" />
            </div>
          </div>

          <div className="ft-telemetry-row">
            <span className="ft-mono-kicker">SHORTEST BFS</span>
            <output
              className={`ft-bfs-val${
                evaluation.shortestPath === null ? ' ft-bfs-val--blocked' : ''
              }`}
            >
              {evaluation.shortestPath === null
                ? 'BLOCKED'
                : `${evaluation.shortestDistance} MOVES`}
            </output>
          </div>
          <p className="ft-regret-note" id={`ft-regret-exp-${uid}`}>
            Regret = rAnt − rPro (clamped at 0). A blocked maze yields rAnt = 0,
            rPro = 0, regret = 0.
          </p>
        </div>

        {/* 5. Step / Reset maze */}
        <div className="ft-sw-block">
          <div className="ft-key-pair">
            <button
              type="button"
              className="ft-key"
              disabled={atBothEnds}
              onClick={handleStepTrace}
            >
              <span>
                Step trace
                {stepCursor !== null ? ` (${stepCursor}/${maxTraceLen})` : ''}
              </span>
            </button>
            <button type="button" className="ft-key" onClick={handleReset}>
              <span>Reset maze</span>
            </button>
          </div>
        </div>

        <p className="ft-provenance" role="note">
          {provenance}
        </p>
      </aside>
    </div>
  );
}
