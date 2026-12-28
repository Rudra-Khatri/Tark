import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { playSfx } from "./sfx";

const LAYER_COUNT = 7;
const FLAW_INDEX = 4; // 3rd slab from top (0 = bottom, 6 = top)
const SLAB_SIZE = 2.18;
const SLAB_CORNER = 0.032; // crisp architectural corner, not pillowy silicone
const SLAB_DEPTH = 0.088;
const BEVEL = 0.034; // true 45-degree diamond-cut bevel
const SLAB_GAP = 0.31;

function createArchSquareShape(size: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const h = size / 2;
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h);
  s.quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r);
  s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h);
  s.quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r);
  s.quadraticCurveTo(-h, -h, -h + r, -h);
  return s;
}

// High-precision laser-etched square dot matrix (matches the clean pinpoint dots inside real glass plates)
function createMatrixTexture(
  variant: "emerald" | "terracotta",
  isDark: boolean,
  isFlawPlate: boolean,
): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);

  if (isFlawPlate && variant === "terracotta") {
    // Clean precision recessed perimeter outline inside the misaligned copper plate
    const p1 = 128;
    const p2 = 212;
    ctx.strokeStyle = isDark ? "rgba(255, 212, 178, 0.58)" : "rgba(130, 42, 14, 0.44)";
    ctx.lineWidth = 2.6;
    ctx.strokeRect(p1, p1, size - p1 * 2, size - p1 * 2);
    ctx.strokeStyle = isDark ? "rgba(255, 198, 152, 0.28)" : "rgba(130, 42, 14, 0.22)";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(p2, p2, size - p2 * 2, size - p2 * 2);
  } else {
    // Crisp 24x24 square neural weight dot matrix centered neatly inside the glass
    const cols = 24;
    const margin = 176;
    const span = size - margin * 2;
    const step = span / (cols - 1);
    const dotCol = isDark ? "rgba(198, 246, 224, 0.58)" : "rgba(14, 82, 56, 0.46)";
    const outerCol = isDark ? "rgba(134, 214, 184, 0.26)" : "rgba(14, 82, 56, 0.20)";

    // Delicate inner hairline perimeter frame
    ctx.strokeStyle = outerCol;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(margin - 28, margin - 28, span + 56, span + 56);

    for (let j = 0; j < cols; j++) {
      for (let i = 0; i < cols; i++) {
        const x = margin + i * step;
        const y = margin + j * step;
        const border = i === 0 || j === 0 || i === cols - 1 || j === cols - 1;
        ctx.beginPath();
        ctx.arc(x, y, border ? 3.1 : 2.35, 0, Math.PI * 2);
        ctx.fillStyle = border ? dotCol : isDark ? "rgba(182, 238, 214, 0.42)" : "rgba(14, 82, 56, 0.34)";
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Custom Beer-Lambert + Fresnel optical glass face shader:
// Ultra-clear through center, glossy smoked edge absorption, sharp studio softbox ribbon,
// and real-time rectangular copper caustic bounce on neighboring plates (zero yellow oval blob!).
function createGlassFaceMaterial(opts: {
  baseColor: THREE.Color;
  edgeColor: THREE.Color;
  sheenColor: THREE.Color;
  clearAlpha: number;
  edgeAlpha: number;
  flawBounceSign: number; // +1 on layer below flaw, -1 on layer above flaw, 0 otherwise
  isDark: boolean;
}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uBaseColor: { value: opts.baseColor.clone() },
      uEdgeColor: { value: opts.edgeColor.clone() },
      uSheenColor: { value: opts.sheenColor.clone() },
      uClearAlpha: { value: opts.clearAlpha },
      uEdgeAlpha: { value: opts.edgeAlpha },
      uFlawBlend: { value: 1.0 },
      uFlawOffset: { value: new THREE.Vector2(0.24, 0.18) },
      uFlawBounceSign: { value: opts.flawBounceSign },
      uIsDark: { value: opts.isDark ? 1.0 : 0.0 },
      uHover: { value: 0.0 },
      uSlabHalf: { value: SLAB_SIZE * 0.5 },
      uGlow: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vLocalXZ;
      void main() {
        vLocalXZ = position.xz;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uEdgeColor;
      uniform vec3 uSheenColor;
      uniform float uClearAlpha;
      uniform float uEdgeAlpha;
      uniform float uFlawBlend;
      uniform vec2 uFlawOffset;
      uniform float uFlawBounceSign;
      uniform float uIsDark;
      uniform float uHover;
      uniform float uSlabHalf;
      uniform float uGlow;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec2 vLocalXZ;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        if (dot(N, V) < 0.0) N = -N;
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 3.0);

        // Beer-Lambert perimeter darkening (real thick glass looks deep near edges, clear inside!)
        vec2 q = abs(vLocalXZ) / uSlabHalf;
        float edgeDist = max(q.x, q.y);
        float rimBand = smoothstep(0.68, 0.99, edgeDist);
        float outerLip = smoothstep(0.93, 1.0, edgeDist);

        // Sleek diagonal softbox reflection sweep (zero oval point-light blob!)
        vec3 L1 = normalize(vec3(0.55, 0.72, 0.42));
        vec3 R = reflect(-V, N);
        float stripCoord = dot(R, normalize(vec3(-0.78, 0.12, 0.62)));
        float softbox = smoothstep(0.58, 0.88, 1.0 - abs(stripCoord - 0.18)) * smoothstep(0.2, 0.75, R.y) * (uIsDark > 0.5 ? 0.22 : 0.34);
        float rimSpec = pow(max(0.0, dot(normalize(L1 + V), N)), 18.0) * (uIsDark > 0.5 ? 0.10 : 0.18);

        // Subtle crisp corner/edge sheen
        vec3 col = mix(uBaseColor, uEdgeColor, rimBand * 0.75 + fresnel * 0.35);
        col += uSheenColor * (softbox + rimSpec + outerLip * (uIsDark > 0.5 ? 0.36 : 0.24));

        // Exact rectangular warm copper caustic reflection cast onto neighbors of the flawed layer!
        float bounce = 0.0;
        if (abs(uFlawBounceSign) > 0.5 && uFlawBlend > 0.01) {
          vec2 bp = abs(vLocalXZ - uFlawOffset * 0.88) / (uSlabHalf * 0.96);
          float boxEdge = max(bp.x, bp.y);
          float insideBox = 1.0 - smoothstep(0.86, 1.03, boxEdge);
          float boxBorder = smoothstep(0.66, 0.92, boxEdge) * insideBox;
          bounce = (insideBox * 0.26 + boxBorder * 0.52) * uFlawBlend;
          vec3 copperRefl = uIsDark > 0.5 ? vec3(0.95, 0.50, 0.28) : vec3(0.82, 0.34, 0.14);
          col = mix(col, copperRefl, clamp(bounce * (uIsDark > 0.5 ? 0.78 : 0.52), 0.0, 0.85));
        }

        // Gentle hover + alignment wave shimmer
        col += uSheenColor * (uHover * 0.12 + uGlow * 0.18);

        float alpha = mix(uClearAlpha, uEdgeAlpha, rimBand * 0.82 + fresnel * 0.35);
        alpha = max(alpha, outerLip * (uIsDark > 0.5 ? 0.52 : 0.42));
        alpha = max(alpha, bounce * (uIsDark > 0.5 ? 0.48 : 0.28));
        alpha = clamp(alpha + uHover * 0.08, 0.0, 0.92);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

// Crisp architectural dark-emerald / luminous-copper glass side walls & 45-degree bevel chamfers
function createGlassEdgeMaterial(opts: {
  baseColor: THREE.Color;
  rimColor: THREE.Color;
  alpha: number;
  isDark: boolean;
}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uBaseColor: { value: opts.baseColor.clone() },
      uRimColor: { value: opts.rimColor.clone() },
      uAlpha: { value: opts.alpha },
      uIsDark: { value: opts.isDark ? 1.0 : 0.0 },
      uHover: { value: 0.0 },
      uGlow: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uRimColor;
      uniform float uAlpha;
      uniform float uIsDark;
      uniform float uHover;
      uniform float uGlow;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 Lkey = normalize(vec3(0.62, 0.68, 0.40));
        vec3 Lrim = normalize(vec3(-0.72, 0.38, -0.58));

        float ndl = max(0.0, dot(N, Lkey));
        float ndr = max(0.0, dot(N, Lrim));
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.2);

        // Sharp chamfer catch-light (creates the diamond-cut architectural glass edge!)
        vec3 H1 = normalize(Lkey + V);
        vec3 H2 = normalize(Lrim + V);
        float spec1 = pow(max(0.0, dot(N, H1)), 36.0);
        float spec2 = pow(max(0.0, dot(N, H2)), 24.0);

        // 45-degree bevel faces sit at |N.y| around 0.707 — illuminate them like cut crystal!
        float isBevel = smoothstep(0.18, 0.42, abs(N.y)) * (1.0 - smoothstep(0.88, 0.98, abs(N.y)));

        vec3 col = uBaseColor * (uIsDark > 0.5 ? (0.48 + 0.68 * ndl + 0.35 * ndr) : (0.62 + 0.48 * ndl + 0.25 * ndr));
        col += uRimColor * (isBevel * 0.42 + fresnel * 0.48 + spec1 * 0.95 + spec2 * 0.46);
        col += uRimColor * (uHover * 0.22 + uGlow * 0.28);

        gl_FragColor = vec4(col, clamp(uAlpha + fresnel * 0.14 + isBevel * 0.08, 0.0, 0.98));
      }
    `,
  });
}

export function NeuralStack3D({
  isDark,
  reduceMotion,
  muted,
  lang,
}: {
  isDark: boolean;
  reduceMotion: boolean;
  muted: boolean;
  lang: number;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [aligned, setAligned] = useState(false);
  const [failed, setFailed] = useState(false);
  const alignedRef = useRef(false);
  const pulseRef = useRef(0);
  const darkRef = useRef(isDark);
  const mutedRef = useRef(muted);
  const applyThemeRef = useRef<((dark: boolean) => void) | null>(null);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    darkRef.current = isDark;
    applyThemeRef.current?.(isDark);
  }, [isDark]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFailed(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.className = "ns3d-canvas";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 40);
    camera.position.set(0, 0.12, 8.6);
    camera.lookAt(0, 0, 0);

    const root = new THREE.Group();
    scene.add(root);

    // Crisp 45-degree diamond-cut beveled architectural slab geometry
    const shape = createArchSquareShape(SLAB_SIZE, SLAB_CORNER);
    const slabGeo = new THREE.ExtrudeGeometry(shape, {
      depth: SLAB_DEPTH,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 1, // flat razor-sharp 45° glass chamfer!
      curveSegments: 6,
    });
    slabGeo.center();
    slabGeo.rotateX(-Math.PI / 2);

    const rimGeo = new THREE.EdgesGeometry(slabGeo, 16);
    const etchGeo = new THREE.PlaneGeometry(SLAB_SIZE - 0.08, SLAB_SIZE - 0.08);
    etchGeo.rotateX(-Math.PI / 2);

    const getPalette = (d: boolean) => ({
      emFaceBase: new THREE.Color(d ? 0x0d2820 : 0x2f7d62),
      emFaceEdge: new THREE.Color(d ? 0x1e604c : 0x165a42),
      emSheen: new THREE.Color(d ? 0xb4f2d8 : 0xffffff),
      emSideBase: new THREE.Color(d ? 0x13382c : 0x1f644b),
      emSideRim: new THREE.Color(d ? 0x62d9aa : 0xd8f5ea),
      emLine: new THREE.Color(d ? 0x76e0b8 : 0x175940),

      cuFaceBase: new THREE.Color(d ? 0x7c2d12 : 0xc05528),
      cuFaceEdge: new THREE.Color(d ? 0xe07442 : 0x9e3814),
      cuSheen: new THREE.Color(d ? 0xffcaa4 : 0xffe4d0),
      cuSideBase: new THREE.Color(d ? 0xa6401c : 0xb24a20),
      cuSideRim: new THREE.Color(d ? 0xffc69a : 0xffdfc4),
      cuLine: new THREE.Color(d ? 0xffc99e : 0x8f300f),
    });

    let pal = getPalette(darkRef.current);

    interface LayerItem {
      group: THREE.Group;
      faceMat: THREE.ShaderMaterial;
      edgeMat: THREE.ShaderMaterial;
      rimMat: THREE.LineBasicMaterial;
      etchMat: THREE.MeshBasicMaterial;
      etchEm: THREE.CanvasTexture;
      etchCu: THREE.CanvasTexture;
      baseY: number;
      curX: number;
      curZ: number;
      curY: number;
      curScale: number;
    }

    const layers: LayerItem[] = [];
    const hitMeshes: THREE.Mesh[] = [];

    for (let i = 0; i < LAYER_COUNT; i++) {
      const group = new THREE.Group();
      const baseY = (i - (LAYER_COUNT - 1) / 2) * SLAB_GAP;
      const isFlaw = i === FLAW_INDEX;
      const bounceSign = i === FLAW_INDEX - 1 ? 1 : i === FLAW_INDEX + 1 ? -1 : 0;

      const faceMat = createGlassFaceMaterial({
        baseColor: isFlaw ? pal.cuFaceBase : pal.emFaceBase,
        edgeColor: isFlaw ? pal.cuFaceEdge : pal.emFaceEdge,
        sheenColor: isFlaw ? pal.cuSheen : pal.emSheen,
        clearAlpha: isFlaw ? (darkRef.current ? 0.36 : 0.40) : darkRef.current ? 0.14 : 0.22,
        edgeAlpha: isFlaw ? 0.72 : darkRef.current ? 0.46 : 0.50,
        flawBounceSign: bounceSign,
        isDark: darkRef.current,
      });

      const edgeMat = createGlassEdgeMaterial({
        baseColor: isFlaw ? pal.cuSideBase : pal.emSideBase,
        rimColor: isFlaw ? pal.cuSideRim : pal.emSideRim,
        alpha: isFlaw ? 0.88 : darkRef.current ? 0.78 : 0.82,
        isDark: darkRef.current,
      });

      // ExtrudeGeometry group 0 = top/bottom broad crystal faces; group 1 = side walls + 45° chamfers!
      const slab = new THREE.Mesh(slabGeo, [faceMat, edgeMat]);
      slab.renderOrder = i * 3;
      slab.userData = { layerIdx: i };
      group.add(slab);
      hitMeshes.push(slab);

      // Hairline specular chamfer miter outline (razor crisp, zero blocky wireframe)
      const rimMat = new THREE.LineBasicMaterial({
        color: isFlaw ? pal.cuLine.clone() : pal.emLine.clone(),
        transparent: true,
        opacity: isFlaw ? (darkRef.current ? 0.78 : 0.64) : darkRef.current ? 0.34 : 0.28,
        depthWrite: false,
      });
      const rim = new THREE.LineSegments(rimGeo, rimMat);
      rim.renderOrder = i * 3 + 2;
      group.add(rim);

      // Laser-etched square matrix sitting crisply inside the center of each plate
      const etchEm = createMatrixTexture("emerald", darkRef.current, isFlaw);
      const etchCu = createMatrixTexture("terracotta", darkRef.current, isFlaw);
      const etchMat = new THREE.MeshBasicMaterial({
        map: isFlaw ? etchCu : etchEm,
        transparent: true,
        opacity: isFlaw ? 0.86 : 0.78,
        depthWrite: false,
      });
      const etch = new THREE.Mesh(etchGeo, etchMat);
      etch.renderOrder = i * 3 + 1;
      group.add(etch);

      const startX = isFlaw ? 0.24 : 0;
      const startZ = isFlaw ? 0.16 : 0;
      group.position.set(startX, baseY, startZ);

      root.add(group);
      layers.push({
        group,
        faceMat,
        edgeMat,
        rimMat,
        etchMat,
        etchEm,
        etchCu,
        baseY,
        curX: startX,
        curZ: startZ,
        curY: baseY,
        curScale: 1,
      });
    }

    applyThemeRef.current = (d: boolean) => {
      pal = getPalette(d);
      for (let i = 0; i < LAYER_COUNT; i++) {
        const l = layers[i];
        l.faceMat.uniforms.uIsDark.value = d ? 1.0 : 0.0;
        l.edgeMat.uniforms.uIsDark.value = d ? 1.0 : 0.0;
        l.etchEm.dispose();
        l.etchCu.dispose();
        l.etchEm = createMatrixTexture("emerald", d, i === FLAW_INDEX);
        l.etchCu = createMatrixTexture("terracotta", d, i === FLAW_INDEX);
        const useCu = i === FLAW_INDEX && !alignedRef.current;
        l.etchMat.map = useCu ? l.etchCu : l.etchEm;
        l.etchMat.needsUpdate = true;
      }
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-10, -10);
    let hoverIdx = -1;
    const BASE_YAW = Math.PI / 4; // iconic 45° diamond angle!
    let yaw = BASE_YAW;
    let targetYaw = BASE_YAW;
    let pitch = 0.42;
    let targetPitch = 0.42;
    let drag: { id: number; x: number; y: number; yaw: number; pitch: number; moved: boolean } | null = null;
    let flawBlend = 1.0;

    const updatePointer = (clientX: number, clientY: number) => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      pointer.x = ((clientX - r.left) / r.width) * 2 - 1;
      pointer.y = -((clientY - r.top) / r.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      hoverIdx = hits.length ? (hits[0].object.userData.layerIdx as number) : -1;
      canvas.style.cursor = drag
        ? "grabbing"
        : hoverIdx === FLAW_INDEX
          ? "pointer"
          : "grab";
    };

    const onDown = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        yaw: targetYaw,
        pitch: targetPitch,
        moved: false,
      };
      canvas.style.cursor = "grabbing";
    };

    const onMove = (e: PointerEvent) => {
      if (drag && drag.id === e.pointerId) {
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (Math.hypot(dx, dy) > 5) drag.moved = true;
        targetYaw = drag.yaw + dx * 0.008;
        targetPitch = Math.max(0.18, Math.min(0.92, drag.pitch + dy * 0.006));
        return;
      }
      updatePointer(e.clientX, e.clientY);
    };

    const onUp = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const wasClick = !drag.moved;
      drag = null;
      canvas.style.cursor = hoverIdx === FLAW_INDEX ? "pointer" : "grab";
      if (wasClick) {
        updatePointer(e.clientX, e.clientY);
        if (hoverIdx === FLAW_INDEX) {
          const next = !alignedRef.current;
          alignedRef.current = next;
          setAligned(next);
          pulseRef.current = next ? 1.0 : 0.4;
          playSfx(next ? "correct" : "select", { muted: mutedRef.current });
        }
      }
    };

    const onLeave = () => {
      hoverIdx = -1;
      if (!drag) canvas.style.cursor = "grab";
    };

    const onLost = (e: Event) => {
      e.preventDefault();
      setFailed(true);
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("webglcontextlost", onLost);

    const resize = () => {
      const r = host.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return;
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(host);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let visible = true;
    const obs = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    obs.observe(host);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += dt;

      // Subtle museum sway around the iconic 45° diamond angle when idle (full 360° when dragged!)
      const idleSway = !drag && !reduceMotion ? Math.sin(elapsed * 0.42) * 0.14 : 0;
      yaw += (targetYaw + idleSway - yaw) * Math.min(1, dt * 7.5);
      pitch += (targetPitch - pitch) * Math.min(1, dt * 7.5);

      root.rotation.y = yaw;
      root.rotation.x = pitch;
      if (!reduceMotion) {
        root.position.y = Math.sin(elapsed * 0.78) * 0.055;
      }

      const targetFlaw = alignedRef.current ? 0.0 : 1.0;
      flawBlend += (targetFlaw - flawBlend) * Math.min(1, dt * 6.8);
      pulseRef.current = Math.max(0, pulseRef.current - dt * 1.4);
      const pulseT = pulseRef.current;

      const d = darkRef.current;
      const flawX = 0.24 * flawBlend;
      const flawZ = 0.16 * flawBlend;

      for (let i = 0; i < LAYER_COUNT; i++) {
        const l = layers[i];
        const isFlaw = i === FLAW_INDEX;
        const isHover = hoverIdx === i && !drag;

        const targetX = (isFlaw ? flawX : 0) + (isHover ? 0.12 : 0);
        const targetZ = (isFlaw ? flawZ : 0) + (isHover ? 0.08 : 0);
        const explode = hoverIdx >= 0 ? (i - hoverIdx) * 0.036 : 0;
        const waveY = pulseT > 0 ? Math.sin(elapsed * 15 - i * 0.52) * 0.036 * pulseT : 0;
        const targetY = l.baseY + explode + waveY;
        const targetScale = isHover ? 1.028 : 1.0;

        l.curX += (targetX - l.curX) * Math.min(1, dt * 9);
        l.curZ += (targetZ - l.curZ) * Math.min(1, dt * 9);
        l.curY += (targetY - l.curY) * Math.min(1, dt * 9);
        l.curScale += (targetScale - l.curScale) * Math.min(1, dt * 10);

        l.group.position.set(l.curX, l.curY, l.curZ);
        l.group.scale.setScalar(l.curScale);

        l.faceMat.uniforms.uHover.value +=
          ((isHover ? 1 : 0) - l.faceMat.uniforms.uHover.value) * Math.min(1, dt * 10);
        l.edgeMat.uniforms.uHover.value = l.faceMat.uniforms.uHover.value;
        l.faceMat.uniforms.uGlow.value = pulseT;
        l.edgeMat.uniforms.uGlow.value = pulseT;
        l.faceMat.uniforms.uFlawBlend.value = flawBlend;
        l.faceMat.uniforms.uFlawOffset.value.set(layers[FLAW_INDEX].curX, layers[FLAW_INDEX].curZ);

        if (isFlaw) {
          l.faceMat.uniforms.uBaseColor.value.copy(pal.emFaceBase).lerp(pal.cuFaceBase, flawBlend);
          l.faceMat.uniforms.uEdgeColor.value.copy(pal.emFaceEdge).lerp(pal.cuFaceEdge, flawBlend);
          l.faceMat.uniforms.uSheenColor.value.copy(pal.emSheen).lerp(pal.cuSheen, flawBlend);
          l.faceMat.uniforms.uClearAlpha.value =
            (d ? 0.14 : 0.22) + ((d ? 0.36 : 0.40) - (d ? 0.14 : 0.22)) * flawBlend;
          l.faceMat.uniforms.uEdgeAlpha.value =
            (d ? 0.46 : 0.50) + (0.72 - (d ? 0.46 : 0.50)) * flawBlend;

          l.edgeMat.uniforms.uBaseColor.value.copy(pal.emSideBase).lerp(pal.cuSideBase, flawBlend);
          l.edgeMat.uniforms.uRimColor.value.copy(pal.emSideRim).lerp(pal.cuSideRim, flawBlend);
          l.edgeMat.uniforms.uAlpha.value = (d ? 0.78 : 0.82) + (0.88 - (d ? 0.78 : 0.82)) * flawBlend;

          l.rimMat.color.copy(pal.emLine).lerp(pal.cuLine, flawBlend);
          l.rimMat.opacity =
            (d ? 0.34 : 0.28) + ((d ? 0.78 : 0.64) - (d ? 0.34 : 0.28)) * flawBlend + (isHover ? 0.18 : 0);

          const wantTex = flawBlend > 0.35 ? l.etchCu : l.etchEm;
          if (l.etchMat.map !== wantTex) {
            l.etchMat.map = wantTex;
            l.etchMat.needsUpdate = true;
          }
        } else {
          l.faceMat.uniforms.uBaseColor.value.copy(pal.emFaceBase);
          l.faceMat.uniforms.uEdgeColor.value.copy(pal.emFaceEdge);
          l.faceMat.uniforms.uSheenColor.value.copy(pal.emSheen);
          l.edgeMat.uniforms.uBaseColor.value.copy(pal.emSideBase);
          l.edgeMat.uniforms.uRimColor.value.copy(pal.emSideRim);
          l.rimMat.color.copy(pal.emLine);
          l.rimMat.opacity = isHover ? 0.65 : d ? 0.34 : 0.28;
        }
      }

      renderer.render(scene, camera);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
      ro?.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("webglcontextlost", onLost);
      slabGeo.dispose();
      rimGeo.dispose();
      etchGeo.dispose();
      for (const l of layers) {
        l.faceMat.dispose();
        l.edgeMat.dispose();
        l.rimMat.dispose();
        l.etchMat.dispose();
        l.etchEm.dispose();
        l.etchCu.dispose();
      }
      renderer.dispose();
      if (canvas.parentElement === host) host.removeChild(canvas);
    };
  }, [reduceMotion]);

  const t3 = (en: string, hi: string, mix: string) => [en, hi, mix][lang] || en;

  if (failed) {
    return (
      <>
        <img
          src="/brand/hero-stack-light.webp"
          alt={t3("Stacked glass neural layers", "काँच की न्यूरल परतें", "Glass neural layers")}
          className="hero-sculpture hero-sculpture-light is-still"
          width={683}
          height={840}
        />
        <img
          src="/brand/hero-stack-dark.webp"
          alt={t3("Stacked glass neural layers", "काँच की न्यूरल परतें", "Glass neural layers")}
          className="hero-sculpture hero-sculpture-dark is-still"
          width={714}
          height={736}
        />
      </>
    );
  }

  return (
    <div className="ns3d-wrap">
      <div
        ref={hostRef}
        className="ns3d-stage"
        role="img"
        aria-label={t3(
          "Interactive 3D stack of seven beveled glass neural layers with one misaligned terracotta layer. Drag to orbit or click the terracotta layer to align it.",
          "सात काँच की न्यूरल परतों का इंटरैक्टिव 3D मॉडल। घुमाने के लिए खींचें या अलग परत पर क्लिक करें।",
          "7 glass neural layers ka interactive 3D model. Drag karke ghumao ya terracotta layer par click karo.",
        )}
      />
      <button
        type="button"
        className="ns3d-hint"
        onClick={() => {
          const next = !alignedRef.current;
          alignedRef.current = next;
          setAligned(next);
          pulseRef.current = next ? 1.0 : 0.4;
          playSfx(next ? "correct" : "select", { muted: mutedRef.current });
        }}
      >
        <span>
          {aligned
            ? t3("Aligned · Click to reveal flaw", "सही संरेखित · गलती फिर दिखाएँ", "Aligned · Flaw wapas dikhao")
            : t3("Drag to orbit · Click the copper layer", "घुमाने के लिए खींचें · ताँबे की परत चुनें", "Drag karke ghumao · Copper layer click karo")}
        </span>
      </button>
    </div>
  );
}
