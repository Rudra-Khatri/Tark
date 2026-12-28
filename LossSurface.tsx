import { useLayoutEffect, useRef, useState } from "react";
import { MoveHorizontal, Pause, Play } from "lucide-react";

const GRID = 46;
const ROW = GRID + 1;
const VERT_COUNT = ROW * ROW;
const QUAD_COUNT = GRID * GRID;
const VB_W = 680;
const VB_H = 500;
const LOOP_MS = 10500;
const STEPS_MAX = 175;
const CONTOUR_LEVELS = [-0.42, -0.22, -0.02, 0.18, 0.38, 0.58, 0.78, 0.98];

interface ThemeCfg {
  isDark: boolean;
  ink: string;
  muted: string;
  ground: string;
  grid: string;
  contour: string;
  font: string;
  mono: string;
  ramp: [number, number, number][];
}

interface Vec2 {
  x: number;
  z: number;
}

interface OptPath {
  name: string;
  color: string;
  glow: string;
  pts: Float32Array; // [x0, z0, x1, z1, ...]
  count: number;
}

// Smooth multi-modal non-convex loss surface over [-1, 1] x [-1, 1]
function lossFn(x: number, z: number): number {
  // Deep wide global minimum basin
  const globalMin = -0.66 * Math.exp(-((x - 0.34) ** 2 / 0.22 + (z - 0.26) ** 2 / 0.2));
  // Secondary deceptive local dip
  const localDip = -0.28 * Math.exp(-((x + 0.42) ** 2 / 0.12 + (z - 0.42) ** 2 / 0.14));
  // Dramatic high overfitting peak
  const peakA = 0.96 * Math.exp(-((x - 0.48) ** 2 / 0.11 + (z + 0.46) ** 2 / 0.1));
  // Broad left shoulder ridge
  const peakB = 0.62 * Math.exp(-((x + 0.56) ** 2 / 0.18 + (z + 0.32) ** 2 / 0.16));
  // Subtle central saddle wave
  const wave = 0.08 * Math.sin(x * 4.2 + 0.4) * Math.cos(z * 3.8 - 0.2);
  // Gentle quadratic bowl keeps optimizers inside the landscape
  const bowl = 0.28 * (x * x + z * z);
  return globalMin + localDip + peakA + peakB + wave + bowl;
}

function lossGrad(x: number, z: number): Vec2 {
  const e = 0.008;
  return {
    x: (lossFn(x + e, z) - lossFn(x - e, z)) / (2 * e),
    z: (lossFn(x, z + e) - lossFn(x, z - e)) / (2 * e),
  };
}

