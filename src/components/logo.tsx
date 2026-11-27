export default function Logo({
  size = 32,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="MetaInspector logo"
      focusable="false"
      className={className}
    >
      {/* Bold geometric M formed by overlapping tag brackets */}
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="8"
        fill="#c43d2e"
      />
      <path
        d="M12 34V14l6 10 6-10v20"
        stroke="#faf8f5"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M29 18l4-4 4 4"
        stroke="#faf8f5"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M29 30l4 4 4-4"
        stroke="#faf8f5"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <line
        x1="33"
        y1="15"
        x2="33"
        y2="33"
        stroke="#faf8f5"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
