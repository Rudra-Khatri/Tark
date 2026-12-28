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