function precomputePaths(): OptPath[] {
  const startX = -0.58;
  const startZ = -0.64;

  // 1. SGD (oscillates slightly along steep canyon walls)
  const sgdPts = new Float32Array((STEPS_MAX + 1) * 2);
  let sx = startX;
  let sz = startZ;
  sgdPts[0] = sx;
  sgdPts[1] = sz;
  for (let i = 1; i <= STEPS_MAX; i++) {
    const g = lossGrad(sx, sz);
    const jitterX = Math.sin(i * 1.9) * 0.08;
    const jitterZ = Math.cos(i * 2.3) * 0.08;
    sx = Math.max(-0.94, Math.min(0.94, sx - 0.052 * (g.x + jitterX)));
    sz = Math.max(-0.94, Math.min(0.94, sz - 0.052 * (g.z + jitterZ)));
    sgdPts[i * 2] = sx;
    sgdPts[i * 2 + 1] = sz;
  }

  // 2. Momentum (sweeps past the ridge into a smooth curve)
  const momPts = new Float32Array((STEPS_MAX + 1) * 2);
  let mx = startX + 0.06;
  let mz = startZ + 0.02;
  let vx = 0;
  let vz = 0;
  momPts[0] = mx;
  momPts[1] = mz;
  for (let i = 1; i <= STEPS_MAX; i++) {
    const g = lossGrad(mx, mz);
    vx = 0.84 * vx - 0.015 * g.x;
    vz = 0.84 * vz - 0.015 * g.z;
    mx = Math.max(-0.94, Math.min(0.94, mx + vx));
    mz = Math.max(-0.94, Math.min(0.94, mz + vz));
    momPts[i * 2] = mx;
    momPts[i * 2 + 1] = mz;
  }

  // 3. AdamW (glides straight into the global basin minimum)
  const adamPts = new Float32Array((STEPS_MAX + 1) * 2);
  let ax = startX - 0.02;
  let az = startZ + 0.08;
  let m1x = 0,
    m1z = 0,
    v2x = 0,
    v2z = 0;
  const b1 = 0.88,
    b2 = 0.96,
    eps = 1e-6;
  adamPts[0] = ax;
  adamPts[1] = az;
  for (let i = 1; i <= STEPS_MAX; i++) {
    const g = lossGrad(ax, az);
    m1x = b1 * m1x + (1 - b1) * g.x;
    m1z = b1 * m1z + (1 - b1) * g.z;
    v2x = b2 * v2x + (1 - b2) * g.x * g.x;
    v2z = b2 * v2z + (1 - b2) * g.z * g.z;
    const mhX = m1x / (1 - b1 ** i);
    const mhZ = m1z / (1 - b1 ** i);
    const vhX = v2x / (1 - b2 ** i);
    const vhZ = v2z / (1 - b2 ** i);
    ax = Math.max(-0.94, Math.min(0.94, ax - (0.024 * mhX) / (Math.sqrt(vhX) + eps)));
    az = Math.max(-0.94, Math.min(0.94, az - (0.024 * mhZ) / (Math.sqrt(vhZ) + eps)));
    adamPts[i * 2] = ax;
    adamPts[i * 2 + 1] = az;
  }

  return [
    { name: "SGD", color: "#e86f46", glow: "rgba(232,111,70,0.45)", pts: sgdPts, count: STEPS_MAX + 1 },
    { name: "Momentum", color: "#f2c66d", glow: "rgba(242,198,109,0.42)", pts: momPts, count: STEPS_MAX + 1 },
    { name: "AdamW", color: "#a6f7d2", glow: "rgba(166,247,210,0.52)", pts: adamPts, count: STEPS_MAX + 1 },
  ];
}

const OPT_PATHS = precomputePaths();

// Precomputed height grid & analytical normals (allocated once)
const heights = new Float32Array(VERT_COUNT);
const nxArr = new Float32Array(VERT_COUNT);
const nyArr = new Float32Array(VERT_COUNT);
const nzArr = new Float32Array(VERT_COUNT);
let hMin = Infinity;
let hMax = -Infinity;

for (let j = 0; j < ROW; j++) {
  const z = (j / GRID) * 2 - 1;
  for (let i = 0; i < ROW; i++) {
    const x = (i / GRID) * 2 - 1;
    const idx = j * ROW + i;
    const y = lossFn(x, z);
    heights[idx] = y;
    if (y < hMin) hMin = y;
    if (y > hMax) hMax = y;
    const g = lossGrad(x, z);
    // Surface normal pointing upward from y = lossFn(x, z)
    const inv = 1 / Math.hypot(-g.x * 0.72, 1, -g.z * 0.72);
    nxArr[idx] = -g.x * 0.72 * inv;
    nyArr[idx] = 1 * inv;
    nzArr[idx] = -g.z * 0.72 * inv;
  }
}

// Preallocated projection + depth-sort buffers (zero GC per frame)
const scrX = new Float32Array(VERT_COUNT);
const scrY = new Float32Array(VERT_COUNT);
const scrZ = new Float32Array(VERT_COUNT);
const quadOrder = new Int32Array(QUAD_COUNT);
const quadDepth = new Float32Array(QUAD_COUNT);
for (let q = 0; q < QUAD_COUNT; q++) quadOrder[q] = q;

