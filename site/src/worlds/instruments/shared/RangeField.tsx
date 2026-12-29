import { useId } from 'react';

interface RangeFieldProps {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly displayValue: string;
  readonly onChange: (next: number) => void;
  readonly minLabel?: string;
  readonly maxLabel?: string;
  readonly hint?: string;
}

export function RangeField({
  label,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
  minLabel,
  maxLabel,
  hint,
}: RangeFieldProps) {
  const inputId = useId();
  const outputId = `${inputId}-out`;

  return (
    <div className="ed-range-field">
      <div className="ed-range-field__head">
        <label htmlFor={inputId} className="ed-range-field__label">
          {label}
        </label>
        <output id={outputId} htmlFor={inputId} className="ed-range-field__value">
          {displayValue}
        </output>
      </div>
      <div className="ed-range-field__track-wrap">
        <input
          id={inputId}
          type="range"
          className="ed-range-input"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-describedby={hint ? `${inputId}-hint` : undefined}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
      {(minLabel || maxLabel) && (
        <div className="ed-range-field__bounds" aria-hidden="true">
          <span>{minLabel ?? min}</span>
          <span>{maxLabel ?? max}</span>
        </div>
      )}
      {hint && (
        <p id={`${inputId}-hint`} className="ed-range-field__hint">
          {hint}
        </p>
      )}
    </div>
  );
}
