import { useEffect, useRef, useState } from 'react';
import { selectActionEvents } from '../game/selectors';
import type { GameState } from '../game/types';

export interface ChipFlight {
  readonly id: string;
  readonly seat: 0 | 1;
  readonly delay: number;
  readonly denomination: 50 | 100 | 500;
}

function pickFlightDenomination(amount: number, index: number): 50 | 100 | 500 {
  if (amount >= 500 && index % 2 === 0) return 500;
  if (amount >= 100) return 100;
  return 50;
}

export function useChipFlights(
  state: GameState,
  reducedMotion: boolean
): readonly ChipFlight[] {
  const [flights, setFlights] = useState<ChipFlight[]>([]);

  const cursor = useRef({
    handId: state.handId,
    count: selectActionEvents(state).length,
  });

  const timers = useRef(new Set<number>());

  useEffect(() => {
    const actions = selectActionEvents(state);
    const previous = cursor.current;

    const reset =
      previous.handId !== state.handId || actions.length < previous.count;

    cursor.current = {
      handId: state.handId,
      count: actions.length,
    };

    if (reset || reducedMotion) {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current.clear();
      setFlights([]);
      return;
    }

    const batch: ChipFlight[] = [];

    actions.slice(previous.count).forEach((event, index) => {
      if (
        event.amount <= 0 ||
        !['bet', 'raise', 'call'].includes(event.action)
      ) {
        return;
      }

      const count = Math.min(4, Math.max(1, Math.ceil(event.amount / 500)));

      for (let i = 0; i < count; i++) {
        batch.push({
          id: `${state.handId}-${previous.count + index}-${i}`,
          seat: event.seat,
          delay: index * 115 + i * 42,
          denomination: pickFlightDenomination(event.amount, i),
        });
      }
    });

    if (!batch.length) return;

    setFlights((current) => [...current, ...batch]);

    const ids = new Set(batch.map((flight) => flight.id));

    const timer = window.setTimeout(() => {
      setFlights((current) => current.filter((flight) => !ids.has(flight.id)));
      timers.current.delete(timer);
    }, 650 + Math.max(...batch.map((flight) => flight.delay)));

    timers.current.add(timer);
  }, [state, reducedMotion]);

  useEffect(() => {
    const current = timers.current;
    return () => {
      current.forEach((id) => window.clearTimeout(id));
      current.clear();
    };
  }, []);

  return flights;
}
