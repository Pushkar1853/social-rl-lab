import type { ReactNode } from 'react';

interface FlightIconProps {
  readonly className?: string;
}

function FlightSvg({
  className,
  children,
}: {
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  );
}

export function ReticleIcon({ className }: FlightIconProps) {
  return (
    <FlightSvg className={className}>
      <g>
        <circle cx="10" cy="10" r="6" />
        <path d="M10 1V6M10 14V19M1 10H6M14 10H19M9 10H11" />
      </g>
    </FlightSvg>
  );
}

export function WallPenIcon({ className }: FlightIconProps) {
  return (
    <FlightSvg className={className}>
      <path d="M3 14L14 3L17 6L6 17H3ZM11 6L14 9M10 17H18" />
    </FlightSvg>
  );
}

export function AdversaryShieldIcon({ className }: FlightIconProps) {
  return (
    <FlightSvg className={className}>
      <path d="M10 2L17 5V10L14 15L10 18L6 15L3 10V5ZM6 10A4 4 0 0 1 14 10M10 11L14 7" />
    </FlightSvg>
  );
}

export function RegretDeltaIcon({ className }: FlightIconProps) {
  return (
    <FlightSvg className={className}>
      <path d="M10 3L18 17H2ZM8 13H12" />
    </FlightSvg>
  );
}

export function TerminalTraceIcon({ className }: FlightIconProps) {
  return (
    <FlightSvg className={className}>
      <path d="M3 5L8 10L3 15M10 15H17" />
    </FlightSvg>
  );
}

export function ChamferedExitIcon({ className }: FlightIconProps) {
  return (
    <FlightSvg className={className}>
      <path d="M6 3H4L2 5V15L4 17H16L18 15V5L16 3H14M10 2V10M6 8V12L8 14H12L14 12V8" />
    </FlightSvg>
  );
}
