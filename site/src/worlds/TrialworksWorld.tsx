import '../styles/sprint4-flight-test.css';
import sprint4RunData from '../data/sprints/sprint4-run.json';
import type { Sprint4RunRecord } from '../data/sprints/types';
import {
  EDITORIAL_SPRINT_META,
  EDITORIAL_SPRINT_ORDER,
} from './shared/sprintSlotValidation';
import { useInstrumentWorld } from './shared/useInstrumentWorld';
import { ChamferedExitIcon } from './instruments/sprint4/FlightIcons';
import { RegretMaze } from './instruments/sprint4/RegretMaze';
import { AuditTrace } from './instruments/sprint4/AuditTrace';
import { TelemetryLedger } from './instruments/sprint4/TelemetryLedger';

interface TrialworksWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

export function TrialworksWorld({
  reducedMotion,
  onExitToDesktop,
}: TrialworksWorldProps) {
  const { meta, registryEntry, validated, provenance, h1Ref, reduced } =
    useInstrumentWorld<Sprint4RunRecord>(
      'paired-arena',
      sprint4RunData,
      reducedMotion,
      onExitToDesktop
    );

  return (
    <main
      className="ft-world"
      data-sprint="4"
      data-reduced-motion={reduced ? 'true' : 'false'}
    >
      <a className="ft-skip" href="#ft-instrument">
        Skip to flight-test labyrinth console
      </a>

      {/* Sticky 64px opaque top strip */}
      <header className="ft-strip">
        <div className="ft-strip__left">
          <span className="ft-bay-id">TEST BAY 04 // PAIRED ARENA</span>
          <span className="ft-beacon">STATUS: SANDBOX</span>
        </div>

        <div className="ft-strip__hints" aria-hidden="true">
          <span>[SPACE] Step</span>
          <span>[R] Reset</span>
          <span>[ESC] Exit</span>
        </div>

        <div className="ft-strip__right">
          <nav className="ft-nav" aria-label="Sprints">
            {EDITORIAL_SPRINT_ORDER.map((sprintId) => {
              const item = EDITORIAL_SPRINT_META[sprintId];
              const isCurrent = sprintId === 'paired-arena';
              return (
                <a
                  key={sprintId}
                  href={`?world=${sprintId}#world/${sprintId}`}
                  className={`ft-nav__link${
                    isCurrent ? ' ft-nav__link--current' : ''
                  }`}
                  aria-current={isCurrent ? 'page' : undefined}
                  aria-label={`Sprint ${item.padded}: ${item.navTopic}`}
                >
                  {item.padded}
                </a>
              );
            })}
          </nav>

          <button
            type="button"
            className="ft-key ft-exit"
            onClick={onExitToDesktop}
          >
            <span>
              <ChamferedExitIcon className="ft-icon" />
              Exit console
            </span>
          </button>
        </div>
      </header>

      {/* 96px Title Band (deck starts at y = 160) */}
      <section className="ft-title-band" aria-labelledby="ft-title">
        <h1 id="ft-title" ref={h1Ref} tabIndex={-1} className="ft-h1">
          Solvable Traps
        </h1>
        <p className="ft-hypothesis">{meta.thesis}</p>
      </section>

      {/* Main Deck + Audit Terminal + Telemetry Ledger */}
      <div className="ft-content">
        <RegretMaze
          provenance={provenance}
          firstAction={meta.firstAction}
          reduced={reduced}
          h1Ref={h1Ref}
        />

        <AuditTrace provenance={provenance} />

        <TelemetryLedger
          validated={validated}
          evaluationProtocol={registryEntry.evaluationProtocol}
        />
      </div>
    </main>
  );
}