function lerpRamp(ramp: [number, number, number][], t: number): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (ramp.length - 1);
  const idx = Math.min(ramp.length - 2, Math.floor(scaled));
  const f = scaled - idx;
  const a = ramp[idx];
  const b = ramp[idx + 1];
  return [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ];
}

function readTheme(canvas: HTMLCanvasElement, isDarkOverride?: boolean): ThemeCfg {
  const isDark =
    isDarkOverride !== undefined
      ? isDarkOverride
      : document.documentElement.classList.contains("dark");
  const cs = getComputedStyle(canvas);
  const mono = cs.fontFamily || "ui-monospace, monospace";
  if (isDark) {
    return {
      isDark: true,
      ink: "rgba(244,245,243,0.92)",
      muted: "rgba(244,245,243,0.48)",
      ground: "#0e100f",
      grid: "rgba(118,224,178,0.16)",
      contour: "rgba(232,252,243,0.22)",
      font: `500 12px ${mono}`,
      mono,
      ramp: [
        [7, 36, 28],     // deep obsidian trench (global min)
        [13, 74, 53],    // mineral emerald valley
        [21, 122, 86],   // lush jade slope
        [64, 168, 122],  // sunlit mint shoulder
        [192, 206, 162], // warm sage ridge
        [244, 219, 162], // golden peak highlight
      ],
    };
  }
  return {
    isDark: false,
    ink: "rgba(20,24,22,0.88)",
    muted: "rgba(20,24,22,0.48)",
    ground: "#f6f6f3",
    grid: "rgba(17,128,88,0.18)",
    contour: "rgba(255,255,255,0.48)",
    font: `500 12px ${mono}`,
    mono,
    ramp: [
      [11, 74, 54],    // deep jade basin
      [19, 118, 84],   // emerald slope
      [54, 160, 120],  // vibrant sage
      [130, 188, 156], // soft mineral mint
      [212, 214, 194], // warm stone shoulder
      [238, 224, 190], // sunlit parchment peak
    ],
  };
}

function makeProjector(yaw: number, pitch: number, cx: number, cy: number, scale: number) {
  const cyaw = Math.cos(yaw);
  const syaw = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const camDist = 4.3;

  return (x: number, y: number, z: number) => {
    const rx = x * cyaw - z * syaw;
    const rz0 = x * syaw + z * cyaw;
    const ry = y * cp - rz0 * sp;
    const rz = y * sp + rz0 * cp + camDist;
    const persp = camDist / Math.max(1.2, rz);
    return {
      x: cx + rx * scale * persp,
      y: cy - ry * scale * persp,
      z: rz,
      p: persp,
    };
  };
}

// Compute contour crossing segment inside one quad for a single iso-level
function drawContourInQuad(
  ctx: CanvasRenderingContext2D,
  level: number,
  h00: number,
  h10: number,
  h11: number,
  h01: number,
  x00: number,
  y00: number,
  x10: number,
  y10: number,
  x11: number,
  y11: number,
  x01: number,
  y01: number,
) {
  const hits: [number, number][] = [];
  const edge = (ha: number, hb: number, xa: number, ya: number, xb: number, yb: number) => {
    if ((ha < level && hb >= level) || (hb < level && ha >= level)) {
      const t = (level - ha) / (hb - ha);
      hits.push([xa + (xb - xa) * t, ya + (yb - ya) * t]);
    }
  };
  edge(h00, h10, x00, y00, x10, y10);
  edge(h10, h11, x10, y10, x11, y11);
  edge(h11, h01, x11, y11, x01, y01);
  edge(h01, h00, x01, y01, x00, y00);
  if (hits.length >= 2) {
    ctx.moveTo(hits[0][0], hits[0][1]);
    ctx.lineTo(hits[1][0], hits[1][1]);
  }
  if (hits.length === 4) {
    ctx.moveTo(hits[2][0], hits[2][1]);
    ctx.lineTo(hits[3][0], hits[3][1]);
  }
}

