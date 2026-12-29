export const GAVEL_PATH =
  'M4 9L11 2L16 7L9 14ZM5.5 7.5L10.5 12.5M9.5 3.5L14.5 8.5M11.5 11.5L20 20Q22.5 20 22 18L13.5 9.5M3 21V19L5 17H11L13 19V21ZM2 21H14';

export function IconNoGovernance() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 21V10Q3 6 12 2Q21 6 21 10V21M1.5 21H6M18 21H22.5M12 7V17M9 18H15M6 10L12 9L18 10M6 10L4 14Q6 17 8 14ZM18 10L16 14Q18 17 20 14Z" />
    </svg>
  );
}

export function IconPeerGovernance() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M2 6Q12 16 22 6L20 3Q12 11 4 3ZM2 18Q12 8 22 18L20 21Q12 13 4 21ZM7 6L6 9M17 6L18 9M7 18L6 15M17 18L18 15" />
    </svg>
  );
}

export function IconIndependentJury() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 1.8L14.2 7.4L20 5.7L17 11L22 14.3L16 15.2L16.5 21.3L12 17.2L7.5 21.3L8 15.2L2 14.3L7 11L4 5.7L9.8 7.4ZM12 8.8V15M9 11H15M10.5 15H13.5" />
    </svg>
  );
}

export function IconProposeRetraction() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 3H18Q21 3 21 6V8H17V6Q17 3 19 3M17 8V13M6 3Q3 3 3 6V17M3 17H11V19Q11 21 9 21H5Q3 21 3 19ZM9 21H14M7 8H13M7 12H11M14 17A3 3 0 1 0 20 17A3 3 0 1 0 14 17M15.5 20L15 22M18.5 20L19 22M13 10L10 13L13 16M10 13Q21 11 21 16" />
    </svg>
  );
}

export function IconSanction() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={GAVEL_PATH} />
    </svg>
  );
}

export function IconProofLedger() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 3H20V18H6Q2 18 4 21Q4.5 22 6 22H20M4 20V5Q4 3 6 3M8 3V18M12 7V15M12 11H17M18 18V22M3 7H5M3 14H5" />
    </svg>
  );
}

export function IconStepSimulation() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5 19A10 10 0 1 1 19 19M12 2V5M4 6L6.5 8M20 6L17.5 8M2 12H5M22 12H19M12 12L15.5 6.5M10 12A2 2 0 1 0 14 12A2 2 0 1 0 10 12M7 17L10 20L7 23M10 20H16M16 17V23" />
    </svg>
  );
}

export function IconPlayPause({ running }: { running: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={
          running
            ? 'M6 4H10V20H6ZM14 4H18V20H14ZM5 6H11M13 6H19M5 18H11M13 18H19'
            : 'M10 5V4A2 2 0 0 1 14 4V5M4 17L6 14V11A6 6 0 0 1 18 11V14L20 17V18H4ZM6 14H18M10 20Q12 23 14 20'
        }
      />
    </svg>
  );
}

export function IconDishonestShare() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 6L7 3H17L21 6L20 13L15 17H9L4 13ZM12 3V17M5 8L10 9V12L6 11ZM14 9L19 8L18 11L14 12ZM15 5L14 6M18 13L16 15M3 19L21 18M12 19L9 22H15Z" />
    </svg>
  );
}

export function IconBackDesktop() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M10 3H20L22 5V19L20 21H10M18 6H19V18H18M10 6L3 11V13L10 18V14H16V10H10Z" />
    </svg>
  );
}
