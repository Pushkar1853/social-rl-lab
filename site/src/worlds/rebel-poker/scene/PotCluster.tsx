import { formatBb, formatChips, selectPot } from '../game/selectors';
import type { GameState } from '../game/types';
import { ChipPile, type PileSpec } from './ChipStack';

interface PotClusterProps {
  readonly state: GameState;
}

function buildPotPiles(pot: number): PileSpec[] {
  if (pot <= 0) return [];
  const total = Math.min(20, Math.max(1, Math.round(Math.sqrt(pot) * 0.22)));

  if (pot < 300) {
    return [{ left: '50%', top: '50%', count: total, denomination: 50 }];
  }

  const primary = Math.min(10, Math.ceil(total * 0.6));
  const secondary = Math.min(8, Math.max(1, total - primary));

  return [
    {
      left: '34%',
      top: '44%',
      count: primary,
      denomination: pot >= 1000 ? 500 : 100,
    },
    {
      left: '68%',
      top: '60%',
      count: secondary,
      denomination: pot >= 1000 ? 100 : 50,
    },
  ];
}

export function PotCluster({ state }: PotClusterProps) {
  const pot = state.result?.potAwarded ?? selectPot(state);
  const piles = buildPotPiles(pot);

  return (
    <>
      {piles.length > 0 && (
        <div className="rp-pot-chips" aria-hidden="true">
          {piles.map((pile, idx) => (
            <ChipPile key={idx} {...pile} seedOffset={19 + idx} />
          ))}
        </div>
      )}

      <div className="rp-pot-plaque" aria-live="polite">
        <span className="rp-pot-plaque__caption">
          {state.result ? 'AWARDED' : 'POT'}
        </span>
        <strong>{formatBb(pot).toUpperCase()}</strong>
        <span className="rp-pot-plaque__amount">
          {formatChips(pot)} CHIPS
        </span>
      </div>
    </>
  );
}
