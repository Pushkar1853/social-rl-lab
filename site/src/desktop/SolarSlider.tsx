import { useState } from 'react';
import { formatSolarTime, type InkMode } from '../landscape/solar';

interface SolarSliderProps {
  timeOfDay: number;
  ink: InkMode;
  onChange: (nextHours: number) => void;
}

export function SolarSlider({ timeOfDay, ink, onChange }: SolarSliderProps) {
  const [interacting, setInteracting] = useState(false);

  return (
    <div className="solar-control" data-ink={ink}>
      <div
        className={`solar-control__readout${
          interacting ? ' solar-control__readout--visible' : ''
        }`}
        aria-live="polite"
      >
        <span>Solar time</span>
        <strong>{formatSolarTime(timeOfDay)}</strong>
      </div>

      <label className="solar-control__label">
        <span className="sr-only">Solar time of day</span>
        <input
          type="range"
          min={5.5}
          max={21.5}
          step={0.1}
          value={timeOfDay}
          className="solar-slider"
          aria-label="Solar time of day"
          aria-valuetext={formatSolarTime(timeOfDay)}
          onPointerDown={() => setInteracting(true)}
          onPointerUp={() => setInteracting(false)}
          onFocus={() => setInteracting(true)}
          onBlur={() => setInteracting(false)}
          onChange={(e) => onChange(parseFloat(e.target.value))}
        />
      </label>
    </div>
  );
}
