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
        <div className="rp-sizer__input-wrap">
          <input
            id="rp-wager-input"
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            step={50}
            value={clamped}
            disabled={disabled}
            onChange={(e) => handleNumberInput(e.target.value)}
            className="rp-sizer__number"
            aria-label={`${verb} amount in chips`}
          />
          <span className="rp-sizer__unit">chips</span>
        </div>
        <span className="rp-sizer__bb">{formatBb(clamped)}</span>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={Math.min(50, Math.max(1, max - min))}
        value={clamped}
        disabled={disabled || min >= max}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        className="rp-sizer__slider"
        aria-label={`${verb} sizing slider`}
      />

      <div className="rp-sizer__presets" role="group" aria-label="Sizing presets">
        {presets.map((preset) => (
          <button
            key={preset.key}
            type="button"
            disabled={disabled}
            className={`rp-preset-btn${
              clamped === preset.raiseTo ? ' is-selected' : ''
            }`}
            onClick={() => onChange(preset.raiseTo)}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}