function drawFrame(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  cfg: ThemeCfg,
  yaw: number,
  pitch: number,
  simMs: number,
) {
  const s = canvas.width / VB_W;
  if (!(s > 0)) return;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.clearRect(0, 0, VB_W, VB_H);

  const proj = makeProjector(yaw, pitch, VB_W * 0.5, VB_H * 0.53, 218);
  const yScale = 0.72;
  const baseY = -0.86;

  // Soft studio ambient cast shadow under sculpture
  const gradShadow = ctx.createRadialGradient(VB_W * 0.5, VB_H * 0.78, 22, VB_W * 0.5, VB_H * 0.78, 260);
  gradShadow.addColorStop(0, cfg.isDark ? "rgba(18,128,88,0.22)" : "rgba(12,72,50,0.14)");
  gradShadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradShadow;
  ctx.fillRect(0, VB_H * 0.52, VB_W, VB_H * 0.48);

  // Subtle projected base slab + gradient vector field ∇L(θ)
  const b0 = proj(-1, baseY, -1);
  const b1 = proj(1, baseY, -1);
  const b2 = proj(1, baseY, 1);
  const b3 = proj(-1, baseY, 1);

  ctx.beginPath();
  ctx.moveTo(b0.x, b0.y);
  ctx.lineTo(b1.x, b1.y);
  ctx.lineTo(b2.x, b2.y);
  ctx.lineTo(b3.x, b3.y);
  ctx.closePath();
  ctx.fillStyle = cfg.isDark ? "rgba(16,38,31,0.34)" : "rgba(16,96,68,0.05)";
  ctx.fill();
  ctx.strokeStyle = cfg.grid;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Gradient vector field ticks on base slab
  ctx.strokeStyle = cfg.isDark ? "rgba(130,224,184,0.24)" : "rgba(17,112,76,0.24)";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let gz = -4; gz <= 4; gz++) {
    for (let gx = -4; gx <= 4; gx++) {
      const x = gx * 0.21;
      const z = gz * 0.21;
      const g = lossGrad(x, z);
      const mag = Math.hypot(g.x, g.z);
      const len = Math.min(0.085, mag * 0.065);
      if (len < 0.008) continue;
      const dx = (-g.x / mag) * len;
      const dz = (-g.z / mag) * len;
      const p0 = proj(x, baseY, z);
      const p1 = proj(x + dx, baseY, z + dz);
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
    }
  }
  ctx.stroke();

  // Corner elevation drop struts connecting slab corners to terrain corners
  const corners: [number, number, number][] = [
    [-1, -1, 0],
    [1, -1, GRID],
    [1, 1, GRID * ROW + GRID],
    [-1, 1, GRID * ROW],
  ];
  ctx.setLineDash([2.5, 4]);
  ctx.strokeStyle = cfg.isDark ? "rgba(255,255,255,0.16)" : "rgba(20,24,22,0.16)";
  ctx.beginPath();
  for (const [cx, cz, idx] of corners) {
    const bp = proj(cx, baseY, cz);
    const tp = proj(cx, heights[idx] * yScale, cz);
    ctx.moveTo(bp.x, bp.y);
    ctx.lineTo(tp.x, tp.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Project all terrain vertices once
  for (let j = 0; j < ROW; j++) {
    const z = (j / GRID) * 2 - 1;
    const rowOff = j * ROW;
    for (let i = 0; i < ROW; i++) {
      const x = (i / GRID) * 2 - 1;
      const idx = rowOff + i;
      const p = proj(x, heights[idx] * yScale, z);
      scrX[idx] = p.x;
      scrY[idx] = p.y;
      scrZ[idx] = p.z;
    }
  }

  // Depth-sort quads back-to-front
  for (let j = 0; j < GRID; j++) {
    const r0 = j * ROW;
    const r1 = r0 + ROW;
    for (let i = 0; i < GRID; i++) {
      const q = j * GRID + i;
      quadOrder[q] = q;
      quadDepth[q] = (scrZ[r0 + i] + scrZ[r0 + i + 1] + scrZ[r1 + i + 1] + scrZ[r1 + i]) * 0.25;
    }
  }
  quadOrder.sort((a, b) => quadDepth[b] - quadDepth[a]);

  // Studio key light + rim light directions (normalized)
  const lx = 0.44,
    ly = 0.78,
    lz = -0.44;
  const rx = -0.58,
    ry = 0.42,
    rz = 0.69;
  const vx = 0,
    vy = 0.36,
    vz = 0.93;
  const hSpan = hMax - hMin || 1;

  ctx.lineJoin = "round";
  ctx.beginPath();
  const contourPath = new Path2D();

  for (let qi = 0; qi < QUAD_COUNT; qi++) {
    const q = quadOrder[qi];
    const j = (q / GRID) | 0;
    const i = q - j * GRID;
    const i00 = j * ROW + i;
    const i10 = i00 + 1;
    const i01 = i00 + ROW;
    const i11 = i01 + 1;

    const hAvg = (heights[i00] + heights[i10] + heights[i11] + heights[i01]) * 0.25;
    const t = (hAvg - hMin) / hSpan;

    // Smooth facet normal
    let nx = nxArr[i00] + nxArr[i10] + nxArr[i11] + nxArr[i01];
    let ny = nyArr[i00] + nyArr[i10] + nyArr[i11] + nyArr[i01];
    let nz = nzArr[i00] + nzArr[i10] + nzArr[i11] + nzArr[i01];
    const nLen = Math.hypot(nx, ny, nz) || 1;
    nx /= nLen;
    ny /= nLen;
    nz /= nLen;

    // Diffuse + soft ambient occlusion + Blinn-Phong specular sheen
    const ndl = Math.max(0, nx * lx + ny * ly + nz * lz);
    const rim = Math.max(0, nx * rx + ny * ry + nz * rz);
    const hx = lx + vx,
      hy = ly + vy,
      hz = lz + vz;
    const hLen = Math.hypot(hx, hy, hz) || 1;
    const spec = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hLen), 24);
    const ao = 0.72 + 0.28 * Math.min(1, t * 1.4);
    const lit = (0.36 + 0.64 * ndl + 0.16 * rim) * ao;

    const [cr, cg, cb] = lerpRamp(cfg.ramp, t);
    const r = Math.min(255, Math.round(cr * lit + spec * (cfg.isDark ? 98 : 54)));
    const g = Math.min(255, Math.round(cg * lit + spec * (cfg.isDark ? 112 : 60)));
    const b = Math.min(255, Math.round(cb * lit + spec * (cfg.isDark ? 92 : 48)));

    const x00 = scrX[i00],
      y00 = scrY[i00];
    const x10 = scrX[i10],
      y10 = scrY[i10];
    const x11 = scrX[i11],
      y11 = scrY[i11];
    const x01 = scrX[i01],
      y01 = scrY[i01];

    ctx.beginPath();
    ctx.moveTo(x00, y00);
    ctx.lineTo(x10, y10);
    ctx.lineTo(x11, y11);
    ctx.lineTo(x01, y01);
    ctx.closePath();
    const fill = `rgb(${r},${g},${b})`;
    ctx.fillStyle = fill;
    ctx.fill();
    // Hairline seam match eliminates anti-aliasing gaps between quads
    ctx.strokeStyle = fill;
    ctx.lineWidth = 0.75;
    ctx.stroke();

    // Collect crisp iso-elevation contour lines etched onto the surface
    for (let c = 0; c < CONTOUR_LEVELS.length; c++) {
      const lv = CONTOUR_LEVELS[c];
      const h0 = heights[i00],
        h1 = heights[i10],
        h2 = heights[i11],
        h3 = heights[i01];
      if (Math.min(h0, h1, h2, h3) > lv || Math.max(h0, h1, h2, h3) < lv) continue;
      drawContourInQuad(contourPath as any, lv, h0, h1, h2, h3, x00, y00, x10, y10, x11, y11, x01, y01);
    }
  }

  // Render crisp topographic contours in one single pass
  ctx.strokeStyle = cfg.contour;
  ctx.lineWidth = 0.9;
  ctx.stroke(contourPath);

  // Axis labels cleanly anchored on the base slab edges
  ctx.font = cfg.font;
  ctx.fillStyle = cfg.muted;
  ctx.textAlign = "center";
  const ax1 = proj(0, baseY, 1.18);
  const ax2 = proj(1.18, baseY, 0);
  ctx.fillText("θ₁", ax1.x, ax1.y + 4);
  ctx.fillText("θ₂", ax2.x, ax2.y + 4);

  // Subtle concentric target rings at global minimum basin
  const gx = 0.34;
  const gz = 0.26;
  const gy = lossFn(gx, gz) * yScale + 0.012;
  const gCenter = proj(gx, gy, gz);
  const cycleFrac = (simMs % LOOP_MS) / LOOP_MS;
  const rippleT = (cycleFrac * 2.2) % 1;
  for (let rr = 0; rr < 2; rr++) {
    const ph = (rippleT + rr * 0.5) % 1;
    const rad = 6 + ph * 22;
    ctx.beginPath();
    ctx.ellipse(gCenter.x, gCenter.y, rad, rad * 0.48, 0, 0, Math.PI * 2);
    ctx.strokeStyle = cfg.isDark
      ? `rgba(166,247,210,${(1 - ph) * 0.42})`
      : `rgba(17,128,88,${(1 - ph) * 0.38})`;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }

  // Animate 3 real optimizer trajectories (fade cleanly near loop end)
  const travel = Math.min(1, cycleFrac / 0.72);
  const fadeAlpha = cycleFrac > 0.88 ? Math.max(0, 1 - (cycleFrac - 0.88) / 0.12) : 1;
  const stepF = travel * (STEPS_MAX - 1);
  const stepMax = Math.max(2, Math.floor(stepF));

  ctx.save();
  ctx.globalAlpha = fadeAlpha;
  for (let k = 0; k < OPT_PATHS.length; k++) {
    const opt = OPT_PATHS[k];
    const startIdx = Math.max(0, stepMax - 88);
    ctx.beginPath();
    let headX = 0,
      headY = 0;
    for (let i = startIdx; i <= stepMax; i++) {
      const ox = opt.pts[i * 2];
      const oz = opt.pts[i * 2 + 1];
      const oy = lossFn(ox, oz) * yScale + 0.025;
      const pt = proj(ox, oy, oz);
      if (i === startIdx) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
      if (i === stepMax) {
        headX = pt.x;
        headY = pt.y;
      }
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Soft outer ribbon glow
    ctx.strokeStyle = opt.glow;
    ctx.lineWidth = k === 2 ? 5.2 : 4;
    ctx.stroke();
    // Crisp solid trail core
    ctx.strokeStyle = opt.color;
    ctx.lineWidth = k === 2 ? 2.4 : 1.9;
    ctx.stroke();

    // Glowing optimizer head sphere
    ctx.beginPath();
    ctx.arc(headX, headY, k === 2 ? 5.4 : 4.4, 0, Math.PI * 2);
    ctx.fillStyle = opt.color;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = cfg.isDark ? "#0e100f" : "#ffffff";
    ctx.stroke();
  }
  ctx.restore();
}

