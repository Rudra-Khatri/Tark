interface IconProps {
  active?: boolean;
  className?: string;
}

/* =========================================================
   Tark Sculptural Navigation Icons — 45° sliced two-tone geometry
   Echoes TarkLogo's diagonal cut and solid optical mass (no wispy wireframes).
   ========================================================= */

export function IconHome({ active, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="currentColor"
      aria-hidden="true"
    >
      {/* Left/main roof mass sliced on a 45° diagonal plane */}
      <path
        opacity={active ? 1 : 0.88}
        d="M11.2 3.1a1.3 1.3 0 0 1 1.68.02l3.35 2.94L9.8 12.5V20.5H5.2A1.7 1.7 0 0 1 3.5 18.8v-8.1c0-.5.22-.97.6-1.3L11.2 3.1Z"
      />
      {/* Offset right wing creating Tark's negative-space doorway & diagonal slit */}
      <path
        opacity={active ? 0.56 : 0.36}
        d="M17.85 7.5 19.9 9.3c.38.33.6.8.6 1.3v8.2a1.7 1.7 0 0 1-1.7 1.7h-6.6v-7.05L17.85 7.5Z"
      />
    </svg>
  );
}

export function IconPractice({ active, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="currentColor"
      aria-hidden="true"
    >
      {/* Sculpted 270° optical aperture ring with carved center */}
      <path
        opacity={active ? 1 : 0.88}
        d="M11.2 4.3a8.5 8.5 0 1 0 8.5 8.5h-3.65a4.85 4.85 0 1 1-4.85-4.85V4.3Z"
      />
      {/* Detached 45° upper-right corner wedge echoing TarkLogo */}
      <polygon
        opacity={active ? 1 : 0.56}
        points="14.8,3.2 20.8,3.2 20.8,9.2"
      />
      {/* Crisp focal pupil dot */}
      <circle cx="11.2" cy="12.8" r="2.35" opacity={active ? 0.95 : 0.55} />
    </svg>
  );
}

