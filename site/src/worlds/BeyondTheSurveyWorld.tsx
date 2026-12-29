import { useMemo, useState } from 'react';
import '../styles/sprint2-braun.css';
import sprint2RunData from '../data/sprints/sprint2-run.json';
import type { Sprint2RunRecord } from '../data/sprints/types';
import {
  EDITORIAL_SPRINT_META,
  EDITORIAL_SPRINT_ORDER,
} from './shared/sprintSlotValidation';
import { useInstrumentWorld } from './shared/useInstrumentWorld';
import {
  buildSupportSnapshot,
  SUPPORT_B_DEFAULT,
} from './instruments/sprint2/supportModel';
import { PowerLedIcon, ReturnDesktopIcon } from './instruments/sprint2/BraunIcons';
import { SupportExplorer } from './instruments/sprint2/SupportExplorer';
import { SpecSheet } from './instruments/sprint2/SpecSheet';

interface BeyondTheSurveyWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

export function BeyondTheSurveyWorld({
  reducedMotion,
  onExitToDesktop,
}: BeyondTheSurveyWorldProps) {
  const { meta, registryEntry, validated, provenance, h1Ref, reduced } =
    useInstrumentWorld<Sprint2RunRecord>(
      'offline-rl-dpo',
      sprint2RunData,
      reducedMotion,
      onExitToDesktop
    );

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
    <main
      className="br-world"
      data-sprint="2"
      data-reduced-motion={reduced ? 'true' : 'false'}
    >
      <a className="br-skip" href="#br-instrument">
        Skip to support analyzer instrument
      </a>

      <div className="br-chassis">
        {/* 64px Nameplate */}
        <header className="br-nameplate">
          <div className="br-nameplate__id">
            <PowerLedIcon on className="br-led" />
            <span className="br-model-code">SRL-02 · SUPPORT ANALYZER</span>
          </div>

          <div className="br-grille" aria-hidden="true" />

          <div className="br-nameplate__actions">
            <nav className="br-nav" aria-label="Sprints">
              {EDITORIAL_SPRINT_ORDER.map((sprintId) => {
                const item = EDITORIAL_SPRINT_META[sprintId];
                const isCurrent = sprintId === 'offline-rl-dpo';
                return (
                  <a
                    key={sprintId}
                    href={`?world=${sprintId}#world/${sprintId}`}
                    className={`br-nav__link${
                      isCurrent ? ' br-nav__link--current' : ''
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
              className="br-exit"
              onClick={onExitToDesktop}
            >
              <ReturnDesktopIcon className="br-icon" />
              <span>Desktop</span>
            </button>
          </div>
        </header>

        {/* 112px Ruled Identification Row */}
        <section className="br-ident" aria-labelledby="br-title">
          <div className="br-ident__title-track">
            <h1 id="br-title" ref={h1Ref} tabIndex={-1} className="br-h1">
              Beyond Support
            </h1>
          </div>
          <div className="br-ident__sub-track">
            <p className="br-subtitle">
              <strong>Offline RL vs DPO</strong> — {meta.thesis}
            </p>
            <p className="br-first-action">
              <span className="br-mono-label">FIRST ACTION</span>{' '}
              <span>{meta.firstAction}</span>
            </p>
          </div>
        </section>

        {/* Contiguous 3-column hardware instrument */}
        <SupportExplorer
          provenance={provenance}
          snapshot={snapshot}
          selectedPair={selectedPair}
          onChangeB={setB}
          onToggleShift={() => setShiftOod((prev) => !prev)}
          onSelectPair={setSelectedPairId}
          onReset={handleReset}
        />

        {/* Full-width engineering specification sheet */}
        <SpecSheet
          validated={validated}
          evaluationProtocol={registryEntry.evaluationProtocol}
        />
      </div>
    </main>
  );
}