export function LossSurface({
  reduceMotion,
  lang,
  themeKey,
}: {
  reduceMotion: boolean;
  lang: number;
  themeKey?: number;
}) {
  const plot = useRef<HTMLCanvasElement>(null);
  const themeRef = useRef<ThemeCfg | null>(null);
  const yawRef = useRef(0.62);
  const pitchRef = useRef(0.56);
  const simRef = useRef(2600);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    yaw: number;
    pitch: number;
  } | null>(null);
  const [paused, setPaused] = useState(
    () =>
      reduceMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const t3 = (en: string, hi: string, mix: string) => [en, hi, mix][lang] || en;

  const paintNow = (refreshTheme = false) => {
    const canvas = plot.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (refreshTheme || !themeRef.current) {
      themeRef.current = readTheme(
        canvas,
        themeKey !== undefined ? themeKey === 0 : undefined,
      );
    }
    drawFrame(canvas, ctx, themeRef.current, yawRef.current, pitchRef.current, simRef.current);
  };

  useLayoutEffect(() => {
    const pref = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (pref.matches || reduceMotion) setPaused(true);
    };
    sync();
    pref.addEventListener("change", sync);
    return () => pref.removeEventListener("change", sync);
  }, [reduceMotion]);

  useLayoutEffect(() => {
    paintNow(true);
  }, [themeKey]);

  useLayoutEffect(() => {
    const canvas = plot.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round((w * VB_H) / VB_W));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      themeRef.current = readTheme(canvas);
      drawFrame(canvas, ctx, themeRef.current, yawRef.current, pitchRef.current, simRef.current);
    };

    resize();
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    if (paused) {
      return () => {
        ro?.disconnect();
      };
    }

    let frame = 0;
    let last = 0;
    let visible = false;
    function tick(now: number) {
      if (now - last >= 24) {
        const dt = last ? Math.min(now - last, 60) : 0;
        if (dt) {
          simRef.current = (simRef.current + dt) % LOOP_MS;
          if (!drag.current) {
            yawRef.current += dt * 0.00018;
          }
          if (!themeRef.current) themeRef.current = readTheme(canvas!);
          drawFrame(canvas!, ctx!, themeRef.current, yawRef.current, pitchRef.current, simRef.current);
        }
        last = now;
      }
      frame = requestAnimationFrame(tick);
    }
    function update() {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    const obs = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    obs.observe(canvas);
    document.addEventListener("visibilitychange", update);
    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      obs.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [paused]);

  const action = paused
    ? t3("Play animation", "चलाएँ", "Chalao")
    : t3("Pause animation", "रोकें", "Roko");

  return (
    <div className="loss-surface">
      <canvas
        ref={plot}
        width={VB_W}
        height={VB_H}
        className="loss-plot"
        tabIndex={0}
        role="img"
        aria-label={t3(
          "Interactive 3D loss landscape with SGD, Momentum, and AdamW optimization paths",
          "SGD, Momentum और AdamW पथों के साथ इंटरैक्टिव 3D लॉस सतह",
          "SGD, Momentum aur AdamW paths ke saath interactive 3D loss surface",
        )}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            yaw: yawRef.current,
            pitch: pitchRef.current,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d?.id !== e.pointerId) return;
          yawRef.current = d.yaw + (e.clientX - d.x) * 0.008;
          pitchRef.current = Math.max(0.24, Math.min(1.12, d.pitch + (e.clientY - d.y) * 0.006));
          paintNow();
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = null;
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") yawRef.current += 0.14;
          else if (e.key === "ArrowLeft") yawRef.current -= 0.14;
          else if (e.key === "ArrowUp") pitchRef.current = Math.min(1.12, pitchRef.current + 0.08);
          else if (e.key === "ArrowDown") pitchRef.current = Math.max(0.24, pitchRef.current - 0.08);
          else return;
          e.preventDefault();
          paintNow();
        }}
      />
      <div className="plot-tools plot-tools-rich">
        <div className="plot-legend" aria-hidden="true">
          <span><i style={{ background: "#e86f46" }} />SGD</span>
          <span><i style={{ background: "#f2c66d" }} />Momentum</span>
          <span><i style={{ background: "#68eab2" }} />AdamW</span>
        </div>
        <span className="plot-drag-hint">
          <MoveHorizontal aria-hidden="true" />
          {t3("Drag to orbit", "घुमाने के लिए खींचें", "Orbit ke liye drag karo")}
        </span>
        <button
          type="button"
          aria-label={action}
          title={action}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      </div>
    </div>
  );
}