export function IconNotebook({ active, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="currentColor"
      aria-hidden="true"
    >
      {/* Non-overlapping back-page L-rim (zero bleed-through on any ground) */}
      <path
        opacity={active ? 0.48 : 0.36}
        d="M7.6 3.8A2.4 2.4 0 0 1 10 2.6h7.2a2.6 2.6 0 0 1 2.6 2.6v10.6a2.6 2.6 0 0 1-1.2 2.2V7.2a3.4 3.4 0 0 0-3.4-3.4H7.6Z"
      />
      {/* Carved solid field folio with negative-space rule cuts */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        opacity={active ? 1 : 0.94}
        d="M4.2 7.2a2.4 2.4 0 0 1 2.4-2.4h8.6a2.4 2.4 0 0 1 2.4 2.4v11a2.4 2.4 0 0 1-2.4 2.4H6.6a2.4 2.4 0 0 1-2.4-2.4v-11Zm3.2 2.4h6.8a.75.75 0 0 1 0 1.5H7.4a.75.75 0 0 1 0-1.5Zm0 3.7h4.6a.75.75 0 0 1 0 1.5H7.4a.75.75 0 0 1 0-1.5Z"
      />
      {/* Hanging bookmark ribbon tail */}
      <path
        opacity={active ? 1 : 0.58}
        d="M11.7 20.6h3.2v2.1a.3.3 0 0 1-.48.24l-1.12-.86-1.12.86a.3.3 0 0 1-.48-.24v-2.1Z"
      />
    </svg>
  );
}

export function IconMemory({ active, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="currentColor"
      aria-hidden="true"
    >
      {/* Non-overlapping back proof card peeking cleanly top-right */}
      <path
        opacity={active ? 0.48 : 0.36}
        d="M8.4 7.3V6.5a3.2 3.2 0 0 1 3.2-3.2h5.8a3.2 3.2 0 0 1 3.2 3.2v5.8a3.2 3.2 0 0 1-3.2 3.2h-.6v-4a4.2 4.2 0 0 0-4.2-4.2H8.4Z"
      />
      {/* Front solid verified card with negative-space checkmark cutout */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        opacity={active ? 1 : 0.94}
        d="M3.4 11.5a3.2 3.2 0 0 1 3.2-3.2h6a3.2 3.2 0 0 1 3.2 3.2v6a3.2 3.2 0 0 1-3.2 3.2h-6a3.2 3.2 0 0 1-3.2-3.2v-6Zm9.2 1.22a.9.9 0 0 0-1.27-.02L8.7 15.27l-1.1-1.08a.9.9 0 0 0-1.26 1.28l1.73 1.7a.9.9 0 0 0 1.26 0l3.25-3.18a.9.9 0 0 0 .02-1.27Z"
      />
    </svg>
  );
}

export function IconNotes({ active, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="currentColor"
      aria-hidden="true"
    >
      {/* Non-overlapping angled second sheet peeking cleanly right */}
      <path
        opacity={active ? 0.48 : 0.36}
        d="M17.8 6.4 19.3 6.7a2.2 2.2 0 0 1 1.75 2.58l-1.6 8.3a2.2 2.2 0 0 1-2.58 1.75l-.2-.04a3.3 3.3 0 0 0 1.13-2.5V6.4Z"
      />
      {/* Front manuscript sheet with 45° clipped corner & carved lines */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        opacity={active ? 1 : 0.94}
        d="M3.8 6.8a2.4 2.4 0 0 1 2.4-2.4h6.35l4.15 4.15v9.85a2.4 2.4 0 0 1-2.4 2.4H6.2a2.4 2.4 0 0 1-2.4-2.4V6.8Zm3.1 4.9h6.5a.75.75 0 0 1 0 1.5H6.9a.75.75 0 0 1 0-1.5Zm0 3.5h4.2a.75.75 0 0 1 0 1.5H6.9a.75.75 0 0 1 0-1.5Z"
      />
    </svg>
  );
}

export function IconProgress({ active, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="currentColor"
      aria-hidden="true"
    >
      {/* Rear ridge rising strictly above left slope (zero overlap bleed) */}
      <path
        opacity={active ? 0.44 : 0.32}
        d="M3.2 17.6V13.8c2.2-.2 4.1 1.3 6.3.7 1.1-.3 2.1-.9 3-1.6-2.8 2.8-5.1 4.4-9.3 4.7Z"
      />
      {/* Primary ascending contour wedge */}
      <path
        opacity={active ? 1 : 0.94}
        d="M3.2 19.6v-2c3.8-.3 5.5-2.1 8-5.1 2.1-2.5 4.2-4 7.4-4.2 1.1-.07 2 .66 2.1 1.7v9.6a1.2 1.2 0 0 1-1.2 1.2H4.4a1.2 1.2 0 0 1-1.2-1.2Z"
      />
      {/* Floating loss-surface peak marker dot */}
      <circle cx="18.6" cy="4.7" r="2.1" opacity={active ? 1 : 0.58} />
    </svg>
  );
}

export function IconPanel({
  collapsed = false,
  className,
}: {
  collapsed?: boolean;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" opacity="0.72" />
      <rect
        x="5.5"
        y="6.5"
        width={collapsed ? "2.6" : "5.2"}
        height="11"
        rx="1.2"
        fill="currentColor"
        stroke="none"
        opacity="0.9"
      />
      <path
        d={collapsed ? "m12.5 9.6 2.4 2.4-2.4 2.4" : "m15.2 9.6-2.4 2.4 2.4 2.4"}
      />
    </svg>
  );
}

export function IconPlus({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      width="15"
      height="15"
      fill="currentColor"
      aria-hidden="true"
    >
      <rect x="9" y="3.5" width="2" height="13" rx="1" />
      <rect x="3.5" y="9" width="13" height="2" rx="1" />
    </svg>
  );
}

export function IconGuide({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        opacity="0.34"
        d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Z"
      />
      <polygon points="15.8,8.2 13.4,13.4 8.2,15.8 10.6,10.6" />
    </svg>
  );
}

/* Miniature sculpted tiles for sidebar Quick topics (no more flat identical green dots) */
export function TopicGlyph({ topic }: { topic: number }) {
  if (topic === 1) {
    // Metrics & evals — sage emerald tile with precision dial
    return (
      <span className="topic-glyph is-emerald" aria-hidden="true">
        <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor">
          <path d="M2.5 11.5a5.5 5.5 0 0 1 11 0H11a3 3 0 0 0-6 0H2.5Z" opacity="0.45" />
          <path d="M7.3 11.8 11.2 6a.7.7 0 0 1 1.15.8L8.45 12.6a.7.7 0 0 1-1.15-.8Z" />
          <circle cx="8" cy="11.5" r="1.4" />
        </svg>
      </span>
    );
  }
  if (topic === 0) {
    // Data & splits — warm ochre tile with 45° train/val slice
    return (
      <span className="topic-glyph is-ochre" aria-hidden="true">
        <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor">
          <polygon points="2.5,2.5 12.5,2.5 2.5,12.5" />
          <polygon points="13.5,3.5 13.5,13.5 3.5,13.5" opacity="0.4" />
        </svg>
      </span>
    );
  }
  if (topic === 8) {
    // Attention & transformers — deep slate-teal tile with twin attention bridge
    return (
      <span className="topic-glyph is-teal" aria-hidden="true">
        <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor">
          <circle cx="4" cy="11.5" r="2" opacity="0.5" />
          <circle cx="12" cy="11.5" r="2" />
          <path
            d="M3.2 8.2C3.2 4.1 12.8 4.1 12.8 8.2h-1.8c0-2.1-6-2.1-6 0H3.2Z"
          />
        </svg>
      </span>
    );
  }
  // Post-training & alignment — calm moss-olive tile with aligned stacked slabs
  return (
    <span className="topic-glyph is-moss" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor">
        <rect x="2.5" y="3.5" width="11" height="3.4" rx="1.2" opacity="0.42" />
        <rect x="2.5" y="9" width="8.2" height="3.4" rx="1.2" />
        <circle cx="12.6" cy="10.7" r="1.5" />
      </svg>
    </span>
  );
}

export function IconModeDot({ mode }: { mode: number }) {
  if (mode === 0) {
    return (
      <svg viewBox="0 0 18 18" width="14" height="14" fill="currentColor" aria-hidden="true">
        <path d="M8.2 3a6 6 0 1 0 6 6h-2.5a3.5 3.5 0 1 1-3.5-3.5V3Z" />
        <polygon points="10.5,2.5 15.5,2.5 15.5,7.5" opacity="0.65" />
      </svg>
    );
  }
  if (mode === 1) {
    return (
      <svg viewBox="0 0 18 18" width="14" height="14" fill="currentColor" aria-hidden="true">
        <rect x="2.5" y="3" width="13" height="2.8" rx="1.4" opacity="0.45" />
        <rect x="2.5" y="7.6" width="8.8" height="2.8" rx="1.4" />
        <circle cx="14" cy="9" r="1.6" />
        <rect x="2.5" y="12.2" width="13" height="2.8" rx="1.4" opacity="0.45" />
      </svg>
    );
  }
  if (mode === 2) {
    return (
      <svg viewBox="0 0 18 18" width="14" height="14" fill="currentColor" aria-hidden="true">
        <rect x="6.5" y="2.8" width="8.8" height="8.8" rx="2.4" opacity="0.42" />
        <rect x="2.7" y="6.4" width="8.8" height="8.8" rx="2.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 18 18" width="14" height="14" fill="currentColor" aria-hidden="true">
      <path d="M2.2 13.4a6.8 6.8 0 0 1 13.6 0H13a4 4 0 0 0-8 0H2.2Z" opacity="0.45" />
      <path d="M8.1 13.6 12.2 6.8a.9.9 0 0 1 1.55.92l-4.1 6.8a.9.9 0 0 1-1.55-.92Z" />
      <circle cx="9" cy="13.2" r="1.7" />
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
    return (
      <svg
        className={className}
        viewBox="0 0 32 32"
        width={size}
        height={size}
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M14.5 5.5A10.5 10.5 0 1 0 25 16h-4.4a6.1 6.1 0 1 1-6.1-6.1V5.5Z" />
        <polygon points="18.2,4.5 27.2,4.5 27.2,13.5" fill="var(--accent)" />
        <circle cx="14.5" cy="16" r="2.8" fill="var(--accent)" />
      </svg>
    );
  }
  if (mode === 1) {
    return (
      <svg
        className={className}
        viewBox="0 0 32 32"
        width={size}
        height={size}
        fill="currentColor"
        aria-hidden="true"
      >
        <rect x="4" y="6" width="24" height="5.5" rx="2.75" opacity="0.34" />
        <rect x="4" y="13.2" width="16.5" height="5.5" rx="2.75" />
        <circle cx="25.2" cy="15.95" r="2.9" fill="var(--accent)" />
        <rect x="4" y="20.4" width="24" height="5.5" rx="2.75" opacity="0.34" />
      </svg>
    );
  }
  if (mode === 2) {
    return (
      <svg
        className={className}
        viewBox="0 0 32 32"
        width={size}
        height={size}
        fill="currentColor"
        aria-hidden="true"
      >
        <rect x="11.2" y="4.5" width="16" height="16" rx="4" fill="var(--accent)" fillOpacity="0.32" />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M4.8 15.5a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4v-8Zm4 2h8v1.8h-8v-1.8Zm0 3.6h5v1.8h-5v-1.8Z"
        />
      </svg>
    );
  }
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M4.5 23.5a11.5 11.5 0 0 1 23 0H23a7 7 0 0 0-14 0H4.5Z" opacity="0.3" />
      <path d="M16 12a11.5 11.5 0 0 1 11.5 11.5H23a7 7 0 0 0-7-7V12Z" fill="var(--accent)" fillOpacity="0.5" />
      <path d="M14.7 23.8 21.8 12.6a1.4 1.4 0 0 1 2.36 1.5l-7.1 11.2a1.4 1.4 0 0 1-2.36-1.5Z" fill="var(--accent)" />
      <circle cx="16" cy="23.2" r="2.7" />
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
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="currentColor"
        aria-hidden="true"
      >
        <polygon points="3.5,3.5 19,3.5 3.5,19" opacity="0.28" />
        <path d="M4 19.5V16c3.8 0 6.5-4.5 9.8-6.8 2.4-1.7 4.4-2 6.7-2v12.3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z" fill="var(--accent)" fillOpacity="0.72" />
        <circle cx="18.2" cy="5.2" r="2.1" fill="var(--accent)" />
      </svg>
    );
  }
  if (track === 1) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="currentColor"
        aria-hidden="true"
      >
        <circle cx="5.5" cy="17.5" r="2.6" opacity="0.4" />
        <circle cx="12" cy="17.5" r="2.6" opacity="0.65" />
        <circle cx="18.5" cy="17.5" r="2.6" fill="var(--accent)" />
        <path d="M4 13.5C4 5.5 20 5.5 20 13.5h-2.5c0-4.8-11-4.8-11 0H4Z" fill="var(--accent)" fillOpacity="0.82" />
      </svg>
    );
  }
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
    >
      <polygon points="12,3 20.5,7.8 20.5,17.2 12,22 3.5,17.2 3.5,7.8" opacity="0.28" />
      <polygon points="12,3 18.8,6.9 12,10.8 5.2,6.9" fill="var(--accent)" />
      <polygon points="12,12 19,8 19,16.4 12,20.4" opacity="0.65" />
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
      fill="var(--accent)"
      aria-hidden="true"
    >
      <polygon
        points={
          index % 3 === 0
            ? "12,2.2 20,6.8 20,17.2 12,21.8 4,17.2 4,6.8"
            : index % 3 === 1
              ? "12,2 22,12 12,22 2,12"
              : "12,2.6 21,8.2 17.6,19 6.4,19 3,8.2"
        }
        fillOpacity="0.18"
      />
      {index === 0 && <path d="M10.4 14.2 8.2 12l-1.3 1.3 3.5 3.5 6.8-6.8-1.3-1.3-5.5 5.5Z" />}
      {index === 1 && <circle cx="12" cy="12" r="3.4" />}
      {index === 2 && <path d="M7.5 8.5h9v2h-9v-2Zm0 3.2h5.8v2H7.5v-2Zm0 3.2h9v2h-9v-2Z" />}
      {index === 3 && <path d="M11 7h2v6.5h-2V7Zm0 8.2h2v2h-2v-2Z" />}
      {index === 4 && <path d="M7 14.5a5 5 0 0 1 10 0h-2.2a2.8 2.8 0 0 0-5.6 0H7Z" />}
      {index === 5 && <polygon points="12,7.2 16.8,12 12,16.8 7.2,12" />}
    </svg>
  );
}

