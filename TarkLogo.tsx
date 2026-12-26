export function TarkLogo({ size = 34 }: { size?: number }) {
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
        points="2,2 28,2 11.5,18.5 11.5,11 2,11"
      />
      <polygon fill="var(--logo-b)" points="30,4 30,11 23,11" />
      <polygon
        fill="var(--logo-b)"
        points="20.5,13.5 20.5,30 11.5,30 11.5,22.5"
      />
    </svg>
  );
}
