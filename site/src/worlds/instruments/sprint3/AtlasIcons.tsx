import type { ReactNode } from 'react';

interface AtlasIconProps {
  readonly size?: number;
  readonly className?: string;
}

function AtlasSvg({
  size = 24,
  className,
  children,
}: {
  readonly size?: number;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="square"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  );
}

export function CompassRoseIcon({ size = 24, className }: AtlasIconProps) {
  return (
    <AtlasSvg size={size} className={className}>
      <g>
        <circle cx="10" cy="10" r="6.5" />
        <path d="M10 1L12 8L19 10L12 12L10 19L8 12L1 10L8 8Z" />
        <path d="M10 1V10L8 8Z" fill="currentColor" />
      </g>
    </AtlasSvg>
  );
}

export function CausalForkIcon({ size = 24, className }: AtlasIconProps) {
  return (
    <AtlasSvg size={size} className={className}>
      <g>
        <circle cx="4" cy="10" r="2" />
        <circle cx="16" cy="4" r="2" />
        <circle cx="16" cy="16" r="2" />
        <path d="M6 10H9L13 4H14M9 10L13 16H14" />
      </g>
    </AtlasSvg>
  );
}

export function PlayIcon({ size = 24, className }: AtlasIconProps) {
  return (
    <AtlasSvg size={size} className={className}>
      <path d="M6 3L16 10L6 17Z" fill="currentColor" />
    </AtlasSvg>
  );
}

export function PauseIcon({ size = 24, className }: AtlasIconProps) {
  return (
    <AtlasSvg size={size} className={className}>
      <path d="M5 4H8V16H5ZM12 4H15V16H12Z" fill="currentColor" />
    </AtlasSvg>
  );
}

export function StepIcon({ size = 24, className }: AtlasIconProps) {
  return (
    <AtlasSvg size={size} className={className}>
      <path d="M4 4L13 10L4 16ZM16 4V16" />
    </AtlasSvg>
  );
}

export function HarvestBerryIcon({ size = 24, className }: AtlasIconProps) {
  return (
    <AtlasSvg size={size} className={className}>
      <g>
        <circle cx="7" cy="13" r="3.5" />
        <circle cx="14" cy="12" r="3" />
        <path d="M7 9.5Q8 5 13 3M10 7Q4 8 3 3Q9 2 10 7ZM10 7L14 9" />
      </g>
    </AtlasSvg>
  );
}

export function CleanupRiverIcon({ size = 24, className }: AtlasIconProps) {
  return (
    <AtlasSvg size={size} className={className}>
      <path d="M2 7Q6 3 10 7T18 7M2 12Q6 8 10 12T18 12M2 16Q6 12 10 16T18 16" />
    </AtlasSvg>
  );
}

export function ReturnIndexIcon({ size = 24, className }: AtlasIconProps) {
  return (
    <AtlasSvg size={size} className={className}>
      <path d="M8 3H17V17H8M11 7H15M11 13H15M6 6L2 10L6 14M2 10H12" />
    </AtlasSvg>
  );
}
