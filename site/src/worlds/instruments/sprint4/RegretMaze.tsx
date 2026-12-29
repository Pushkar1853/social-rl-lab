import { useCallback, useMemo, useRef, useState } from 'react';
import { FigureShell } from '../shared/FigureShell';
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
}

type MazeTool = 'wall' | 'start' | 'goal' | 'play';

export function RegretMaze({
  provenance,
  firstAction,
  reduced,
}: RegretMazeProps) {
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
  const [pathAnimKey, setPathAnimKey] = useState<number>(0);

  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);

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

  const commitLayout = useCallback((next: MazeLayout) => {
    setHistory((prev) => [...prev.slice(-24), layout]);
    setLayout(next);
    setProposalPool(null);
    setInlineNotice(null);
    setPlayerPos(next.start);
  }, [layout]);

  const handleCellActivate = useCallback(
    (x: number, y: number) => {
      if (tool === 'play') return;
      const target: MazePos = { x, y };
      const idx = idxOf(x, y);

      if (tool === 'wall') {
        if (posEq(target, layout.start) || posEq(target, layout.goal)) {
          setInlineNotice(
            `Cannot place a wall on ${
              posEq(target, layout.start) ? 'Start' : 'Goal'
            } (${x},${y}). Move the marker first.`
          );
          return;
        }
        const nextWalls = [...layout.walls];
        nextWalls[idx] = !nextWalls[idx];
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
          ? 'Manual play reached the Goal (kept separate from scored rollouts).'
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
    setPathAnimKey((k) => k + 1);
  };

  const handleApplyProposal = () => {
    if (!activeProposal || !activeProposal.found) {
      setProposalPool(null);
      return;
    }
    commitLayout(activeProposal.candidate);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setLayout(prev);
    setProposalPool(null);
    setInlineNotice(null);
    setPlayerPos(prev.start);
  };

  const handleReset = () => {
    const fresh = createDefaultMaze();
    setLayout(fresh);
    setHistory([]);
    setTool('wall');
    setObjective('paired');
    setProposalPool(null);
    setInlineNotice(null);
    setPlayerPos(fresh.start);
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
    <FigureShell
      id="regret-maze"
      chapterNumber="02 · PRIMARY INSTRUMENT · 4A"
      heading="PAIRED regret vs minimax adversary maze"
      firstAction={firstAction}
      provenance={provenance}
      layout="square"
      primaryControl={
        <div className="ed-sliders-stack">
          <div className="ed-btn-group" role="group" aria-label="Adversary objective">
            <button
              type="button"
              className={`ed-btn${objective === 'paired' ? ' ed-btn--accent' : ''}`}
              aria-pressed={objective === 'paired'}
              onClick={() => {
                setObjective('paired');
                if (proposalPool) setPathAnimKey((k) => k + 1);
              }}
            >
              PAIRED Regret
            </button>
            <button
              type="button"
              className={`ed-btn${objective === 'minimax' ? ' ed-btn--accent' : ''}`}
              aria-pressed={objective === 'minimax'}
              onClick={() => {
                setObjective('minimax');
                if (proposalPool) setPathAnimKey((k) => k + 1);
              }}
            >
              Minimax
            </button>
          </div>

          <div className="ed-btn-group">
            <button
              type="button"
              className="ed-btn ed-btn--active"
              onClick={handlePropose}
            >
              Adversary Propose
            </button>
            {activeProposal && (
              <>
                {activeProposal.found && (
                  <button
                    type="button"
                    className="ed-btn ed-btn--accent"
                    onClick={handleApplyProposal}
                  >
                    Apply ({activeProposal.editCount})
                  </button>
                )}
                <button
                  type="button"
                  className="ed-btn"
                  onClick={() => setProposalPool(null)}
                >
                  Cancel
                </button>
              </>
            )}
          </div>

          {activeProposal && (
            <p className="ed-callout" role="status">
              {activeProposal.message}
            </p>
          )}
          {inlineNotice && (
            <p className="ed-callout" role="status">
              {inlineNotice}
            </p>
          )}
        </div>
      }
      stage={
        <>
          <div className="ed-legend" aria-label="Path legend">
            <span className="ed-legend__item">
              <i className="ed-legend__swatch ed-legend__swatch--dotted" />
              Shortest BFS reference
            </span>
            <span className="ed-legend__item">
              <i className="ed-legend__swatch" />
              Antagonist (BFS)
            </span>
            <span className="ed-legend__item">
              <i className="ed-legend__swatch ed-legend__swatch--accent ed-legend__swatch--dashed" />
              Protagonist (greedy)
            </span>
          </div>

          <div className="ed-maze-stage">
            <div
              className="ed-maze-grid"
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
                    className={`ed-maze-cell${
                      isWall ? ' ed-maze-cell--wall' : ''
                    }${isStart ? ' ed-maze-cell--start' : ''}${
                      isGoal ? ' ed-maze-cell--goal' : ''
                    }${proposedAdd ? ' ed-maze-cell--proposed-add' : ''}${
                      proposedRemove ? ' ed-maze-cell--proposed-remove' : ''
                    }${isPlayer ? ' ed-maze-cell--player' : ''}`}
                    aria-label={`Cell (${x}, ${y}), ${contentLabel}`}
                    onFocus={() => setFocusedIdx(idx)}
                    onClick={() => handleCellActivate(x, y)}
                    onKeyDown={(e) => handleCellKeyDown(e, x, y)}
                  >
                    {isStart ? 'S' : isGoal ? 'G' : ''}
                  </button>
                );
              })}
            </div>

            <svg
              className="ed-maze-overlay"
              viewBox={`0 0 ${MAZE_SIZE * 100} ${MAZE_SIZE * 100}`}
              aria-hidden="true"
            >
              {evaluation.shortestPath && evaluation.shortestPath.length > 1 && (
                <polyline
                  points={buildPolyline(evaluation.shortestPath, 0, -14)}
                  fill="none"
                  stroke="#5E5247"
                  strokeWidth="6"
                  strokeDasharray="6 10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {evaluation.antagonistPath.length > 1 && (
                <polyline
                  key={`ant-${pathAnimKey}`}
                  className={
                    !reduced && activeProposal ? 'ed-maze-path--animate' : undefined
                  }
                  points={buildPolyline(evaluation.antagonistPath, 0, 0)}
                  fill="none"
                  stroke="#1B1612"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {evaluation.protagonistPath.length > 1 && (
                <polyline
                  points={buildPolyline(evaluation.protagonistPath, 0, 14)}
                  fill="none"
                  stroke="#8F5814"
                  strokeWidth="9"
                  strokeDasharray="18 12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </svg>
          </div>
        </>
      }
      outputs={
        <div className="ed-readouts" aria-label="Maze rollout scores">
          <div className="ed-readout">
            <span className="ed-readout__label">Shortest BFS</span>
            <output className="ed-readout__val">
              {evaluation.shortestDistance === null
                ? 'No path'
                : `${evaluation.shortestDistance} moves`}
            </output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">Antagonist R_ant</span>
            <output className="ed-readout__val">{evaluation.rAnt}</output>
          </div>
          <div className="ed-readout">
            <span className="ed-readout__label">Protagonist R_pro</span>
            <output className="ed-readout__val">{evaluation.rPro}</output>
          </div>
          <div className="ed-readout ed-readout--accent">
            <span className="ed-readout__label">Regret = max(0, R_ant − R_pro)</span>
            <output className="ed-readout__val">{evaluation.regret}</output>
          </div>
        </div>
      }
      secondaryControls={
        <div className="ed-sliders-stack" style={{ width: '100%' }}>
          <div className="ed-btn-group" role="group" aria-label="Editor tools">
            {(
              [
                ['wall', 'Wall'],
                ['start', 'Start'],
                ['goal', 'Goal'],
                ['play', 'Play'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`ed-btn${tool === key ? ' ed-btn--active' : ''}`}
                aria-pressed={tool === key}
                onClick={() => {
                  setTool(key);
                  setInlineNotice(null);
                  if (key === 'play') setPlayerPos(layout.start);
                }}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              className="ed-btn"
              disabled={history.length === 0}
              onClick={handleUndo}
            >
              Undo
            </button>
          </div>

          {tool === 'play' && (
            <div>
              <span className="folio ed-muted" style={{ display: 'block', marginBottom: 6 }}>
                Manual Play ({playerPos.x},{playerPos.y})
              </span>
              <div className="ed-dpad" role="group" aria-label="Manual play directional pad">
                <button
                  type="button"
                  className="ed-btn ed-dpad__up"
                  aria-label="Move north"
                  onClick={() => movePlayer(0, -1)}
                >
                  N
                </button>
                <button
                  type="button"
                  className="ed-btn ed-dpad__left"
                  aria-label="Move west"
                  onClick={() => movePlayer(-1, 0)}
                >
                  W
                </button>
                <button
                  type="button"
                  className="ed-btn ed-dpad__down"
                  aria-label="Move south"
                  onClick={() => movePlayer(0, 1)}
                >
                  S
                </button>
                <button
                  type="button"
                  className="ed-btn ed-dpad__right"
                  aria-label="Move east"
                  onClick={() => movePlayer(1, 0)}
                >
                  E
                </button>
              </div>
            </div>
          )}
        </div>
      }
      onReset={handleReset}
      caption="From the default board, Minimax prefers a full vertical barrier that defeats both players (Regret = 0), while PAIRED places a single wall at (1,4) that traps the greedy protagonist yet leaves a 10-move BFS detour (Regret = 1)."
      modelNotes={
        <>
          <p>
            The BFS antagonist and greedy Manhattan-reducing protagonist are fixed
            deterministic stand-ins for learned policies (80-move budget, N/E/S/W
            tie-break). Return is 1 on reaching Goal and 0 otherwise.
          </p>
          <p>
            “Adversary Propose” evaluates the current layout, every legal
            single-wall toggle, and every complete interior row or column barrier
            that omits Start and Goal, deduplicated by wall bitmap. Minimax
            maximizes <code>−R_pro</code> with disconnection as a deliberate
            tie-break to show that failure alone does not incentivize
            feasibility; PAIRED maximizes <code>max(0, R_ant − R_pro)</code>.
          </p>
        </>
      }
      tableAlternative={
        <div className="ed-table-wrap">
          <table className="ed-table">
            <thead>
              <tr>
                <th>Rollout</th>
                <th>Return</th>
                <th>Path</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Antagonist (BFS)</td>
                <td>{evaluation.rAnt}</td>
                <td>{formatPathMoves(evaluation.antagonistPath)}</td>
              </tr>
              <tr>
                <td>Protagonist (Greedy)</td>
                <td>{evaluation.rPro}</td>
                <td>{formatPathMoves(evaluation.protagonistPath)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      }
    />
  );
}
