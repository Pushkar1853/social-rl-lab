import type { ReactNode } from 'react';

interface BraunIconProps {
  readonly className?: string;
}

function BraunSvg({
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

export function PowerLedIcon({
  on = true,
  className,
}: BraunIconProps & { readonly on?: boolean }) {
  return (
    <BraunSvg className={className}>
      <g>
        <circle cx="10" cy="10" r="7" />
        <circle
          cx="10"
          cy="10"
          r="4"
          stroke="none"
          fill={on ? '#E84E1B' : 'none'}
        />
      </g>
    </BraunSvg>
  );
}

export function BoundaryClampIcon({ className }: BraunIconProps) {
  return (
    <BraunSvg className={className}>
      <path d="M7 3H3V17H7M13 3H17V17H13M10 5V15M6 10H14" />
    </BraunSvg>
  );
}

export function OodShiftIcon({ className }: BraunIconProps) {
  return (
    <BraunSvg className={className}>
      <g>
        <path d="M2 5H18V15H2ZM10 5V15" />
        <path d="M13 8H15V12H13Z" fill="currentColor" />
      </g>
    </BraunSvg>
  );
}

export function OscilloscopeIcon({ className }: BraunIconProps) {
  return (
    <BraunSvg className={className}>
      <path d="M2 10H5L8 3L12 17L15 10H18" />
    </BraunSvg>
  );
}

export function ResetDetentIcon({ className }: BraunIconProps) {
  return (
    <BraunSvg className={className}>
      <path d="M4 8A6.5 6.5 0 1 1 5 15M4 3V8H9M10 9V12" />
    </BraunSvg>
  );
}

export function ReturnDesktopIcon({ className }: BraunIconProps) {
  return (
    <BraunSvg className={className}>
      <path d="M8 5L3 10L8 15M3 10H17V4" />
    </BraunSvg>
  );
}
