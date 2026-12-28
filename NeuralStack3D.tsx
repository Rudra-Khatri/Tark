import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { playSfx } from "./sfx";

const LAYER_COUNT = 7;
const FLAW_INDEX = 4; // 3rd slab from top (0 = bottom, 6 = top)
const SLAB_SIZE = 2.18;
const SLAB_CORNER = 0.085;
const SLAB_THICK = 0.092;
const SLAB_GAP = 0.34;

function createRoundedSquareShape(size: number, r: number): THREE.Shape {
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

// High-resolution procedural laser-etched neural weight matrix & trace texture
function createEtchTexture(
  variant: "emerald" | "terracotta",
  seed: number,
  isDark: boolean,
): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);

  const ink =
    variant === "terracotta"
      ? isDark
        ? "rgba(255,214,178,0.85)"
        : "rgba(128,42,14,0.68)"
      : isDark
        ? "rgba(176,240,214,0.52)"
        : "rgba(16,84,58,0.44)";

  const dim =
    variant === "terracotta"
      ? isDark
        ? "rgba(255,190,145,0.42)"
        : "rgba(160,64,28,0.34)"
      : isDark
        ? "rgba(140,216,188,0.22)"
        : "rgba(16,84,58,0.20)";

  // Subtle etched inner square frame
  const pad = 118;
  ctx.strokeStyle = dim;
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, pad, size - pad * 2, size - pad * 2);

  // Fine inner matrix grid of neural weights
  const cols = 15;
  const innerPad = 190;
  const span = size - innerPad * 2;
  const step = span / (cols - 1);

  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  // Sparse circuit traces connecting outer pads to inner core
  ctx.strokeStyle = dim;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 14; i++) {
    const a = Math.floor(rand() * cols);
    const b = Math.floor(rand() * cols);
    const c2 = Math.floor(rand() * cols);
    const d2 = Math.floor(rand() * cols);
    ctx.beginPath();
    const x1 = innerPad + a * step;
    const y1 = innerPad + b * step;
    const x2 = innerPad + c2 * step;
    const y2 = innerPad + d2 * step;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1, y2);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Crisp weight dots (varying radius subtly like activation strengths)
  for (let j = 0; j < cols; j++) {
    for (let i = 0; i < cols; i++) {
      const x = innerPad + i * step;
      const y = innerPad + j * step;
      const v = rand();
      const nearCenter = Math.hypot(i - 7, j - 7) < 4.6;
      const r = nearCenter ? 3.2 + v * 4.2 : 2.1 + v * 2.3;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = v > 0.78 ? ink : dim;
      ctx.fill();
      if (v > 0.92 && nearCenter) {
        ctx.beginPath();
        ctx.arc(x, y, r + 7, 0, Math.PI * 2);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  // Subtle corner alignment ticks
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.5;
  const tick = 32;
  for (const [cx, cy, dx, dy] of [
    [pad, pad, 1, 1],
    [size - pad, pad, -1, 1],
    [size - pad, size - pad, -1, -1],
    [pad, size - pad, 1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * tick);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * tick, cy);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Soft radial caustic sheen texture projected onto neighbors of the copper layer
function createCausticTexture(): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 12, s / 2, s / 2, s * 0.48);
  g.addColorStop(0, "rgba(255,168,112,0.52)");
  g.addColorStop(0.45, "rgba(220,104,54,0.22)");
  g.addColorStop(1, "rgba(200,82,36,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Procedural photography softbox studio environment (zero external HDR files)
function createStudioEnv(renderer: THREE.WebGLRenderer, isDark: boolean): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(isDark ? 0x0b100e : 0xdce2de);

  const addPanel = (
    w: number,
    h: number,
    color: number,
    intensity: number,
    pos: [number, number, number],
    look: [number, number, number] = [0, 0, 0],
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.lookAt(...look);
    envScene.add(m);
  };

  // Overhead sleek softbox ribbon (creates crisp diagonal glass highlights!)
  addPanel(10, 2.2, 0xffffff, isDark ? 3.2 : 2.6, [0.4, 6.2, 2.2]);
  addPanel(7, 1.4, 0xdcf7ec, isDark ? 2.1 : 1.7, [-3.4, 4.4, -2.2]);
  // Left emerald-cool rim card
  addPanel(4.5, 8, 0x4cc494, isDark ? 2.2 : 1.2, [-6.5, 0.8, 1.8]);
  // Right warm champagne-copper rim strip
  addPanel(3.4, 7.2, 0xf7b98b, isDark ? 2.4 : 1.3, [6.4, 0.4, 2.6]);
  // Front low fill strip
  addPanel(9, 1.6, 0x99d9bf, isDark ? 1.0 : 1.3, [0, -1.6, 6.5]);

  const rt = pmrem.fromScene(envScene, 0.032);
  pmrem.dispose();
  envScene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return rt;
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
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.18 : 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.className = "ns3d-canvas";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    camera.position.set(0, 0.18, 7.6);
    camera.lookAt(0, 0, 0);

    // Studio environment
    let envRT = createStudioEnv(renderer, darkRef.current);
    scene.environment = envRT.texture;

    // Lights
    const hemi = new THREE.HemisphereLight(0xdff7ec, 0x10201a, darkRef.current ? 0.65 : 1.15);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, darkRef.current ? 1.9 : 2.1);
    key.position.set(4.5, 7.2, 5.5);
    scene.add(key);

    const rimLeft = new THREE.DirectionalLight(0x52d19e, darkRef.current ? 1.5 : 0.7);
    rimLeft.position.set(-5.8, 1.4, -2.5);
    scene.add(rimLeft);

    const copperLight = new THREE.PointLight(0xff8c52, darkRef.current ? 2.8 : 1.1, 3.6, 1.6);
    scene.add(copperLight);

    // Root pivot (centered isometric three-quarter framing)
    const root = new THREE.Group();
    scene.add(root);

    // Shared beveled diamond-cut glass slab geometry
    const shape = createRoundedSquareShape(SLAB_SIZE, SLAB_CORNER);
    const slabGeo = new THREE.ExtrudeGeometry(shape, {
      depth: SLAB_THICK,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.026,
      bevelSegments: 4,
      curveSegments: 8,
    });
    slabGeo.center();
    slabGeo.rotateX(-Math.PI / 2);

    // Subtle thin chamfer edge outline for ultra-crisp optical precision
    const rimGeo = new THREE.EdgesGeometry(slabGeo, 28);
    const etchGeo = new THREE.PlaneGeometry(SLAB_SIZE - 0.12, SLAB_SIZE - 0.12);
    etchGeo.rotateX(-Math.PI / 2);
    const causticGeo = new THREE.PlaneGeometry(SLAB_SIZE * 0.94, SLAB_SIZE * 0.94);
    causticGeo.rotateX(-Math.PI / 2);
    const causticTex = createCausticTexture();

    const emeraldMatBase = (d: boolean) => ({
      color: new THREE.Color(d ? 0x1d5b49 : 0x2c7a5f),
      emissive: new THREE.Color(d ? 0x07231a : 0x082a1e),
      emissiveIntensity: d ? 0.55 : 0.12,
      roughness: 0.11,
      metalness: d ? 0.16 : 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 1.0,
      transparent: true,
      opacity: d ? 0.58 : 0.52,
      depthWrite: false,
      envMapIntensity: d ? 1.85 : 1.45,
    });

    const copperMatBase = (d: boolean) => ({
      color: new THREE.Color(d ? 0xc85c2e : 0xc65a2c),
      emissive: new THREE.Color(d ? 0x8a2e0c : 0x621e06),
      emissiveIntensity: d ? 0.72 : 0.24,
      roughness: 0.1,
      metalness: d ? 0.22 : 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
      transparent: true,
      opacity: d ? 0.78 : 0.72,
      depthWrite: false,
      envMapIntensity: d ? 2.1 : 1.6,
    });

    interface LayerItem {
      group: THREE.Group;
      slab: THREE.Mesh;
      mat: THREE.MeshPhysicalMaterial;
      rimMat: THREE.LineBasicMaterial;
      etchMat: THREE.MeshBasicMaterial;
      etchEm: THREE.CanvasTexture;
      etchCu: THREE.CanvasTexture;
      baseY: number;
      curX: number;
      curZ: number;
      curY: number;
      curScale: number;
      caustic?: THREE.MeshBasicMaterial;
    }

    const layers: LayerItem[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    const emeraldColor = new THREE.Color();
    const copperColor = new THREE.Color();
    const emeraldEm = new THREE.Color();
    const copperEm = new THREE.Color();
    const rimEmColor = new THREE.Color();
    const rimCuColor = new THREE.Color();

    const syncColors = (d: boolean) => {
      emeraldColor.set(d ? 0x1d5b49 : 0x2c7a5f);
      copperColor.set(d ? 0xc85c2e : 0xc65a2c);
      emeraldEm.set(d ? 0x07231a : 0x082a1e);
      copperEm.set(d ? 0x8a2e0c : 0x621e06);
      rimEmColor.set(d ? 0x73e0b3 : 0x1c694c);
      rimCuColor.set(d ? 0xffbf94 : 0x9c3a14);
    };
    syncColors(darkRef.current);

    for (let i = 0; i < LAYER_COUNT; i++) {
      const group = new THREE.Group();
      const baseY = (i - (LAYER_COUNT - 1) / 2) * SLAB_GAP;
      group.position.y = baseY;

      const isFlaw = i === FLAW_INDEX;
      const mat = new THREE.MeshPhysicalMaterial(
        isFlaw ? copperMatBase(darkRef.current) : emeraldMatBase(darkRef.current),
      );
      const slab = new THREE.Mesh(slabGeo, mat);
      slab.renderOrder = i * 4;
      slab.userData = { layerIdx: i };
      group.add(slab);
      hitMeshes.push(slab);

      const rimMat = new THREE.LineBasicMaterial({
        color: isFlaw ? rimCuColor.clone() : rimEmColor.clone(),
        transparent: true,
        opacity: isFlaw ? 0.56 : 0.24,
        depthWrite: false,
      });
      const rim = new THREE.LineSegments(rimGeo, rimMat);
      rim.renderOrder = i * 4 + 1;
      group.add(rim);

      const etchEm = createEtchTexture("emerald", i + 1, darkRef.current);
      const etchCu = createEtchTexture("terracotta", i + 1, darkRef.current);
      const etchMat = new THREE.MeshBasicMaterial({
        map: isFlaw ? etchCu : etchEm,
        transparent: true,
        opacity: isFlaw ? 0.92 : 0.72,
        depthWrite: false,
      });
      const etch = new THREE.Mesh(etchGeo, etchMat);
      etch.renderOrder = i * 4 + 2;
      group.add(etch);

      // Subtle copper caustic reflection disc cast onto adjacent slabs (layer 3 & 5)
      let caustic: THREE.MeshBasicMaterial | undefined;
      if (i === FLAW_INDEX - 1 || i === FLAW_INDEX + 1) {
        caustic = new THREE.MeshBasicMaterial({
          map: causticTex,
          transparent: true,
          opacity: darkRef.current ? 0.62 : 0.34,
          blending: darkRef.current ? THREE.AdditiveBlending : THREE.NormalBlending,
          depthWrite: false,
        });
        const cm = new THREE.Mesh(causticGeo, caustic);
        cm.position.y = i < FLAW_INDEX ? SLAB_THICK * 0.5 + 0.03 : -SLAB_THICK * 0.5 - 0.03;
        cm.renderOrder = i * 4 + 3;
        group.add(cm);
      }

      const startX = isFlaw ? 0.26 : 0;
      const startZ = isFlaw ? 0.2 : 0;
      group.position.x = startX;
      group.position.z = startZ;

      root.add(group);
      layers.push({
        group,
        slab,
        mat,
        rimMat,
        etchMat,
        etchEm,
        etchCu,
        baseY,
        curX: startX,
        curZ: startZ,
        curY: baseY,
        curScale: 1,
        caustic,
      });
    }

    // Smooth camera/stack theme swap
    applyThemeRef.current = (d: boolean) => {
      syncColors(d);
      const nextRT = createStudioEnv(renderer, d);
      scene.environment = nextRT.texture;
      envRT.dispose();
      envRT = nextRT;
      renderer.toneMappingExposure = d ? 1.18 : 1.08;
      hemi.intensity = d ? 0.65 : 1.15;
      key.intensity = d ? 1.9 : 2.1;
      rimLeft.intensity = d ? 1.5 : 0.7;
      for (let i = 0; i < LAYER_COUNT; i++) {
        const l = layers[i];
        const useCopper = i === FLAW_INDEX && !alignedRef.current;
        l.mat.color.copy(useCopper ? copperColor : emeraldColor);
        l.mat.emissive.copy(useCopper ? copperEm : emeraldEm);
        l.mat.opacity = useCopper ? (d ? 0.78 : 0.72) : d ? 0.58 : 0.52;
        l.mat.envMapIntensity = useCopper ? (d ? 2.1 : 1.6) : d ? 1.85 : 1.45;
        l.rimMat.color.copy(useCopper ? rimCuColor : rimEmColor);
        l.etchMat.map = useCopper ? l.etchCu : l.etchEm;
        l.etchMat.needsUpdate = true;
        if (l.caustic) {
          l.caustic.blending = d ? THREE.AdditiveBlending : THREE.NormalBlending;
          l.caustic.needsUpdate = true;
        }
      }
    };

    // Orbit + spring hover/click state
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-10, -10);
    let hoverIdx = -1;
    let yaw = 0.785; // crisp 45° isometric
    let targetYaw = 0.785;
    let pitch = 0.44;
    let targetPitch = 0.44;
    let drag: { id: number; x: number; y: number; yaw: number; pitch: number; moved: boolean } | null = null;
    let flawBlend = 1; // 1 = misaligned terracotta, 0 = aligned emerald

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
        targetYaw = drag.yaw + dx * 0.0085;
        targetPitch = Math.max(0.14, Math.min(0.92, drag.pitch + dy * 0.006));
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
          const nextAligned = !alignedRef.current;
          alignedRef.current = nextAligned;
          setAligned(nextAligned);
          pulseRef.current = nextAligned ? 1.0 : 0.4;
          playSfx(nextAligned ? "correct" : "select", { muted: mutedRef.current });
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

      if (!drag && !reduceMotion) {
        targetYaw += dt * 0.11; // calm museum turntable rotation
      }
      yaw += (targetYaw - yaw) * Math.min(1, dt * 8);
      pitch += (targetPitch - pitch) * Math.min(1, dt * 8);

      root.rotation.y = yaw;
      root.rotation.x = pitch;
      if (!reduceMotion) {
        root.position.y = Math.sin(elapsed * 0.85) * 0.06;
      }

      const targetFlaw = alignedRef.current ? 0 : 1;
      flawBlend += (targetFlaw - flawBlend) * Math.min(1, dt * 6.5);
      pulseRef.current = Math.max(0, pulseRef.current - dt * 1.45);
      const pulseT = pulseRef.current;

      const d = darkRef.current;
      for (let i = 0; i < LAYER_COUNT; i++) {
        const l = layers[i];
        const isFlaw = i === FLAW_INDEX;
        const isHover = hoverIdx === i && !drag;

        const targetX = (isFlaw ? 0.28 * flawBlend : 0) + (isHover ? 0.14 : 0);
        const targetZ = (isFlaw ? 0.22 * flawBlend : 0) + (isHover ? 0.1 : 0);
        const explode = hoverIdx >= 0 ? (i - hoverIdx) * 0.032 : 0;
        const waveY = pulseT > 0 ? Math.sin(elapsed * 16 - i * 0.55) * 0.04 * pulseT : 0;
        const targetY = l.baseY + explode + waveY;
        const targetScale = isHover ? 1.032 : 1.0;

        l.curX += (targetX - l.curX) * Math.min(1, dt * 9);
        l.curZ += (targetZ - l.curZ) * Math.min(1, dt * 9);
        l.curY += (targetY - l.curY) * Math.min(1, dt * 9);
        l.curScale += (targetScale - l.curScale) * Math.min(1, dt * 10);

        l.group.position.set(l.curX, l.curY, l.curZ);
        l.group.scale.setScalar(l.curScale);

        if (isFlaw) {
          l.mat.color.copy(emeraldColor).lerp(copperColor, flawBlend);
          l.mat.emissive.copy(emeraldEm).lerp(copperEm, flawBlend);
          l.mat.opacity =
            (d ? 0.58 : 0.52) + ((d ? 0.78 : 0.72) - (d ? 0.58 : 0.52)) * flawBlend;
          l.mat.emissiveIntensity =
            (d ? 0.55 : 0.12) +
            ((d ? 0.74 : 0.26) - (d ? 0.55 : 0.12)) * flawBlend +
            (isHover ? 0.22 : 0);
          l.rimMat.color.copy(rimEmColor).lerp(rimCuColor, flawBlend);
          l.rimMat.opacity = 0.24 + 0.36 * flawBlend + (isHover ? 0.18 : 0);
          const wantCopperEtch = flawBlend > 0.35;
          const wantTex = wantCopperEtch ? l.etchCu : l.etchEm;
          if (l.etchMat.map !== wantTex) {
            l.etchMat.map = wantTex;
            l.etchMat.needsUpdate = true;
          }
          copperLight.position.set(l.curX, l.curY, l.curZ);
          copperLight.intensity = (d ? 2.8 : 1.1) * flawBlend;
        } else {
          l.rimMat.opacity = isHover ? 0.56 : 0.24;
          l.mat.emissiveIntensity = (d ? 0.55 : 0.12) + (isHover ? 0.18 : 0) + pulseT * 0.25;
        }

        if (l.caustic) {
          l.caustic.opacity = (d ? 0.62 : 0.34) * flawBlend;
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
      envRT.dispose();
      slabGeo.dispose();
      rimGeo.dispose();
      etchGeo.dispose();
      causticGeo.dispose();
      causticTex.dispose();
      for (const l of layers) {
        l.mat.dispose();
        l.rimMat.dispose();
        l.etchMat.dispose();
        l.etchEm.dispose();
        l.etchCu.dispose();
        l.caustic?.dispose();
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
          "Interactive 3D stack of seven glass neural layers with one misaligned terracotta layer. Drag to orbit or click the terracotta layer to align it.",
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
