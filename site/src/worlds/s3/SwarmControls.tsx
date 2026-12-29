import { useState } from 'react';
import { FlightIcon } from './FlightIcon';
import type { Size } from './flight/types';

const FLOCK_SIZES: readonly Size[] = [4, 8, 16, 128];

interface SwarmControlsProps {
  size: Size;
  comms: boolean;
  follow: boolean;
  disabled: boolean;
  onToggleComms: () => void;
  onEmitSignal: () => void;
  onToggleFollow: () => void;
  onSizeChange: (size: Size) => void;
  onExploreResearch: () => void;
}

export function SwarmControls({
  size,
  comms,
  follow,
  disabled,
  onToggleComms,
  onEmitSignal,
  onToggleFollow,
  onSizeChange,
  onExploreResearch,
}: SwarmControlsProps) {
  const [signalFlash, setSignalFlash] = useState(false);

  const handleEmit = () => {
    if (disabled) return;
    setSignalFlash(true);
    window.setTimeout(() => setSignalFlash(false), 160);
    onEmitSignal();
  };

  return (
    <div className="s3-rail" role="group" aria-label="Flock controls">
      <div className="s3-rail__row s3-rail__row--primary">
        <button
          type="button"
          className={`s3-rail-btn s3-rail-btn--comms${comms ? ' is-on' : ''}`}
          aria-label="Comms"
          aria-pressed={comms}
          disabled={disabled}
          onClick={onToggleComms}
        >
          <span className="s3-comms-dot" aria-hidden="true" />
          <FlightIcon name="comms" className="s3-rail-btn__icon" />
          <span className="s3-rail-btn__label">
            Comms {comms ? 'On' : 'Off'}
          </span>
        </button>

        <button
          type="button"
          className={`s3-rail-btn s3-rail-btn--signal${signalFlash ? ' is-flashing' : ''}`}
          aria-label="Send signal"
          disabled={disabled}
          onClick={handleEmit}
        >
          <FlightIcon name="signal" className="s3-rail-btn__icon" />
          <span className="s3-rail-btn__label s3-label-full">Send signal</span>
          <span className="s3-rail-btn__label s3-label-short" aria-hidden="true">
            Signal
          </span>
          <kbd className="s3-keycap" aria-hidden="true">
            Space
          </kbd>
        </button>

        <button
          type="button"
          className={`s3-rail-btn s3-rail-btn--follow${follow ? ' is-on' : ''}`}
          aria-label="Follow focal bird"
          aria-pressed={follow}
          disabled={disabled}
          onClick={onToggleFollow}
        >
          <FlightIcon name="follow" className="s3-rail-btn__icon" />
          <span className="s3-rail-btn__label">
            Follow {follow ? 'On' : 'Off'}
          </span>
        </button>
      </div>

      <div className="s3-rail__row s3-rail__row--secondary">
        <fieldset className="s3-size-group" disabled={disabled}>
          <legend className="s3-size-group__legend">
            Flock size
            <span className="s3-sr-only">
              {' '}
              (4, 8, 16, or 128 illustrative)
            </span>
          </legend>
          <div className="s3-size-segments">
            {FLOCK_SIZES.map((opt) => {
              const checked = size === opt;
              return (
                <label
                  key={opt}
                  className={`s3-size-seg${checked ? ' is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="s3-flock-size"
                    value={opt}
                    checked={checked}
                    aria-label={
                      opt === 128 ? '128 birds, illustrative' : `${opt} birds`
                    }
                    onChange={() => onSizeChange(opt)}
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <button
          type="button"
          className="s3-rail-btn s3-rail-btn--research"
          aria-label="Explore research"
          onClick={onExploreResearch}
        >
          <FlightIcon name="research" className="s3-rail-btn__icon" />
          <span className="s3-rail-btn__label s3-label-full">
            Explore research
          </span>
          <span className="s3-rail-btn__label s3-label-short" aria-hidden="true">
            Research
          </span>
        </button>
      </div>
    </div>
  );
}
