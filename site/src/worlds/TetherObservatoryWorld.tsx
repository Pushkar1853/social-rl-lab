import sprint1RunData from '../data/sprints/sprint1-run.json';
import type { Sprint1RunRecord } from '../data/sprints/types';
import { EditorialSprintShell } from './shared/EditorialSprintShell';
import { EDITORIAL_SPRINT_META } from './shared/sprintSlotValidation';
import { KLFrontier } from './instruments/sprint1/KLFrontier';
import { JudgeCalibration } from './instruments/sprint1/JudgeCalibration';

interface TetherObservatoryWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

export function TetherObservatoryWorld({
  reducedMotion,
  onExitToDesktop,
}: TetherObservatoryWorldProps) {
  const meta = EDITORIAL_SPRINT_META['kl-judges'];

  return (
    <EditorialSprintShell<Sprint1RunRecord>
      id="kl-judges"
      rawSlot={sprint1RunData}
      reducedMotion={reducedMotion}
      onExitToDesktop={onExitToDesktop}
      chapter2={({ provenance }) => (
        <KLFrontier provenance={provenance} firstAction={meta.firstAction} />
      )}
      chapter3={({ provenance }) => (
        <JudgeCalibration provenance={provenance} />
      )}
    />
  );
}
