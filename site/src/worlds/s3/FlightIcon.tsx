export type FlightIconName =
  | 'hub'
  | 'comms'
  | 'signal'
  | 'follow'
  | 'research'
  | 'pause'
  | 'resume';

const ICON_PATHS: Record<FlightIconName, string> = {
  hub: 'M21 12H3 M10 5L3 12L10 19',
  comms:
    'M12 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2 M8 8Q4 12 8 16 M16 8Q20 12 16 16 M5 5Q-1 12 5 19 M19 5Q25 12 19 19',
  signal:
    'M12 13V4 M9 7L12 4L15 7 M8 11C2 14 8 17 12 17S22 14 16 11 M5 9C-2 13 2 21 12 21S26 13 19 9',
  follow:
    'M3 8V3H8 M16 3H21V8 M21 16V21H16 M8 21H3V16 M5 10Q10 10 12 15Q14 10 19 9Q14 12 12 17Q10 13 5 10Z',
  research: 'M12 3V20 M5 13L12 20L19 13',
  pause: 'M9 5V19 M15 5V19',
  resume: 'M7 4L19 12L7 20Z',
};

interface FlightIconProps {
  name: FlightIconName;
  className?: string;
}

export function FlightIcon({ name, className }: FlightIconProps) {
  return (
    <svg
      className={className ? `s3-icon ${className}` : 's3-icon'}
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
