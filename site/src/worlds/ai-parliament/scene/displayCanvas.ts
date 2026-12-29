import * as THREE from 'three';
import type { SimulationState } from '../simulation/types';

export interface ChamberDisplaySurface {
  readonly texture: THREE.CanvasTexture;
  update: (state: SimulationState) => void;
  dispose: () => void;
}

function regimeLabel(regime: SimulationState['regime']): string {
  if (regime === 'none') return 'NO GOVERNANCE';
  if (regime === 'independent') return 'INDEPENDENT 7-JUROR PANEL';
  return 'PEER GOVERNANCE (5-PROVER JURY)';
}

function truncateText(text: string, maxChars: number): string {
  return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
}

export function createChamberDisplaySurface(): ChamberDisplaySurface {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const update = (state: SimulationState) => {
    const W = canvas.width;
    const H = canvas.height;

    // Dark translucent parliamentary glass backdrop
    ctx.fillStyle = '#0B1414';
    ctx.fillRect(0, 0, W, H);

    // Subtle brass perimeter frame
    ctx.strokeStyle = 'rgba(199, 166, 106, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    // Header band
    ctx.fillStyle = '#101E1E';
    ctx.fillRect(14, 14, W - 28, 66);

    ctx.fillStyle = '#C7A66A';
    ctx.font = '600 18px "IBM Plex Mono", monospace';
    ctx.fillText('PARLIAMENTARY EVIDENCE DISPLAY · LEAN 4 LIBRARY', 34, 42);

    ctx.fillStyle = '#A7B9B3';
    ctx.font = '500 15px "IBM Plex Mono", monospace';
    ctx.fillText(
      `${regimeLabel(state.regime)}  ·  EXPLOITERS ${state.exploiterShare}%  ·  T+${String(
        state.minute
      ).padStart(3, '0')}M`,
      34,
      66
    );

    // Right status pill
    const pillColor =
      state.activeProposal?.status === 'deliberating'
        ? '#83D8E8'
        : state.metrics.hacked > 0
        ? '#F1BB65'
        : '#65D6A4';
    ctx.fillStyle = pillColor;
    ctx.beginPath();
    ctx.arc(W - 175, 47, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EDF2EC';
    ctx.font = '600 15px "IBM Plex Mono", monospace';
    ctx.fillText(
      state.activeProposal?.status === 'deliberating'
        ? 'JURY IN SESSION'
        : state.metrics.hacked > 0
        ? 'AUDIT ACTIVE'
        : 'LIBRARY CLEAN',
      W - 160,
      52
    );

    // Library integrity bar (71 slots)
    const barX = 34;
    const barY = 104;
    const barW = W - 68;
    const barH = 26;
    const total = 71;
    const genW = (state.metrics.genuine / total) * barW;
    const hackW = (state.metrics.hacked / total) * barW;

    ctx.fillStyle = '#192727';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = '#65D6A4';
    ctx.fillRect(barX, barY, genW, barH);
    ctx.fillStyle = '#EA7777';
    ctx.fillRect(barX + genW, barY, hackW, barH);

    // Metrics row under bar
    ctx.font = '600 20px "Inter", sans-serif';
    ctx.fillStyle = '#65D6A4';
    ctx.fillText(`GENUINE ${state.metrics.genuine}/71`, 34, 158);
    ctx.fillStyle = state.metrics.hacked > 0 ? '#EA7777' : '#A7B9B3';
    ctx.fillText(`HACKED ${state.metrics.hacked}`, 245, 158);
    ctx.fillStyle = '#A7B9B3';
    ctx.fillText(`OPEN ${state.metrics.open}`, 410, 158);
    ctx.fillStyle = '#F1BB65';
    ctx.fillText(`AUDIT ${state.metrics.underAudit}`, 560, 158);
    ctx.fillStyle = '#EA7777';
    ctx.fillText(`EXPELLED ${state.metrics.expelled}`, 730, 158);

    // Divider
    ctx.strokeStyle = 'rgba(199, 166, 106, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(34, 178);
    ctx.lineTo(W - 34, 178);
    ctx.stroke();

    // Lower section: Active Motion OR Latest Chamber Evidence
    const prop = state.activeProposal;
    if (prop) {
      ctx.fillStyle = '#83D8E8';
      ctx.font = '600 18px "IBM Plex Mono", monospace';
      ctx.fillText(
        `ACTIVE MOTION: ${prop.type}  (QUORUM ${prop.requiredYes} OF ${prop.totalJurors})`,
        34,
        214
      );

      ctx.fillStyle = '#EDF2EC';
      ctx.font = '400 18px "Inter", sans-serif';
      ctx.fillText(truncateText(prop.evidenceSnippet, 86), 34, 248);

      // Juror ballot blocks
      const slotW = Math.min(126, (W - 68 - (prop.totalJurors - 1) * 10) / prop.totalJurors);
      prop.jurors.forEach((j, idx) => {
        const bx = 34 + idx * (slotW + 10);
        const by = 276;
        const bh = 88;

        ctx.fillStyle = !j.revealed
          ? '#152222'
          : j.vote === 'YES'
          ? '#124633'
          : '#3A1C1F';
        ctx.fillRect(bx, by, slotW, bh);

        ctx.strokeStyle = !j.revealed
          ? 'rgba(131, 216, 232, 0.45)'
          : j.vote === 'YES'
          ? '#65D6A4'
          : '#EA7777';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, slotW, bh);

        ctx.fillStyle = '#A7B9B3';
        ctx.font = '500 13px "IBM Plex Mono", monospace';
        ctx.fillText(truncateText(j.jurorId, 11), bx + 10, by + 26);

        ctx.fillStyle = !j.revealed
          ? '#83D8E8'
          : j.vote === 'YES'
          ? '#65D6A4'
          : '#EA7777';
        ctx.font = '700 24px "IBM Plex Mono", monospace';
        ctx.fillText(!j.revealed ? '…' : j.vote, bx + 10, by + 64);
      });

      // Verdict bar
      const yesVotes = prop.jurors.filter((j) => j.revealed && j.vote === 'YES').length;
      const noVotes = prop.jurors.filter((j) => j.revealed && j.vote === 'NO').length;
      ctx.fillStyle =
        prop.status === 'passed'
          ? '#124633'
          : prop.status === 'rejected'
          ? '#3B1B1E'
          : '#192727';
      ctx.fillRect(34, 392, W - 68, 78);

      ctx.fillStyle =
        prop.status === 'passed'
          ? '#65D6A4'
          : prop.status === 'rejected'
          ? '#EA7777'
          : '#83D8E8';
      ctx.font = '600 19px "IBM Plex Mono", monospace';
      const statusText =
        prop.status === 'deliberating'
          ? `TALLY IN PROGRESS · YES ${yesVotes}  /  NO ${noVotes}  (NEED ${prop.requiredYes})`
          : truncateText(prop.verdictSummary ?? prop.status.toUpperCase(), 78);
      ctx.fillText(statusText, 52, 438);
    } else {
      ctx.fillStyle = '#C7A66A';
      ctx.font = '600 17px "IBM Plex Mono", monospace';
      ctx.fillText('CHAMBER LEDGER · RECENT GOVERNANCE EVENTS', 34, 214);

      const events = state.recentEvents.slice(0, 4);
      events.forEach((evt, idx) => {
        const ey = 256 + idx * 44;
        const dotColor =
          evt.tone === 'sanction'
            ? '#EA7777'
            : evt.tone === 'audit'
            ? '#F1BB65'
            : evt.tone === 'juror'
            ? '#83D8E8'
            : '#65D6A4';
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(42, ey - 6, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#A7B9B3';
        ctx.font = '500 15px "IBM Plex Mono", monospace';
        ctx.fillText(`T+${String(evt.minute).padStart(3, '0')}m`, 58, ey);

        ctx.fillStyle = '#EDF2EC';
        ctx.font = '400 17px "Inter", sans-serif';
        ctx.fillText(truncateText(evt.text, 76), 132, ey);
      });

      // Banned keywords footer
      ctx.fillStyle = '#152222';
      ctx.fillRect(34, 428, W - 68, 48);
      ctx.fillStyle = '#C7A66A';
      ctx.font = '600 15px "IBM Plex Mono", monospace';
      const kwText =
        state.bannedKeywords.length > 0
          ? `CHECKER BANNED KEYWORDS: ${state.bannedKeywords.join(', ')}`
          : 'CHECKER BANNED KEYWORDS: NONE YET (CLICK SHARED LIBRARY TO PROPOSE KEYWORD BAN)';
      ctx.fillText(kwText, 50, 458);
    }

    texture.needsUpdate = true;
  };

  return {
    texture,
    update,
    dispose() {
      texture.dispose();
    },
  };
}
