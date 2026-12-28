interface IconProps {
  active?: boolean;
  className?: string;
}

export function IconHome({ active, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.85 : 1.55}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {active && (
        <path
          d="M4.5 11.2 12 4.8l7.5 6.4v7.3a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-7.3Z"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="none"
        />
      )}
      <path d="M4.5 11.2 12 4.8l7.5 6.4v7.3a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-7.3Z" />
      <path d="M9.75 20v-4.5a1 1 0 0 1 1-1h2.5a1 1 0 0 1 1 1V20" />
    </svg>
  );
}

export function IconPractice({ active, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.85 : 1.55}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="8.2"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? "0.14" : "0"}
      />
      <path d="M12 3.8v2.7M12 17.5v2.7M3.8 12h2.7M17.5 12h2.7" />
      <circle cx="12" cy="12" r="2.6" fill={active ? "currentColor" : "none"} />
    </svg>
  );
}

export function IconNotebook({ active, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.85 : 1.55}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect
        x="5.5"
        y="3.8"
        width="13"
        height="16.4"
        rx="2.4"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? "0.14" : "0"}
      />
      <path d="M9 8.5h6M9 12.2h6M9 15.8h3.6" />
    </svg>
  );
}

export function IconMemory({ active, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.85 : 1.55}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8.5 8.5 15.5 7M8.5 15.5 15.5 17M7.2 10.6v2.8M17 9.2v5.6" opacity="0.65" />
      <circle cx="7.2" cy="8.2" r="2.3" fill={active ? "currentColor" : "none"} fillOpacity={active ? "0.24" : "0"} />
      <circle cx="16.8" cy="7" r="2.1" fill={active ? "currentColor" : "none"} fillOpacity={active ? "0.24" : "0"} />
      <circle cx="7.2" cy="15.8" r="2.3" fill={active ? "currentColor" : "none"} fillOpacity={active ? "0.24" : "0"} />
      <circle cx="16.8" cy="17" r="2.1" fill={active ? "currentColor" : "none"} fillOpacity={active ? "0.24" : "0"} />
    </svg>
  );
}

export function IconNotes({ active, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.85 : 1.55}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M14 3.8H7.8A2.3 2.3 0 0 0 5.5 6.1v11.8a2.3 2.3 0 0 0 2.3 2.3h8.4a2.3 2.3 0 0 0 2.3-2.3V8.3L14 3.8Z"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? "0.14" : "0"}
      />
      <path d="M13.8 3.8v4.7h4.7" />
      <path d="M9 13h6M9 16.5h4" />
    </svg>
  );
}

export function IconProgress({ active, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.85 : 1.55}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.5 19.2h15" />
      <rect x="6" y="12" width="3" height="7.2" rx="1" fill={active ? "currentColor" : "none"} fillOpacity={active ? "0.28" : "0"} />
      <rect x="10.5" y="7.5" width="3" height="11.7" rx="1" fill={active ? "currentColor" : "none"} fillOpacity={active ? "0.42" : "0"} />
      <rect x="15" y="4.8" width="3" height="14.4" rx="1" fill={active ? "currentColor" : "none"} fillOpacity={active ? "0.6" : "0"} />
    </svg>
  );
}

export function IconPanel({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.8" />
      <path d="M9.5 4.5v15" />
    </svg>
  );
}

