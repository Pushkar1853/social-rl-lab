import type { Readout, Size } from './flight/types';

interface FlightReadoutProps {
  readout: Readout;
  size: Size;
  promptCommsOff: boolean;
}

export function FlightReadout({
  readout,
  size,
  promptCommsOff,
}: FlightReadoutProps) {
  const focalStr = String(readout.focalId).padStart(3, '0');
  const neighborsStr = String(readout.neighbors).padStart(2, '0');
  const reachedStr =
    readout.reached === null
      ? '—'
      : `${readout.reached}/${size}`;
  const hopsStr =
    readout.maxHop === null
      ? '—'
      : String(readout.maxHop).padStart(2, '0');
  const alignmentStr = `${readout.alignment}%`;

  return (
    <div className="s3-readout-block">
      <div className="s3-readout-eyebrow">
        <span className="s3-readout-tag">Illustrative simulation</span>
        {promptCommsOff && (
          <span className="s3-readout-prompt">
            Turn Comms off and send again.
          </span>
        )}
      </div>

      <dl className="s3-readout" aria-label="Illustrative simulation">
        <div className="s3-readout__slot s3-readout__slot--focal">
          <dt>Focal</dt>
          <dd data-testid="s3-readout-focal">{focalStr}</dd>
        </div>
        <div className="s3-readout__slot">
          <dt>Neighbors</dt>
          <dd data-testid="s3-readout-neighbors">{neighborsStr}</dd>
        </div>
        <div className="s3-readout__slot s3-readout__slot--wide">
          <dt>Reached</dt>
          <dd data-testid="s3-readout-reached">{reachedStr}</dd>
        </div>
        <div className="s3-readout__slot">
          <dt>Hops</dt>
          <dd data-testid="s3-readout-hops">{hopsStr}</dd>
        </div>
        <div className="s3-readout__slot">
          <dt>Alignment</dt>
          <dd data-testid="s3-readout-alignment">{alignmentStr}</dd>
        </div>
      </dl>
    </div>
  );
}
