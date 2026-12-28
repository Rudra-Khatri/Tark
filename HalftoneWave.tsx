import { useEffect, useRef } from "react";

interface HalftoneWaveProps {
  className?: string;
  /** Force dark-surface palette (used inside always-dark close band) */
  forceDark?: boolean;
  /** Diagonal crest angle in radians */
  angle?: number;
  /** Unique wave phase so sibling skeletons never look identical */
  phase?: number;
  /** Micro-halftone dot spacing in CSS pixels */
  pitch?: number;
  /** Gentle drift speed multiplier */
  speed?: number;
  reduceMotion?: boolean;
}

const VERT_SRC = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Smooth velvet optical S-wave + conformal micro-halftone mesh with
// subtle botanical emerald / mineral teal / sage-gold spectral dispersion.
const FRAG_SRC = `
precision mediump float;
uniform vec2 u_res;
uniform float u_dpr;
uniform float u_time;
uniform float u_angle;
uniform float u_phase;
uniform float u_pitch;
uniform float u_dark;

float dotMask(vec2 p, float pitch, float env) {
  vec2 f = fract(p / pitch) - 0.5;
  float d = length(f);
  float r = 0.14 + 0.31 * env;
  return smoothstep(r + 0.08, r - 0.06, d);
}

void main() {
  vec2 px = gl_FragCoord.xy / max(u_dpr, 1.0);
  vec2 uv = px / max(u_res, vec2(1.0));
  // Normalized centered coordinates matching upright visual axis
  vec2 c = (uv - 0.5) * 2.0;
  c.y = -c.y;

  float ca = cos(u_angle);
  float sa = sin(u_angle);
  float ru = c.x * ca + c.y * sa;
  float rv = -c.x * sa + c.y * ca;

  // One sculptural folded silk S-wave sweeping diagonally
  float fold = rv - 0.40 * sin(ru * 2.25 - u_time * 0.85 + u_phase);
  float crest = exp(-(fold * fold) / 0.30);
  float shoulder = exp(-((fold + 0.54) * (fold + 0.54)) / 0.58) * 0.42;

  // Soft curved aperture vignette fading gently into rounded corners
  float edge = clamp(1.0 - (c.x * c.x * 0.52 + c.y * c.y * 0.64), 0.0, 1.0);
  edge = pow(edge, 1.12);
  float env = clamp((crest + shoulder) * (0.28 + 0.86 * edge), 0.0, 1.0);

  // Proportional silk warp so small pills stay smooth without kinking
  float warp = clamp(min(u_res.x, u_res.y) * 0.095, 2.8, 16.0);
  vec2 wp = vec2(
    px.x + warp * sin(rv * 2.2 + ru * 1.25 - u_time * 0.8 + u_phase),
    px.y + warp * cos(ru * 2.1 - rv * 1.15 + u_time * 0.65 + u_phase)
  );

  // Sub-pixel spectral offsets along the crest normal
  float shift = 0.48 * env * (u_pitch / 3.2);
  vec2 sVec = vec2(shift, shift * 0.52);
  float dC = dotMask(wp - sVec, u_pitch, env);
  float dM = dotMask(wp, u_pitch, env);
  float dW = dotMask(wp + sVec, u_pitch, env);

  vec3 col;
  if (u_dark > 0.5) {
    vec3 bg = vec3(0.062, 0.074, 0.069);     // deep graphite charcoal
    vec3 teal = vec3(0.165, 0.655, 0.635);   // mineral teal
    vec3 em = vec3(0.271, 0.761, 0.557);     // botanical emerald (#45c28e)
    vec3 warm = vec3(0.894, 0.925, 0.784);   // pale sage-champagne crest
    vec3 wash = em * (crest * 0.16) + teal * (shoulder * 0.11);
    vec3 dots = (teal * (dC * 0.54) + em * (dM * 0.78) + warm * (dW * 0.56)) * pow(env, 0.85);
    col = clamp(bg + wash + dots, 0.0, 1.0);
  } else {
    vec3 bg = vec3(0.937, 0.937, 0.918);     // warm alabaster stone (#efefea)
    vec3 teal = vec3(0.133, 0.424, 0.447);   // slate teal
    vec3 em = vec3(0.051, 0.431, 0.298);     // botanical emerald (#0d6e4c)
    vec3 olive = vec3(0.455, 0.502, 0.282);  // muted olive-sage
    vec3 atten = (
      (1.0 - teal) * (dC * 0.25) +
      (1.0 - em) * (dM * 0.36) +
      (1.0 - olive) * (dW * 0.21)
    ) * pow(env, 0.9);
    vec3 wash = (1.0 - em) * (crest * 0.075);
    col = clamp(bg * (1.0 - atten - wash), 0.0, 1.0);
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function HalftoneWave({
  className = "",
  forceDark = false,
  angle = 0.52,
  phase = 0,
  pitch = 3.2,
  speed = 0.85,
  reduceMotion = false,
}: HalftoneWaveProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const isStill = () =>
      reduceMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("still");

    const gl = canvas.getContext("webgl", {
      antialias: true,
      alpha: false,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    });

    if (!gl) {
      // Graceful minimal CSS silk fallback if WebGL is disabled
      canvas.classList.add("is-fallback");
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const aPos = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "u_res");
    const uDpr = gl.getUniformLocation(prog, "u_dpr");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uAngle = gl.getUniformLocation(prog, "u_angle");
    const uPhase = gl.getUniformLocation(prog, "u_phase");
    const uPitch = gl.getUniformLocation(prog, "u_pitch");
    const uDark = gl.getUniformLocation(prog, "u_dark");

    let w = 1;
    let h = 1;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      const pw = Math.max(1, Math.round(w * dpr));
      const ph = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      gl.viewport(0, 0, pw, ph);
    };

    const draw = (t: number) => {
      const dark = forceDark || document.documentElement.classList.contains("dark");
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uDpr, dpr);
      gl.uniform1f(uTime, t * speed);
      gl.uniform1f(uAngle, angle);
      gl.uniform1f(uPhase, phase);
      gl.uniform1f(uPitch, pitch);
      gl.uniform1f(uDark, dark ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    resize();
    draw(0.8);

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            resize();
            draw((performance.now() - start) * 0.001 + 0.8);
          })
        : null;
    ro?.observe(canvas);

    const start = performance.now();
    let raf = 0;
    let visible = true;
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
          })
        : null;
    io?.observe(canvas);

    if (!isStill()) {
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        if (!visible || document.hidden) return;
        draw((now - start) * 0.001 + 0.8);
      };
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      if (buf) gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [forceDark, angle, phase, pitch, speed, reduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      className={"halftone-wave " + className}
      aria-hidden="true"
    />
  );
}