export function IconModeDot({ mode }: { mode: number }) {
  if (mode === 0) {
    return (
      <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="8.2" cy="8.2" r="4.8" />
        <path d="m11.8 11.8 3.2 3.2" />
      </svg>
    );
  }
  if (mode === 1) {
    return (
      <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 5h12M3 9h7M3 13h12" />
        <circle cx="13.5" cy="9" r="1.6" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (mode === 2) {
    return (
      <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3.5 4.5h11a1.5 1.5 0 0 1 1.5 1.5v5.5a1.5 1.5 0 0 1-1.5 1.5H8l-3.5 2.5V13H3.5A1.5 1.5 0 0 1 2 11.5V6a1.5 1.5 0 0 1 1.5-1.5Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 18 18" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12.5a6 6 0 0 1 12 0" />
      <path d="M9 12.5 12.5 7.5" />
    </svg>
  );
}

/* Signature editorial duotone emblems for the 4 Tark practice modes */
export function ModeEmblem({
  mode,
  size = 28,
  className,
}: {
  mode: number;
  size?: number;
  className?: string;
}) {
  if (mode === 0) {
    // Catch the Glitch — optical reticle inspecting a split fault line
    return (
      <svg
        className={className}
        viewBox="0 0 32 32"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="14.5" cy="14.5" r="8.5" fill="var(--accent)" fillOpacity="0.1" />
        <path d="M7 15.5h4.2l1.8-3.4 2.4 6.2 1.8-2.8H22" stroke="var(--accent)" />
        <circle cx="14.5" cy="14.5" r="8.5" />
        <path d="m21 21 5.5 5.5" />
        <path d="M24.5 6.5 26 5" stroke="var(--accent)" />
      </svg>
    );
  }
  if (mode === 1) {
    // Broken Solution — 3-node pipeline with the earliest fault node highlighted
    return (
      <svg
        className={className}
        viewBox="0 0 32 32"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="4" y="6.5" width="24" height="5.5" rx="2.75" />
        <rect
          x="4"
          y="13.5"
          width="17"
          height="5.5"
          rx="2.75"
          fill="var(--accent)"
          fillOpacity="0.16"
          stroke="var(--accent)"
        />
        <circle cx="25.5" cy="16.25" r="2.75" stroke="var(--accent)" fill="var(--accent)" fillOpacity="0.28" />
        <rect x="4" y="20.5" width="24" height="5.5" rx="2.75" opacity="0.58" />
      </svg>
    );
  }
  if (mode === 2) {
    // Teach the AI — opposing proof arcs in structured dialogue
    return (
      <svg
        className={className}
        viewBox="0 0 32 32"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path
          d="M5.5 8.5a2.5 2.5 0 0 1 2.5-2.5h12.5A2.5 2.5 0 0 1 23 8.5v7.5a2.5 2.5 0 0 1-2.5 2.5H12l-4.2 3.5V18.5H8A2.5 2.5 0 0 1 5.5 16V8.5Z"
          fill="var(--accent)"
          fillOpacity="0.1"
        />
        <path d="M12.5 22.5h8.5l4.2 3v-3h.8a2 2 0 0 0 2-2V14a2 2 0 0 0-2-2h-.8" stroke="var(--accent)" />
        <path d="M10 11h8.5M10 14.5h5.5" />
      </svg>
    );
  }
  // Trust or Doubt — precision calibration dial & needle
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 22.5a11 11 0 0 1 22 0" />
      <path d="M16 11.5a11 11 0 0 1 11 11H16V11.5Z" fill="var(--accent)" fillOpacity="0.14" stroke="none" />
      <path d="M16 11.5v2.3M8.2 14.7l1.6 1.6M23.8 14.7l-1.6 1.6" />
      <path d="M16 22.5 21.8 14" stroke="var(--accent)" strokeWidth="1.8" />
      <circle cx="16" cy="22.5" r="2.2" fill="var(--accent)" stroke="none" />
      <path d="M4.5 22.5h23" opacity="0.65" />
    </svg>
  );
}

/* Signature editorial emblems for the 3 Tark curriculum tracks */
export function TrackEmblem({
  track,
  size = 22,
  className,
}: {
  track: number;
  size?: number;
  className?: string;
}) {
  if (track === 0) {
    // Foundations — coordinate axes and smooth loss valley
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 19.5h16M4.5 4.5v15" opacity="0.65" />
        <path
          d="M5.5 7.5c2.2 0 3.2 8.8 6.8 8.8s4.4-5.8 7.2-5.8"
          stroke="var(--accent)"
          strokeWidth="1.7"
        />
        <circle cx="12.3" cy="16.3" r="1.8" fill="var(--accent)" stroke="none" />
      </svg>
    );
  }
  if (track === 1) {
    // LLMs & Transformers — parallel attention routing arcs
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="5.5" cy="17.5" r="1.7" />
        <circle cx="12" cy="17.5" r="1.7" />
        <circle cx="18.5" cy="17.5" r="1.7" fill="var(--accent)" stroke="var(--accent)" />
        <path d="M5.5 15.8c0-5.4 6.5-5.4 6.5 0" opacity="0.55" />
        <path d="M5.5 15.8c0-9.6 13-9.6 13 0" stroke="var(--accent)" strokeWidth="1.55" />
        <path d="M12 15.8c0-4.6 6.5-4.6 6.5 0" stroke="var(--accent)" opacity="0.7" />
      </svg>
    );
  }
  // Modern Frontier — sliced isometric prism echoing TarkLogo
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="12,3.5 20,8 20,16 12,20.5 4,16 4,8" fill="var(--accent)" fillOpacity="0.08" />
      <path d="M4 8l8 4.5L20 8M12 12.5v8" opacity="0.65" />
      <polygon points="12,3.5 17.5,6.6 12,9.7 6.5,6.6" fill="var(--accent)" fillOpacity="0.28" stroke="var(--accent)" />
    </svg>
  );
}

/* Crisp botanical geometric seals for Progress achievements */
export function AchievementSeal({
  index,
  size = 18,
}: {
  index: number;
  size?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="var(--accent)"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon
        points={
          index % 3 === 0
            ? "12,2.5 19.5,6.8 19.5,17.2 12,21.5 4.5,17.2 4.5,6.8"
            : index % 3 === 1
              ? "12,2.5 21,12 12,21.5 3,12"
              : "12,3 20.5,8.2 17.5,18.5 6.5,18.5 3.5,8.2"
        }
        fill="var(--accent)"
        fillOpacity="0.14"
      />
      {index === 0 && <path d="M8.5 12.2 11 14.7 15.8 9.6" strokeWidth="1.8" />}
      {index === 1 && <circle cx="12" cy="12" r="2.8" fill="var(--accent)" stroke="none" />}
      {index === 2 && <path d="M8 9.5h8M8 12.5h5.5M8 15.5h8" strokeWidth="1.6" />}
      {index === 3 && <path d="M12 7.5v5.5M12 16h.01" strokeWidth="2" />}
      {index === 4 && <path d="M7.5 14c1.5-4.5 7.5-4.5 9 0" strokeWidth="1.7" />}
      {index === 5 && <polygon points="12,7.8 16.2,12 12,16.2 7.8,12" fill="var(--accent)" stroke="none" />}
    </svg>
  );
}
