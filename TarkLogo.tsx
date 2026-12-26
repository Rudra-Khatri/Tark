export function TarkLogo({ size = 24 }: { size?: number }) {
  return (
    <svg
      className="tark-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <polygon
        fill="var(--logo-a)"
        points="4,4 26.6,4 12,18.6 12,12 4,12"
      />
      <polygon fill="var(--logo-b)" points="28,5.4 28,12 21.4,12" />
      <polygon fill="var(--logo-b)" points="20,13.4 20,28 12,28 12,21.4" />
    </svg>
  );
}
