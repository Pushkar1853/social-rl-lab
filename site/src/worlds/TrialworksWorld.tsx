import sprint4RunData from '../data/sprints/sprint4-run.json';
import type { Sprint4RunRecord } from '../data/sprints/types';
import { EditorialSprintShell } from './shared/EditorialSprintShell';
import { EDITORIAL_SPRINT_META } from './shared/sprintSlotValidation';
import { RegretMaze } from './instruments/sprint4/RegretMaze';
import { AuditTrace } from './instruments/sprint4/AuditTrace';

interface TrialworksWorldProps {
  reducedMotion: boolean;
  onExitToDesktop: () => void;
}

export function TrialworksWorld({
  reducedMotion,
  onExitToDesktop,
}: TrialworksWorldProps) {
  const meta = EDITORIAL_SPRINT_META['paired-arena'];

  return (
    <EditorialSprintShell<Sprint4RunRecord>
      id="paired-arena"
      rawSlot={sprint4RunData}
      reducedMotion={reducedMotion}
      onExitToDesktop={onExitToDesktop}
      chapter2={({ provenance, reduced }) => (
        <RegretMaze
          provenance={provenance}
          firstAction={meta.firstAction}
          reduced={reduced}
        />
      )}
      chapter3={({ provenance }) => <AuditTrace provenance={provenance} />}
    />
  );
}
