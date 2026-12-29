import type { ReactNode } from 'react';

const icons = {
  desktop: (
    <>
      <path d="M17 10H3M9 4L3 10L9 16" />
      <path d="M15 5H17V15H15" />
    </>
  ),

  fold: (
    <>
      <rect
        x="3.2"
        y="3.5"
        width="8.5"
        height="12"
        rx="1.2"
        transform="rotate(-13 7.45 9.5)"
      />
      <path d="M10 4L15.8 5.2Q17 5.5 16.7 6.8L14.9 15.7Q14.6 17 13.3 16.7L9 15.8" />
      <path d="M6.6 7.3L12.8 13.5M12.8 7.3L6.6 13.5" />
    </>
  ),

  check: (
    <>
      <path d="M3 10.3L7.5 14.5L16.7 5.4" />
      <path d="M3 17H17" />
      <path d="M5 4V6M9 2.5V5" />
    </>
  ),

  call: (
    <>
      <ellipse cx="10" cy="6.2" rx="6.7" ry="3.1" />
      <path d="M3.3 6.2V10Q3.3 13.1 10 13.1T16.7 10V6.2" />
      <path d="M3.3 10V13.5Q3.3 16.6 10 16.6T16.7 13.5V10" />
      <path d="M7 9V12M13 9V12M7 13V16M13 13V16" />
    </>
  ),

  raise: (
    <>
      <ellipse cx="7.5" cy="10.5" rx="5.2" ry="2.4" />
      <path d="M2.3 10.5V14.6Q2.3 17 7.5 17T12.7 14.6V10.5" />
      <path d="M5.5 13V16.5M9.5 13V16.5" />
      <path d="M14.5 11V2.8M11.3 6L14.5 2.8L17.7 6" />
    </>
  ),

  peek: (
    <>
      <path d="M2 10Q5.3 5.3 10 5.3T18 10Q14.7 14.7 10 14.7T2 10Z" />
      <circle cx="10" cy="10" r="2.3" />
      <path d="M4 5V3H8M12 17H16V15" />
    </>
  ),

  lower: (
    <>
      <path d="M3 7Q6 10 10 10T17 7" />
      <path d="M5 9L3.5 11M10 10V13M15 9L16.5 11" />
      <path d="M6 15H14" />
    </>
  ),

  deal: (
    <>
      <rect x="6.5" y="3" width="7" height="12" rx="1.1" />
      <path d="M6.5 5L3.4 6Q2.3 6.3 2.7 7.5L5.2 16Q5.6 17.2 6.8 16.8L10 15.7" />
      <path d="M13.5 5L16.6 6Q17.7 6.3 17.3 7.5L14.8 16Q14.4 17.2 13.2 16.8L10 15.7" />
      <path d="M10 6.2L11.7 8.5L10 10.8L8.3 8.5Z" />
    </>
  ),

  research: (
    <>
      <path d="M10 5Q6.8 2.5 2.5 3.5V15Q6.5 14 10 16.5Q13.5 14 17.5 15V3.5Q13.2 2.5 10 5Z" />
      <path d="M10 5V16.5M5 7H7.4M5 10H7.4M12.6 7H15M12.6 10H15" />
    </>
  ),

  strategy: (
    <>
      <rect x="2.5" y="2.5" width="15" height="15" rx="1.6" />
      <path d="M7.5 2.5V17.5M12.5 2.5V17.5M2.5 7.5H17.5M2.5 12.5H17.5" />
      <rect
        x="8.3"
        y="8.3"
        width="3.4"
        height="3.4"
        rx=".4"
        fill="currentColor"
        stroke="none"
      />
      <rect
        x="13.3"
        y="3.3"
        width="3.4"
        height="3.4"
        rx=".4"
        fill="currentColor"
        stroke="none"
        opacity=".55"
      />
    </>
  ),

  history: (
    <>
      <path d="M5 3H15Q16 3 16 4V17L13 15.5L10 17L7 15.5L4 17V4Q4 3 5 3Z" />
      <path d="M7 6.5H13M7 9.5H13M7 12.5H11" />
    </>
  ),

  close: (
    <>
      <path d="M4.5 4.5L15.5 15.5M15.5 4.5L4.5 15.5" />
    </>
  ),

  rebuy: (
    <>
      <ellipse cx="8" cy="7" rx="5.5" ry="2.6" />
      <path d="M2.5 7V12Q2.5 14.6 8 14.6H9.5" />
      <path d="M13.5 7V9M12 14H18M15 11V17" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type PokerIconName = keyof typeof icons;

interface PokerIconProps {
  readonly name: PokerIconName;
  readonly size?: number;
  readonly className?: string;
}

export function PokerIcon({
  name,
  size = 20,
  className,
}: PokerIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {icons[name]}
    </svg>
  );
}