/* Branded 45°-sliced rank meter for Core (0) / Applied (1) / Frontier (2) */
export function RankMark({ level }: { level: number }) {
  const rank = Math.max(0, Math.min(2, level));
  return (
    <svg
      className={"rank-mark is-lv" + rank}
      viewBox="0 0 18 12"
      width="15"
      height="10"
      aria-hidden="true"
    >
      <polygon
        points="1.5,11 4.2,1 6.8,1 4.1,11"
        fill={rank >= 0 ? "currentColor" : "var(--line-strong)"}
      />
      <polygon
        points="6.7,11 9.4,1 12,1 9.3,11"
        fill={rank >= 1 ? "currentColor" : "var(--line-strong)"}
      />
      <polygon
        points="11.9,11 14.6,1 17.2,1 14.5,11"
        fill={rank >= 2 ? "currentColor" : "var(--line-strong)"}
      />
    </svg>
  );
}

/* Color-blocked sculpted topic card badge (unique geometric motif per topic) */
export function TopicDeckBadge({
  topic,
  track,
}: {
  topic: number;
  track: number;
}) {
  const v = topic % 4;
  return (
    <span className={"topic-badge is-t" + track} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor">
        {v === 0 && (
          <>
            <polygon points="3.5,3.5 18.5,3.5 3.5,18.5" opacity="0.96" />
            <polygon points="20.5,5.5 20.5,20.5 5.5,20.5" opacity="0.42" />
          </>
        )}
        {v === 1 && (
          <>
            <path
              d="M3.5 17a8.5 8.5 0 0 1 17 0h-3.6a4.9 4.9 0 0 0-9.8 0H3.5Z"
              opacity="0.46"
            />
            <path d="M11 17.4 16.5 8.2a1.1 1.1 0 0 1 1.9 1.12l-5.5 9.2a1.1 1.1 0 0 1-1.9-1.12Z" />
            <circle cx="12" cy="16.8" r="2.1" />
          </>
        )}
        {v === 2 && (
          <>
            <rect x="4" y="4.5" width="11.5" height="11.5" rx="2.8" opacity="0.45" />
            <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.8" />
          </>
        )}
        {v === 3 && (
          <>
            <circle cx="7.5" cy="17" r="2.7" opacity="0.48" />
            <circle cx="16.5" cy="17" r="2.7" />
            <path d="M5.5 12.8C5.5 5.2 18.5 5.2 18.5 12.8h-2.8c0-4.4-7.4-4.4-7.4 0H5.5Z" />
          </>
        )}
      </svg>
    </span>
  );
}
