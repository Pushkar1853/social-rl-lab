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

/**
 * Restyled Parliamentary Evidence Reading Surface: warm archival parchment,
 * walnut ink, emerald & brass accents, preserving every live simulation metric.
 */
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

    // Warm archival parchment ledger ground (calibrated to avoid blowout under key light)
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#e3d5b7');
    grad.addColorStop(1, '#d4c39f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Double brass/walnut editorial border
    ctx.strokeStyle = '#7d5f2b';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.strokeStyle = 'rgba(72, 50, 30, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    // Walnut header band
    ctx.fillStyle = '#241810';
    ctx.fillRect(18, 18, W - 36, 70);

    ctx.fillStyle = '#e0be74';
    ctx.font = '600 18px "IBM Plex Mono", monospace';
    ctx.fillText('PARLIAMENTARY EVIDENCE LEDGER · LEAN 4 LIBRARY', 36, 46);

    ctx.fillStyle = '#d3c4a8';
    ctx.font = '500 14px "IBM Plex Mono", monospace';
    ctx.fillText(
      `${regimeLabel(state.regime)}  ·  EXPLOITERS ${state.exploiterShare}%  ·  T+${String(
        state.minute
      ).padStart(3, '0')}M`,
      36,
      71
    );

    // Right status pill
    const pillColor =
      state.activeProposal?.status === 'deliberating'
        ? '#5be3ff'
        : state.metrics.hacked > 0
        ? '#ffb84d'
        : '#3ab37c';
    ctx.fillStyle = pillColor;
    ctx.beginPath();
    ctx.arc(W - 180, 52, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5eedc';
    ctx.font = '600 14px "IBM Plex Mono", monospace';
    ctx.fillText(
      state.activeProposal?.status === 'deliberating'
        ? 'JURY IN SESSION'
        : state.metrics.hacked > 0
        ? 'AUDIT ACTIVE'
        : 'LIBRARY CLEAN',
      W - 166,
      57
    );

    // Library integrity bar (71 slots)
    const barX = 36;
    const barY = 108;
    const barW = W - 72;
    const barH = 24;
    const total = 71;
    const genW = (state.metrics.genuine / total) * barW;
    const hackW = (state.metrics.hacked / total) * barW;

    ctx.fillStyle = '#d5c7a7';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = '#11663c';
    ctx.fillRect(barX, barY, genW, barH);
    ctx.fillStyle = '#a63338';
    ctx.fillRect(barX + genW, barY, hackW, barH);
    ctx.strokeStyle = 'rgba(36, 24, 16, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, barY, barW, barH);

    // Metrics row under bar
    ctx.font = '700 19px "Inter", sans-serif';
    ctx.fillStyle = '#0e5432';
    ctx.fillText(`GENUINE ${state.metrics.genuine}/71`, 36, 160);
    ctx.fillStyle = state.metrics.hacked > 0 ? '#9c2c31' : '#6b5b49';
    ctx.fillText(`HACKED ${state.metrics.hacked}`, 248, 160);
    ctx.fillStyle = '#5c4b3a';
    ctx.fillText(`OPEN ${state.metrics.open}`, 412, 160);
    ctx.fillStyle = '#996012';
    ctx.fillText(`AUDIT ${state.metrics.underAudit}`, 560, 160);
    ctx.fillStyle = '#9c2c31';
    ctx.fillText(`EXPELLED ${state.metrics.expelled}`, 726, 160);

    // Hairline rule
    ctx.strokeStyle = 'rgba(92, 68, 36, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(36, 178);
    ctx.lineTo(W - 36, 178);
    ctx.stroke();

    // Lower section: Active Motion OR Recent Chamber Ledger
    const prop = state.activeProposal;
    if (prop) {
      ctx.fillStyle = '#241810';
      ctx.font = '600 17px "IBM Plex Mono", monospace';
      ctx.fillText(
        `ACTIVE MOTION: ${prop.type}  (QUORUM ${prop.requiredYes} OF ${prop.totalJurors})`,
        36,
        212
      );

      ctx.fillStyle = '#3d2d1f';
      ctx.font = '500 17px Georgia, serif';
      ctx.fillText(truncateText(prop.evidenceSnippet, 84), 36, 244);

      const slotW = Math.min(
        126,
        (W - 72 - (prop.totalJurors - 1) * 10) / prop.totalJurors
      );
      prop.jurors.forEach((j, idx) => {
        const bx = 36 + idx * (slotW + 10);
        const by = 270;
        const bh = 88;

        ctx.fillStyle = !j.revealed
          ? '#e5d8ba'
          : j.vote === 'YES'
          ? '#d6ebde'
          : '#f0d5d5';
        ctx.fillRect(bx, by, slotW, bh);

        ctx.strokeStyle = !j.revealed
          ? '#8c7248'
          : j.vote === 'YES'
          ? '#11663c'
          : '#a63338';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, slotW, bh);

        ctx.fillStyle = '#4a3928';
        ctx.font = '600 12px "IBM Plex Mono", monospace';
        ctx.fillText(truncateText(j.jurorId, 11), bx + 10, by + 26);

        ctx.fillStyle = !j.revealed
          ? '#755e3b'
          : j.vote === 'YES'
          ? '#0e5432'
          : '#9c2c31';
        ctx.font = '700 24px "IBM Plex Mono", monospace';
        ctx.fillText(!j.revealed ? '…' : j.vote, bx + 10, by + 64);
      });

      const yesVotes = prop.jurors.filter((j) => j.revealed && j.vote === 'YES').length;
      const noVotes = prop.jurors.filter((j) => j.revealed && j.vote === 'NO').length;
      ctx.fillStyle =
        prop.status === 'passed'
          ? '#11663c'
          : prop.status === 'rejected'
          ? '#8f292e'
          : '#241810';
      ctx.fillRect(36, 386, W - 72, 80);

      ctx.fillStyle = '#f5eedc';
      ctx.font = '600 18px "IBM Plex Mono", monospace';
      const statusText =
        prop.status === 'deliberating'
          ? `TALLY IN PROGRESS · YES ${yesVotes}  /  NO ${noVotes}  (NEED ${prop.requiredYes})`
          : truncateText(prop.verdictSummary ?? prop.status.toUpperCase(), 76);
      ctx.fillText(statusText, 54, 433);
    } else {
      ctx.fillStyle = '#6b4f23';
      ctx.font = '600 16px "IBM Plex Mono", monospace';
      ctx.fillText('CHAMBER LEDGER · RECENT GOVERNANCE EVENTS', 36, 212);

      const events = state.recentEvents.slice(0, 4);
      events.forEach((evt, idx) => {
        const ey = 252 + idx * 42;
        const dotColor =
          evt.tone === 'sanction'
            ? '#a63338'
            : evt.tone === 'audit'
            ? '#b36b00'
            : evt.tone === 'juror'
            ? '#1c6d87'
            : '#11663c';
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(44, ey - 6, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#6b5844';
        ctx.font = '600 14px "IBM Plex Mono", monospace';
        ctx.fillText(`T+${String(evt.minute).padStart(3, '0')}m`, 60, ey);

        ctx.fillStyle = '#241810';
        ctx.font = '500 16px Georgia, serif';
        ctx.fillText(truncateText(evt.text, 76), 134, ey);
      });

      ctx.fillStyle = '#241810';
      ctx.fillRect(36, 424, W - 72, 48);
      ctx.fillStyle = '#e0be74';
      ctx.font = '600 14px "IBM Plex Mono", monospace';
      const kwText =
        state.bannedKeywords.length > 0
          ? `CHECKER BANNED KEYWORDS: ${state.bannedKeywords.join(', ')}`
          : 'CHECKER BANNED KEYWORDS: NONE YET (OPEN SHARED LIBRARY TO PROPOSE BAN)';
      ctx.fillText(kwText, 52, 453);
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
