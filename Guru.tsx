export function Guru({ mood = "confident" }) {
  let happy = /learning|celebrating/.test(mood);
  return (
    <svg
      viewBox="0 0 480 375"
      className={"guru " + mood}
      role="img"
      aria-label={"Guru " + mood}
    >
      <defs>
        <linearGradient id="shell" x2=".35" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".65" stopColor="#e6e7f4" />
          <stop offset="1" stopColor="#989cb9" />
        </linearGradient>
        <linearGradient id="ink" x2=".5" y2="1">
          <stop stopColor="#414454" />
          <stop offset="1" stopColor="#11131c" />
        </linearGradient>
      </defs>
      <ellipse cx="240" cy="346" rx="92" ry="10" fill="#000" opacity=".27" />
      <g
        className="float"
        stroke="#0b0d14"
        strokeWidth="5"
        strokeLinejoin="round"
      >
        <path
          d="M170 230 Q145 305 212 317 Q300 333 313 235Z"
          fill="url(#shell)"
        />
        <g transform="rotate(7 240 160)">
          <path d="M235 95V46" stroke="#9999ab" strokeWidth="9" />
          <circle cx="235" cy="42" r="14" fill="#c2f970" />
          <rect x="93" y="127" width="286" height="76" rx="28" fill="#9983ff" />
          <rect
            x="115"
            y="72"
            width="243"
            height="170"
            rx="70"
            fill="url(#shell)"
          />
          <path
            d="M146 111Q160 84 213 85"
            stroke="white"
            strokeLinecap="round"
            fill="none"
          />
          <rect
            x="131"
            y="101"
            width="203"
            height="119"
            rx="49"
            fill="url(#ink)"
          />
          <path
            d="M149 145Q155 114 192 114"
            stroke="#626579"
            fill="none"
            strokeLinecap="round"
          />
          <g
            stroke="#c2f970"
            strokeWidth="15"
            strokeLinecap="round"
            fill="none"
            className="eyes"
          >
            {happy ? (
              <path d="M173 160q12 -30 24 0M262 160q12 -30 24 0" />
            ) : (
              <path
                d={
                  mood === "confused"
                    ? "M187 149v16 M275 145l12 -3"
                    : "M187 140v24 M275 140v24"
                }
              />
            )}
            <path
              strokeWidth="6"
              d={
                /speaking|surprised/.test(mood)
                  ? "M219 180a11 10 0 1 0 22 0a11 10 0 1 0 -22 0"
                  : "M217 181q13 16 27 0"
              }
            />
          </g>
          <path
            stroke="#9d8cff"
            strokeWidth="5"
            d="M164 178l-4 9m13 -9l-4 9m120 -9l-4 9m13 -9l-4 9"
          />
        </g>
        <g transform="rotate(-9 200 280)">
          <path
            fill="#fff"
            d="M112 229l111 22 104 -22 -2 62 -101 32 -108 -32Z"
          />
          <path
            fill="#9d8cff"
            d="M105 239l117 23 111 -21 -3 72 -108 21 -113 -27Z"
          />
          <path d="M222 262v72" />
          <path d="M139 266l32 7m-31 5l19 4" stroke="#edeaff" />
        </g>
        <rect
          x="83"
          y="257"
          width="51"
          height="54"
          rx="22"
          fill="url(#shell)"
          transform="rotate(-15 100 275)"
        />
        <g transform="rotate(30 361 235)">
          <path fill="#c2f970" d="M349 160l12 -37 13 37v140h-25Z" />
          <path d="M349 165h24M349 280h24" />
          <rect
            x="331"
            y="214"
            width="57"
            height="61"
            rx="24"
            fill="url(#shell)"
          />
        </g>
      </g>
    </svg>
  );
}
