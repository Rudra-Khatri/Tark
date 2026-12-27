export function Tark({ mood = "confident" }: { mood?: string }) {
  const isOk = mood === "celebrating";
  const isListening = mood === "listening";
  const isSpeaking = mood === "speaking";
  const isThinking = mood === "thinking";
  const isLearning = mood === "learning";
  const isConfused = mood === "confused";

  return (
    <svg
      viewBox="0 0 64 64"
      className={"tark-signal is-" + mood}
      role="img"
      aria-label={"Tark status: " + mood}
      fill="none"
    >
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="12"
        className="sig-frame"
      />
      <line x1="32" y1="9" x2="32" y2="15" className="sig-tick" />
      <line x1="32" y1="49" x2="32" y2="55" className="sig-tick" />
      <line x1="9" y1="32" x2="15" y2="32" className="sig-tick" />
      <line x1="49" y1="32" x2="55" y2="32" className="sig-tick" />
      <circle cx="32" cy="32" r="16" className="sig-ring" />
      {isThinking && (
        <path
          d="M32 16 A16 16 0 0 1 48 32"
          className="sig-arc"
          strokeLinecap="round"
        />
      )}
      {isOk && (
        <path
          d="M24 32.5 L29.5 38 L40.5 26"
          className="sig-check"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {isListening && (
        <g className="sig-bars">
          <line x1="23" y1="27" x2="23" y2="37" />
          <line x1="29" y1="22" x2="29" y2="42" />
          <line x1="35" y1="24" x2="35" y2="40" />
          <line x1="41" y1="28" x2="41" y2="36" />
        </g>
      )}
      {isSpeaking && (
        <g className="sig-waves">
          <path d="M26 26 Q22 32 26 38" />
          <path d="M38 26 Q42 32 38 38" />
          <circle cx="32" cy="32" r="3.5" className="sig-dot" />
        </g>
      )}
      {isConfused && (
        <g className="sig-probe">
          <circle cx="32" cy="32" r="4" className="sig-dot" />
          <path d="M22 32 H26 M38 32 H42" />
        </g>
      )}
      {isLearning && (
        <g className="sig-learn">
          <path d="M24 37 L32 24 L40 37 Z" strokeLinejoin="round" />
        </g>
      )}
      {!isOk &&
        !isListening &&
        !isSpeaking &&
        !isThinking &&
        !isConfused &&
        !isLearning && <circle cx="32" cy="32" r="4.5" className="sig-dot" />}
    </svg>
  );
}
