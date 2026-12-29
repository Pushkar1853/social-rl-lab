import type { CSSProperties } from 'react';
import { formatBb } from '../game/selectors';
import type { SizingPreset } from '../game/types';

interface BetSizerProps {
  readonly verb: 'Bet' | 'Raise to';
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly presets: readonly SizingPreset[];
  readonly disabled: boolean;
  readonly onChange: (nextValue: number) => void;
}

const presetLabels: Record<SizingPreset['key'], string> = {
  third: '1/3',
  half: '1/2',
  pot: 'Pot',
  allin: 'All-In',
};

export function BetSizer({
  verb,
  value,
  min,
  max,
  presets,
  disabled,
  onChange,
}: BetSizerProps) {
  const clamped = Math.max(min, Math.min(max, value));
  const progress = max > min ? ((clamped - min) / (max - min)) * 100 : 100;

  const handleNumberInput = (raw: string) => {
    const parsed = parseInt(raw.replace(/[^0-9]/g, ''), 10);
    if (Number.isNaN(parsed)) {
      onChange(min);
      return;
    }
    onChange(Math.max(min, Math.min(max, parsed)));
  };

  return (
    <div className="rp-sizer">
      <div className="rp-sizer__row">
        <label className="rp-sizer__label" htmlFor="rp-wager-input">
          {verb}
        </label>
        <input
          id="rp-wager-input"
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={1}
          value={clamped}
          disabled={disabled}
          onChange={(e) => handleNumberInput(e.target.value)}
          className="rp-sizer__number"
          aria-label={`${verb} amount in chips`}
        />
        <span className="rp-sizer__bb">{formatBb(clamped).toUpperCase()}</span>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={clamped}
        disabled={disabled || min >= max}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        className="rp-sizer__slider"
        aria-label={`${verb} sizing slider`}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clamped}
        aria-valuetext={`${clamped} chips, ${formatBb(clamped)}`}
        style={{ '--rp-progress': `${progress}%` } as CSSProperties}
      />

      {presets.length > 0 && (
        <div
          className="rp-sizer__presets"
          role="group"
          aria-label="Sizing presets"
        >
          {presets.map((preset) => (
            <button
              key={preset.key}
              type="button"
              disabled={disabled}
              aria-pressed={clamped === preset.raiseTo}
              aria-label={`${preset.label}, ${preset.raiseTo} chips`}
              className={`rp-preset-btn${
                clamped === preset.raiseTo ? ' is-selected' : ''
              }`}
              onClick={() => onChange(preset.raiseTo)}
            >
              {presetLabels[preset.key]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
