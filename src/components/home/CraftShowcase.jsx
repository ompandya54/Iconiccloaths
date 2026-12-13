'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Fabric weight shown in the first callout. Override per-product with the `gsm` prop. */
export const DEFAULT_GSM = 260;

const MODEL_URL = '/models/black-fullsleeve-tee.glb';

const STAGES = ['Silhouette', 'Weight', 'Hand-feel', 'Form'];
/** Timeline time (0 → 1) at which each stage begins. */
const STAGE_AT = [0, 0.18, 0.42, 0.79];

/** Muted gold: active indicators and small accents only. */
const GOLD = '#C9A84C';
const MUTED = '#5b5d69';

/*
 * Camera choreography, in timeline time (0 → 1 maps to the section's scroll range).
 * lx/ly/lz: point on the garment (model space) the camera aims at.
 * dist: multiple of the framing distance (hero framing when wide = 1, tight fit when wide = 0).
 * elev: camera elevation in radians (positive looks down onto the collar).
 * wide: 1 = composed hero shot (offset, platform room), 0 = close-up framing.
 * halo: visibility of the ring, platform and contact shadow.
 * key / rim / spot: multipliers for key light, champagne rim lights and the backdrop spotlight.
 */
const SHOT_FULL = { rotY: 0, dist: 1, lx: 0, ly: 0, lz: 0, elev: 0, idle: 1, wide: 1, halo: 1, key: 1, rim: 1, spot: 1 };
const SHOT_CHEST = { rotY: -0.68, dist: 0.46, lx: 0.02, ly: 0.1, lz: 0.08, elev: 0.06, idle: 0, wide: 0, halo: 0, key: 1.0, rim: 0.5, spot: 0.55 };
const SHOT_BACK = { rotY: -Math.PI, dist: 0.62, lx: 0.0, ly: 0.04, lz: -0.04, elev: 0.04, idle: 0, wide: 0, halo: 0.2, key: 0.8, rim: 1.1, spot: 0.85 };
const SHOT_COLLAR = { rotY: -4.35, dist: 0.34, lx: 0.0, ly: 0.28, lz: 0.03, elev: 0.26, idle: 0, wide: 0, halo: 0, key: 0.95, rim: 0.7, spot: 0.5 };
const SHOT_CUFF = { rotY: -5.45, dist: 0.34, lx: 0.48, ly: -0.17, lz: 0.04, elev: 0.08, idle: 0, wide: 0, halo: 0, key: 1.0, rim: 0.8, spot: 0.5 };
const SHOT_FINALE = { ...SHOT_FULL, rotY: -Math.PI * 2 };

/* Close-up labels shown in the macro reticle. */
const MACROS = [
  { label: 'Jersey knit', detail: 'Chest · ×4' },
  { label: 'Rib collar', detail: '1×1 rib' },
  { label: 'Rib cuff', detail: 'Double-stitched' },
];

const RING_TICKS = 72;
const RING_BOX = 1000; // px; the ring and spotlight are drawn at this size and scaled on the GPU.

export default function CraftShowcase({ gsm = DEFAULT_GSM }) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const canvasHostRef = useRef(null);
  const ringRef = useRef(null);
  const ringArcRef = useRef(null);
  const spotRef = useRef(null);
  const reticleRef = useRef(null);
  const degRef = useRef(null);
  const [loadState, setLoadState] = useState({ status: 'loading', progress: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  // prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const host = canvasHostRef.current;
    if (!section || !host) return undefined;

    gsap.registerPlugin(ScrollTrigger);

    let disposed = false;
    let rafId = 0;
    let inView = false;
    let renderer = null;
    let pmrem = null;
    let envTexture = null;
    let scene = null;
    let camera = null;
    let pivot = null;
    let platform = null;
    let platformMats = null;
    let ribbons = null;
    let ribbonMat = null;
    let ribbonKey = '';
    let lights = null;
    let THREE = null;
    let fitDist = 3; // distance that frames the whole shirt (close-up reference)
    let heroDist = 3; // composed hero distance (leaves room for text and platform)
    let heroX = 0; // hero horizontal offset, fraction of visible width
    let isMobile = false; // stacked layout: text above/below the garment
    let vw = 1;
    let vh = 1;
    let resizeObserver = null;
    let bodyObserver = null;
    let intersection = null;
    let refreshTimer = 0;
    let lenisOff = null;
    let lenisPoll = 0;
    let lastDeg = -1;

    // Animated values; GSAP writes them, the render loop reads them.
    const shot = { ...SHOT_FULL };
    // Fades the staging (ring, spotlight, platform) in once the garment is ready.
    const reveal = { v: 0 };

    /* ---------------- scroll choreography (DOM + 3D) ---------------- */
    const ctx = gsap.context(() => {
      if (reducedMotion) return;
      const q = gsap.utils.selector(section);
      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
        },
      });

      // 0–18 %: centred intro (hold). Intro title leaves as the turn begins.
      tl.to(q('[data-cs="scroll-hint"]'), { autoAlpha: 0, y: 8, duration: 0.04 }, 0.03);
      tl.to(q('[data-cs="intro"]'), { autoAlpha: 0, y: -28, duration: 0.06 }, 0.15);

      // 18–42 %: rotate + zoom to chest cotton weave, GSM callout
      tl.to(shot, { ...SHOT_CHEST, duration: 0.22 }, 0.18);
      tl.fromTo(
        q('[data-cs="gsm"]'),
        { autoAlpha: 0, y: 26 },
        { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power3.out' },
        0.24
      );
      tl.fromTo(
        q('[data-cs="gsm-line"]'),
        { scaleX: 0, scaleY: 0 },
        { scaleX: 1, scaleY: 1, duration: 0.05, ease: 'power2.out' },
        0.28
      );
      tl.to(q('[data-cs="gsm"]'), { autoAlpha: 0, y: -22, duration: 0.05 }, 0.39);

      // 42–78 %: 180° back view (ICONIC spine print), then sweep to collar & ribbed cuff; cotton callouts
      tl.to(shot, { ...SHOT_BACK, duration: 0.14 }, 0.41);
      tl.to(shot, { ...SHOT_COLLAR, duration: 0.12 }, 0.56);
      tl.to(shot, { ...SHOT_CUFF, duration: 0.11 }, 0.68);
      tl.fromTo(
        q('[data-cs="cotton"]'),
        { autoAlpha: 0, y: 26 },
        { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power3.out' },
        0.49
      );
      tl.fromTo(
        q('[data-cs="pill"]'),
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.04, stagger: 0.03, ease: 'power3.out' },
        0.54
      );
      tl.to(q('[data-cs="cotton"]'), { autoAlpha: 0, y: -22, duration: 0.05 }, 0.76);

      // Macro reticle on the fabric close-ups (chest weave, collar rib, cuff rib).
      const reticle = q('[data-cs="reticle"]');
      [
        [0.3, 0.385],
        [0.62, 0.675],
        [0.72, 0.775],
      ].forEach(([inAt, outAt], i) => {
        const label = q(`[data-cs-macro="${i}"]`);
        tl.to(reticle, { autoAlpha: 1, scale: 1, duration: 0.025, ease: 'power2.out' }, inAt);
        tl.to(label, { autoAlpha: 1, duration: 0.02, ease: 'none' }, inAt + 0.01);
        tl.to(label, { autoAlpha: 0, duration: 0.015, ease: 'none' }, outAt - 0.015);
        tl.to(reticle, { autoAlpha: 0, scale: 0.92, duration: 0.02, ease: 'power2.in' }, outAt);
      });

      // 78–100 %: finish full 360° turn, zoom out, straighten, re-centre
      tl.to(shot, { ...SHOT_FINALE, duration: 0.17 }, 0.79);
      tl.fromTo(
        q('[data-cs="outro"]'),
        { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power3.out' },
        0.89
      );

      // overall progress hairline
      tl.fromTo(q('[data-cs="progress"]'), { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'none' }, 0);

      // stage indicators: desktop rail (label + gold dash) and compact segmented bar
      STAGE_AT.forEach((at, i) => {
        const next = STAGE_AT[i + 1] ?? 1;
        tl.fromTo(q(`[data-cs-seg="${i}"]`), { scaleX: 0 }, { scaleX: 1, duration: next - at, ease: 'none' }, at);
        if (i === 0) return;
        tl.to(q(`[data-cs-stage="${i}"]`), { color: GOLD, duration: 0.02, ease: 'none' }, at);
        tl.to(q(`[data-cs-stage="${i - 1}"]`), { color: MUTED, duration: 0.02, ease: 'none' }, at);
        tl.to(q(`[data-cs-dash="${i}"]`), { scaleX: 1, duration: 0.025, ease: 'power2.out' }, at);
        tl.to(q(`[data-cs-dash="${i - 1}"]`), { scaleX: 0, duration: 0.02, ease: 'power2.in' }, at);
        tl.to(q(`[data-cs-mlabel="${i - 1}"]`), { autoAlpha: 0, y: -6, duration: 0.02 }, at);
        tl.fromTo(q(`[data-cs-mlabel="${i}"]`), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.02 }, at);
      });

      tl.set({}, {}, 1); // pin total duration to exactly 1
    }, section);

    // Keep ScrollTrigger in step with Lenis (SmoothScroll mounts it asynchronously).
    const onLenisScroll = () => ScrollTrigger.update();
    const attachLenis = () => {
      if (lenisOff || !window.__lenis) return false;
      lenisOff = window.__lenis.on('scroll', onLenisScroll);
      return true;
    };
    if (!attachLenis()) {
      lenisPoll = window.setInterval(() => {
        if (attachLenis() || disposed) window.clearInterval(lenisPoll);
      }, 250);
    }

    // Sections above load data and change height; keep trigger positions current.
    bodyObserver = new ResizeObserver(() => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    bodyObserver.observe(document.body);
    // Web fonts change text heights above this section; re-measure once they settle.
    document.fonts?.ready.then(() => {
      if (!disposed) ScrollTrigger.refresh();
    });

    /* ---------------- three.js stage ---------------- */
    const vFov = 30;
    const modelSize = { w: 1.25, h: 0.81 };

    const frameFor = (w, h) => {
      const aspect = w / Math.max(h, 1);
      isMobile = w < 1024;
      const half = THREE.MathUtils.degToRad(vFov / 2);
      const distH = modelSize.h / 2 / Math.tan(half);
      const distW = modelSize.w / 2 / (Math.tan(half) * aspect);
      if (isMobile) {
        // Stacked: shirt fills the width on phones, but never crowds the title on tablets.
        fitDist = Math.max(distH * 1.45, distW * 1.1);
        heroDist = Math.max(fitDist, distH * 2.75);
        heroX = 0;
      } else {
        fitDist = Math.max(distH * 1.55, distW * 1.2);
        // Hero: about half the width, nudged right of centre to clear the left-hand copy.
        heroDist = Math.max(distH * 1.8, distW / 0.5);
        heroX = w >= 1280 ? 0.035 : 0.06;
      }
    };

    const layoutPlatform = () => {
      if (!platform) return;
      const r = modelSize.w * 0.37;
      platform.scale.setScalar(r);
      platform.position.y = -modelSize.h / 2 - modelSize.h * 0.13;
    };

    const resize = () => {
      if (!renderer) return;
      const { clientWidth: w, clientHeight: h } = host;
      vw = w;
      vh = h;
      // Lighter on phones: cap DPR at 1.5 below md, 2 elsewhere.
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 768 ? 1.5 : 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      frameFor(w, h);
      layoutPlatform();
      layoutRibbons();
      renderFrame(performance.now());
    };

    const target = { x: 0, y: 0, z: 0 };
    let tmpVec = null;
    let tmpEuler = null;

    // Pin a DOM overlay (drawn at RING_BOX px) to a screen point at a given scale.
    const place = (el, x, y, s, rotDeg = 0) => {
      if (!el) return;
      el.style.transform = `translate3d(${(x - RING_BOX / 2).toFixed(1)}px, ${(y - RING_BOX / 2).toFixed(1)}px, 0) scale(${s.toFixed(4)}) rotate(${rotDeg.toFixed(2)}deg)`;
    };

    function renderFrame(now) {
      if (!renderer || !scene) return;
      const t = now / 1000;

      if (pivot) {
        const idle = reducedMotion ? 0 : shot.idle;
        pivot.rotation.y = shot.rotY;
        pivot.position.y = Math.sin(t * 1.15) * 0.009 * idle;
        const breath = 1 + Math.sin(t * 1.15 + 0.6) * 0.0035 * idle;
        pivot.scale.setScalar(breath);
      }

      // Aim at a point on the garment, following its rotation.
      tmpEuler.set(0, shot.rotY, 0);
      tmpVec.set(shot.lx, shot.ly, shot.lz).applyEuler(tmpEuler);
      target.x = tmpVec.x;
      target.y = tmpVec.y + (pivot ? pivot.position.y : 0);
      target.z = tmpVec.z;

      const d = shot.dist * (fitDist + (heroDist - fitDist) * shot.wide);
      const visH = 2 * d * Math.tan(THREE.MathUtils.degToRad(vFov / 2));
      const visW = visH * camera.aspect;
      // Mobile keeps the focus in the upper/middle frame, leaving room for cards below.
      // Desktop hero sits slightly high and right of centre; close-ups re-centre.
      const frameShift = isMobile
        ? visH * (-0.08 + 0.065 * shot.wide)
        : visH * (0.025 - 0.055 * shot.wide);
      const shiftX = -heroX * visW * shot.wide;

      camera.position.set(
        target.x + shiftX,
        target.y + Math.sin(shot.elev) * d + frameShift,
        target.z + Math.cos(shot.elev) * d
      );
      camera.lookAt(target.x + shiftX, target.y + frameShift, target.z);
      camera.updateMatrixWorld();

      // Lighting follows the stage: raking key on close-ups, stronger champagne rim on the back view.
      if (lights) {
        lights.keyArea.intensity = 4 * shot.key;
        lights.softbox.intensity = 3 * shot.key;
        lights.key.intensity = 0.9 * shot.key;
        lights.fill.intensity = 0.28 * (0.7 + 0.3 * shot.key);
        lights.rimR.intensity = 12 * shot.rim;
        lights.rimL.intensity = 8.5 * shot.rim;
      }

      const halo = shot.halo * reveal.v;
      if (platform) {
        platform.visible = halo > 0.01;
        if (platform.visible) {
          const lift = pivot ? pivot.position.y : 0;
          const m = platformMats;
          m.top.opacity = halo;
          m.side.opacity = halo;
          m.edge.opacity = 0.65 * halo; // champagne metal, not an LED strip
          m.edgeGlow.opacity = 0.18 * halo;
          m.edgeLow.opacity = 0.3 * halo;
          m.contact.opacity = halo * (0.9 - lift * 14);
          m.pool.opacity = 0.65 * halo;
          m.occlusion.opacity = 0.9 * halo;
          m.floorGlow.opacity = 0.34 * halo;
          m.reflection.opacity = 0.3 * halo;
          m.groundContact.opacity = 0.85 * halo;
        }
      }

      if (ribbons) {
        // Slow drift tied to the turn; recede during close-ups so the weave owns the frame.
        ribbons.position.x = shot.rotY * 0.05;
        ribbonMat.opacity = (vw < 768 ? 0.4 : 1) * (0.45 + 0.55 * shot.wide) * (0.3 + 0.7 * reveal.v);
      }

      // DOM staging tracks the projected garment: spotlight, ring, macro reticle.
      tmpVec.set(0, pivot ? pivot.position.y : 0, 0).project(camera);
      const gx = (tmpVec.x * 0.5 + 0.5) * vw;
      const gy = (-tmpVec.y * 0.5 + 0.5) * vh;
      const pxPerUnit = vh / visH;
      const ringPx = modelSize.w * 0.8 * pxPerUnit;

      const ring = ringRef.current;
      if (ring) {
        ring.style.opacity = halo.toFixed(3);
        if (halo > 0.01) place(ring, gx, gy, ringPx / RING_BOX, (shot.rotY * 180) / Math.PI / 4);
      }
      // The champagne arc is a light catch, so it stays upper-left while the ticks turn.
      const ringArc = ringArcRef.current;
      if (ringArc) {
        ringArc.style.opacity = halo.toFixed(3);
        if (halo > 0.01) place(ringArc, gx, gy, ringPx / RING_BOX);
      }
      const spot = spotRef.current;
      if (spot) {
        spot.style.opacity = (shot.spot * (0.35 + 0.65 * reveal.v)).toFixed(3);
        place(spot, gx, gy - ringPx * 0.06, Math.min((ringPx * 1.7) / RING_BOX, 3.2));
      }
      const reticle = reticleRef.current;
      if (reticle) {
        tmpVec.set(target.x, target.y, target.z).project(camera);
        const rx = (tmpVec.x * 0.5 + 0.5) * vw;
        const ry = (-tmpVec.y * 0.5 + 0.5) * vh;
        reticle.style.left = `${rx.toFixed(1)}px`;
        reticle.style.top = `${ry.toFixed(1)}px`;
      }
      const deg = Math.round(Math.min(360, Math.max(0, (-shot.rotY * 180) / Math.PI)));
      if (deg !== lastDeg && degRef.current) {
        lastDeg = deg;
        degRef.current.textContent = `${String(deg).padStart(3, '0')}°`;
      }

      renderer.render(scene, camera);
    }

    const loop = (now) => {
      rafId = requestAnimationFrame(loop);
      renderFrame(now);
    };
    const start = () => {
      if (!rafId && renderer) rafId = requestAnimationFrame(loop);
    };
    const stop = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    };

    // Generates 512x512 tileable soft combed-cotton jersey knit & rib maps (fine organic grain, no waffle grid).
    const createCottonMaps = (isRib, maxAniso) => {
      const size = 512;
      const heights = new Float32Array(size * size);
      const twoPi = Math.PI * 2;
      const hash = (x, y) => {
        const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
        return s - Math.floor(s);
      };

      for (let y = 0; y < size; y++) {
        const v = y / size;
        for (let x = 0; x < size; x++) {
          const u = x / size;
          const fine = (hash(x, y) - 0.5) * 0.28 + (hash(x >> 1, y >> 1) - 0.5) * 0.18;
          const slub = Math.sin(u * twoPi * 5 + v * twoPi * 3) * 0.05 + Math.cos(u * twoPi * 2 - v * twoPi * 7) * 0.04;
          let h;
          if (isRib) {
            const rib = Math.cos(u * twoPi * 40) * 0.45;
            const course = Math.sin(v * twoPi * 56) * 0.14;
            h = rib + course + fine * 0.65;
          } else {
            // Fine single-jersey combed cotton weave + soft organic yarn grain
            const loopX = Math.cos(u * twoPi * 72 + Math.sin(v * twoPi * 56) * 0.55);
            const loopY = Math.sin(v * twoPi * 56);
            h = loopX * 0.18 + loopY * 0.12 + slub + fine;
          }
          heights[y * size + x] = h;
        }
      }

      const albedoCanvas = document.createElement('canvas');
      albedoCanvas.width = size;
      albedoCanvas.height = size;
      const albedoCtx = albedoCanvas.getContext('2d');
      const albedoImg = albedoCtx.createImageData(size, size);

      const normCanvas = document.createElement('canvas');
      normCanvas.width = size;
      normCanvas.height = size;
      const normCtx = normCanvas.getContext('2d');
      const normImg = normCtx.createImageData(size, size);

      const roughCanvas = document.createElement('canvas');
      roughCanvas.width = size;
      roughCanvas.height = size;
      const roughCtx = roughCanvas.getContext('2d');
      const roughImg = roughCtx.createImageData(size, size);

      const strength = isRib ? 1.25 : 0.75;
      const baseLum = isRib ? 10 : 12; // rich deep jet-black combed cotton
      for (let y = 0; y < size; y++) {
        const ym = (y - 1 + size) % size;
        const yp = (y + 1) % size;
        for (let x = 0; x < size; x++) {
          const xm = (x - 1 + size) % size;
          const xp = (x + 1) % size;
          const idx = y * size + x;
          const hVal = heights[idx];
          const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
          const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
          const len = Math.hypot(-dx, -dy, 1);
          const p = idx * 4;

          const lum = Math.max(7, Math.min(20, Math.round(baseLum + hVal * 3.5)));
          albedoImg.data[p] = lum;
          albedoImg.data[p + 1] = lum;
          albedoImg.data[p + 2] = Math.min(22, lum + 1);
          albedoImg.data[p + 3] = 255;

          normImg.data[p] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
          normImg.data[p + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
          normImg.data[p + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
          normImg.data[p + 3] = 255;

          const rVal = Math.max(216, Math.min(246, Math.round(232 - hVal * 10)));
          roughImg.data[p] = rVal;
          roughImg.data[p + 1] = rVal;
          roughImg.data[p + 2] = rVal;
          roughImg.data[p + 3] = 255;
        }
      }
      albedoCtx.putImageData(albedoImg, 0, 0);
      normCtx.putImageData(normImg, 0, 0);
      roughCtx.putImageData(roughImg, 0, 0);

      const repeat = isRib ? 16 : 28;
      const makeTex = (canvas, isColor) => {
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeat, repeat);
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = maxAniso;
        if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
      };

      return {
        map: makeTex(albedoCanvas, true),
        normalMap: makeTex(normCanvas, false),
        roughnessMap: makeTex(roughCanvas, false),
      };
    };

    // High-res back-panel diffuse texture: clean simple white "ICONIC" down the center spine (no dark box behind it).
    const createBackPrintMap = (baseTileCanvas, maxAniso) => {
      const size = 2048;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      // Tile the exact cotton yarn albedo across the back panel so weave matches the rest of the tee seamlessly
      const pattern = ctx.createPattern(baseTileCanvas, 'repeat');
      if (pattern) {
        ctx.save();
        const scale = (size / baseTileCanvas.width) / 28;
        ctx.scale(scale, scale);
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, size / scale, size / scale);
        ctx.restore();
      } else {
        ctx.fillStyle = '#0c0c0e';
        ctx.fillRect(0, 0, size, size);
      }

      // Back UV bounds measured in Blender: spine u ≈ 0.828, collar top v ≈ 0.662, bottom hem v ≈ 0.952
      const spineX = size * 0.828;
      const topY = size * 0.694;
      const botY = size * 0.892;
      const midY = (topY + botY) * 0.5;

      // Simple crisp white "ICONIC" running vertically straight down from below the collar (no dark box)
      ctx.save();
      ctx.translate(spineX, midY);
      ctx.rotate(Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 44px "Inter", "Helvetica Neue", Arial, sans-serif';
      ctx.fillStyle = 'rgba(244, 244, 246, 0.92)';
      if ('letterSpacing' in ctx) ctx.letterSpacing = '14px';
      ctx.fillText('ICONIC', 0, 0);
      ctx.restore();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      return tex;
    };

    let sharedBodyMaps = null;
    let sharedRibMaps = null;

    const tuneMaterial = (src, meshName, maxAniso) => {
      const isRib = /rib|neck|rip_/i.test(`${src.name || ''} ${meshName || ''}`);
      const isBack = /^back/i.test(meshName || '');
      if (isRib && !sharedRibMaps) sharedRibMaps = createCottonMaps(true, maxAniso);
      if (!isRib && !sharedBodyMaps) sharedBodyMaps = createCottonMaps(false, maxAniso);
      const fallbackMaps = isRib ? sharedRibMaps : sharedBodyMaps;

      const map = isBack
        ? createBackPrintMap(sharedBodyMaps.map.image, maxAniso)
        : (src.map || fallbackMaps.map);
      const normalMap = src.normalMap || fallbackMaps.normalMap;
      const roughnessMap = src.roughnessMap || fallbackMaps.roughnessMap;

      const mat = new THREE.MeshPhysicalMaterial({
        name: src.name,
        color: new THREE.Color('#ffffff'),
        map,
        metalness: 0,
        // Roughness map carries soft matte combed-cotton variation (~0.86–0.96).
        roughness: 1,
        roughnessMap,
        normalMap,
        normalScale: new THREE.Vector2(isRib ? 0.6 : 0.42, isRib ? 0.6 : 0.42),
        // Fibre sheen only blooms at grazing angles, so the faces stay jet black while the
        // champagne rims trace the silhouette, shoulders and fold crests.
        sheen: 1,
        sheenRoughness: 0.42,
        sheenColor: new THREE.Color('#5e5a53'),
        specularIntensity: 0.22,
        envMapIntensity: 0.3,
        side: THREE.DoubleSide,
      });
      if (src.normalMap || src.roughnessMap) {
        [src.roughnessMap, src.normalMap].forEach((tex) => {
          if (!tex) return;
          tex.anisotropy = maxAniso;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.needsUpdate = true;
        });
      }
      src.dispose();
      return mat;
    };

    // Soft radial alpha texture for contact / floor shadows.
    const createShadowTexture = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const c = canvas.getContext('2d');
      const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(0,0,0,0.95)');
      g.addColorStop(0.35, 'rgba(0,0,0,0.6)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.18)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, size, size);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    // Soft radial white texture for light pools / glows (used with additive blending).
    const createGlowTexture = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const c = canvas.getContext('2d');
      const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.4, 'rgba(255,255,255,0.45)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, size, size);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    // Luxury display pedestal (unit radius, scaled uniformly): satin-black top, brushed dark-metal band,
    // a thin champagne edge that catches the light toward the camera, soft contact shadow and light pool.
    const buildPlatform = () => {
      const group = new THREE.Group();
      const thickness = 0.13;
      // Matte black top, brushed dark-metal sidewall.
      // No specular lobe: at the camera's grazing angle any Fresnel would mirror the rims as a gold sheet.
      const top = new THREE.MeshPhysicalMaterial({
        color: '#060606',
        roughness: 0.95,
        metalness: 0,
        specularIntensity: 0,
        envMapIntensity: 0,
        transparent: true,
      });
      const side = new THREE.MeshStandardMaterial({
        color: '#1d1c1a',
        roughness: 0.3,
        metalness: 1,
        envMapIntensity: 0.9,
        transparent: true,
      });
      const shadowTex = createShadowTexture();
      const glowTex = createGlowTexture();

      // Brightness around a ring: full along the front arc, dimmer toward the back.
      const ringColors = (geo, minK, power) => {
        const pos = geo.attributes.position;
        const colors = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          // Torus lies in XY before rotation; rotating -90° on X sends -Y toward the camera (+Z).
          const front = (-pos.getY(i) / Math.hypot(pos.getX(i), pos.getY(i)) + 1) / 2;
          const k = minK + (1 - minK) * Math.pow(front, power);
          colors[i * 3] = k;
          colors[i * 3 + 1] = k;
          colors[i * 3 + 2] = k;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        return geo;
      };
      const ring = (radius, tube, mat, y) => {
        const m = new THREE.Mesh(ringColors(new THREE.TorusGeometry(radius, tube, 10, 256), 0.06, 2), mat);
        m.rotation.x = -Math.PI / 2;
        m.position.y = y;
        return m;
      };
      // Illuminated champagne metal lip (not tone-mapped so it stays crisp), a soft halo around it,
      // and a faint lower edge catching the floor bounce.
      const edge = new THREE.MeshBasicMaterial({ color: '#f6dea8', vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
      const edgeGlow = new THREE.MeshBasicMaterial({
        color: '#c9a84c',
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const edgeLow = new THREE.MeshBasicMaterial({ color: '#b89a5a', vertexColors: true, transparent: true, depthWrite: false });
      // Contact shadow on the top, soft ambient occlusion under the pedestal, warm floor light and
      // a blurred reflection of the lip on the studio floor.
      const contact = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
      const pool = new THREE.MeshBasicMaterial({ map: glowTex, color: '#2e2e33', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const occlusion = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
      const floorGlow = new THREE.MeshBasicMaterial({ map: glowTex, color: '#6b5226', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      // Diffused floor reflection: a soft blurred smear of the lip's light just in front of the base.
      const reflection = new THREE.MeshBasicMaterial({ map: glowTex, color: '#8a7246', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const groundContact = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });

      const discMesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.97, thickness, 160, 1), [side, top, side]);
      const lip = ring(1.002, 0.008, edge, thickness / 2);
      const lipGlow = ring(1.003, 0.018, edgeGlow, thickness / 2);
      const lowEdge = ring(0.972, 0.004, edgeLow, -thickness / 2);
      lip.renderOrder = 4;
      lipGlow.renderOrder = 5;

      const flat = (geo, mat, y, z = 0) => {
        const m = new THREE.Mesh(geo, mat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(0, y, z);
        return m;
      };
      const poolMesh = flat(new THREE.PlaneGeometry(1.6, 1.6), pool, thickness / 2 + 0.002, -0.15);
      poolMesh.renderOrder = 1;
      const contactMesh = flat(new THREE.PlaneGeometry(1.45, 0.62), contact, thickness / 2 + 0.003);
      contactMesh.renderOrder = 2;
      const floorY = -thickness / 2 - 0.16;
      const occlusionMesh = flat(new THREE.PlaneGeometry(2.5, 2.5), occlusion, floorY);
      const floorGlowMesh = flat(new THREE.PlaneGeometry(2.4, 1.3), floorGlow, floorY + 0.001, 0.45);
      const reflectionMesh = flat(new THREE.PlaneGeometry(1.5, 0.42), reflection, floorY + 0.002, 0.9);
      // Tight, dark contact shadow right under the base so it sits on the floor.
      const groundContactMesh = flat(new THREE.PlaneGeometry(2.15, 1.5), groundContact, floorY + 0.003, 0.05);

      group.add(occlusionMesh, floorGlowMesh, reflectionMesh, groundContactMesh, discMesh, lowEdge, poolMesh, contactMesh, lip, lipGlow);
      platformMats = { top, side, edge, edgeGlow, edgeLow, contact, pool, occlusion, floorGlow, reflection, groundContact };
      return group;
    };

    // Woven textile normal map: fine warp striations running along the cloth, a softer weft grain
    // across it and slubby yarn irregularity, so the waves read as fabric rather than plastic.
    const createStriationNormal = () => {
      const w = 256;
      const h = 512;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const c = canvas.getContext('2d');
      const img = c.createImageData(w, h);
      const hash = (x, y) => {
        const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
        return v - Math.floor(v);
      };
      const twoPi = Math.PI * 2;
      const height = (x, y) => {
        const u = x / w;
        const v = y / h;
        const warp = Math.sin(v * twoPi * 90 + Math.sin(u * twoPi * 3) * 0.8) * 0.5 + Math.sin(v * twoPi * 23 + 1.7) * 0.25;
        const weft = Math.sin(u * twoPi * 64) * 0.12;
        const slub = Math.sin(u * twoPi * 2 + v * twoPi * 7) * 0.15;
        return warp + weft + slub + (hash(x, y) - 0.5) * 0.18;
      };
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = (height((x + 1) % w, y) - height((x - 1 + w) % w, y)) * 0.5;
          const dy = (height(x, (y + 1) % h) - height(x, (y - 1 + h) % h)) * 0.5;
          const len = Math.hypot(dx, dy, 1);
          const p = (y * w + x) * 4;
          img.data[p] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
          img.data[p + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
          img.data[p + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
          img.data[p + 3] = 255;
        }
      }
      c.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      return tex;
    };

    // Feathered ends (along the cloth) and a soft fade on its trailing edge.
    const createRibbonAlpha = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const c = canvas.getContext('2d');
      const along = c.createLinearGradient(0, 0, size, 0);
      along.addColorStop(0, '#000');
      along.addColorStop(0.2, '#fff');
      along.addColorStop(0.78, '#fff');
      along.addColorStop(1, '#000');
      c.fillStyle = along;
      c.fillRect(0, 0, size, size);
      c.globalCompositeOperation = 'multiply';
      const across = c.createLinearGradient(0, 0, 0, size);
      across.addColorStop(0, '#fff');
      across.addColorStop(0.7, '#fff');
      across.addColorStop(1, '#000');
      c.fillStyle = across;
      c.fillRect(0, 0, size, size);
      return new THREE.CanvasTexture(canvas);
    };

    // Champagne light caught along the leading edge of the cloth, strongest mid-length.
    const createRibbonEdgeLight = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const c = canvas.getContext('2d');
      const img = c.createImageData(size, size);
      for (let y = 0; y < size; y++) {
        const v = y / size;
        const band = 0.8 * Math.exp(-Math.pow((v - 0.07) / 0.05, 2)) + 0.2 * Math.exp(-Math.pow((v - 0.22) / 0.08, 2));
        for (let x = 0; x < size; x++) {
          const u = x / size;
          const along = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.12) / 0.76))), 1.5);
          const k = Math.round(Math.min(1, band * along) * 255);
          const p = (y * size + x) * 4;
          img.data[p] = k;
          img.data[p + 1] = k;
          img.data[p + 2] = k;
          img.data[p + 3] = 255;
        }
      }
      c.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    /*
     * Flowing black fabric, lit by the same studio rig. It lives in camera space (a child of the camera
     * at a fixed depth) so it stays a stable backdrop through every zoom. Curves are authored in screen
     * units: x in [-aspect, aspect], y in [-1, 1]. Kept to the corners so the garment stays clear.
     */
    const RIBBON_DEPTH = 12;
    const RIBBON_DEFS = (A) => [
      // bottom-left: sweeps in from the left and sinks behind the floor line
      { p: [[-A - 0.5, -0.12, -0.3], [-A + 0.55, 0.02, 0.35], [-A * 0.42, -0.86, -0.25], [-0.12, -1.18, 0.1]], w: 0.6, twist: [0.25, 0.75], folds: 3, phase: 0 },
      // upper-right: falls from the top corner and exits right
      { p: [[A * 0.32, 1.3, -0.3], [A * 0.68, 0.98, 0.35], [A * 0.8, 0.62, -0.2], [A + 0.5, 0.56, 0.1]], w: 0.48, twist: [-0.3, 0.45], folds: 2.5, phase: 1.3 },
      // bottom-right: rises out of the floor toward the right edge
      { p: [[A * 0.28, -1.25, 0.2], [A * 0.6, -0.98, -0.25], [A * 0.86, -0.62, 0.3], [A + 0.5, -0.52, -0.1]], w: 0.55, twist: [0.55, -0.25], folds: 3, phase: 2.4 },
    ];
    const bez = (p, t, k) => {
      const u = 1 - t;
      return u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k];
    };
    const buildRibbonGeometry = ({ p, w, twist, folds, phase }, lenSeg, widSeg) => {
      const verts = [];
      const uvs = [];
      const idx = [];
      for (let i = 0; i <= lenSeg; i++) {
        const s = i / lenSeg;
        const cx = bez(p, s, 0);
        const cy = bez(p, s, 1);
        const cz = bez(p, s, 2);
        const e = 1e-3;
        let tx = bez(p, Math.min(1, s + e), 0) - bez(p, Math.max(0, s - e), 0);
        let ty = bez(p, Math.min(1, s + e), 1) - bez(p, Math.max(0, s - e), 1);
        const tl = Math.hypot(tx, ty) || 1;
        tx /= tl;
        ty /= tl;
        const theta = twist[0] + (twist[1] - twist[0]) * (s * s * (3 - 2 * s));
        const width = w * (0.6 + 0.4 * Math.sin(Math.PI * s));
        // cross-direction: in-plane perpendicular rotated about the tangent by theta
        const bx = -ty * Math.cos(theta);
        const by = tx * Math.cos(theta);
        const bz = Math.sin(theta);
        // surface normal = tangent × cross-direction (folds are pushed along it)
        const nx = ty * bz;
        const ny = -tx * bz;
        const nz = tx * by - ty * bx;
        for (let j = 0; j <= widSeg; j++) {
          const v = j / widSeg;
          const o = (v - 0.5) * width;
          // natural drapery: broad billows plus a few finer folds that drift, merge and soften
          // along the length; the free edges flutter slightly more than the middle
          const billow = Math.sin(v * Math.PI * folds + s * 4.2 + phase);
          const fine = Math.sin(v * Math.PI * 2 * folds * 1.7 - s * 6.3 + phase * 1.7) * (0.5 + 0.5 * Math.sin(s * 9 + phase));
          const edge = Math.pow(Math.abs(v - 0.5) * 2, 2);
          const fold = billow * 0.7 + fine * 0.22 + Math.sin(s * 11 + phase) * edge * 0.35;
          const amp = width * 0.085 * (0.35 + 0.65 * Math.sin(Math.PI * s));
          verts.push(cx + bx * o + nx * fold * amp, cy + by * o + ny * fold * amp, cz + bz * o + nz * fold * amp);
          uvs.push(s, v);
        }
      }
      for (let i = 0; i < lenSeg; i++) {
        for (let j = 0; j < widSeg; j++) {
          const a = i * (widSeg + 1) + j;
          const b = a + widSeg + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    const layoutRibbons = () => {
      if (!ribbons || !camera) return;
      const A = camera.aspect;
      const lenSeg = vw < 768 ? 90 : 160;
      const k = `${A.toFixed(3)}:${lenSeg}`;
      if (k === ribbonKey) return;
      ribbonKey = k;
      ribbons.children.forEach((m) => m.geometry.dispose());
      ribbons.clear();
      const narrow = A < 1 ? 0.55 : 1; // keep the cloth slender on portrait screens
      RIBBON_DEFS(A).forEach((def) => ribbons.add(new THREE.Mesh(buildRibbonGeometry({ ...def, w: def.w * narrow }, lenSeg, 48), ribbonMat)));
      const halfH = RIBBON_DEPTH * Math.tan(THREE.MathUtils.degToRad(vFov / 2));
      ribbons.scale.setScalar(halfH);
      ribbons.position.set(0, 0, -RIBBON_DEPTH);
    };
    const buildRibbons = () => {
      const striations = createStriationNormal();
      striations.repeat.set(3, 2);
      ribbonMat = new THREE.MeshPhysicalMaterial({
        color: '#070708',
        roughness: 0.62,
        metalness: 0,
        specularIntensity: 0.15,
        sheen: 1,
        sheenRoughness: 0.5,
        sheenColor: new THREE.Color('#2a2826'),
        normalMap: striations,
        normalScale: new THREE.Vector2(0.4, 0.4),
        alphaMap: createRibbonAlpha(),
        emissive: new THREE.Color('#b59b66'),
        emissiveMap: createRibbonEdgeLight(),
        emissiveIntensity: 0.2,
        envMapIntensity: 0.3,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      ribbons = new THREE.Group();
      ribbons.renderOrder = -1;
      return ribbons;
    };

    (async () => {
      const [threeMod, { GLTFLoader }, { RoomEnvironment }, { RectAreaLightUniformsLib }] = await Promise.all([
        import('three'),
        import('three/examples/jsm/loaders/GLTFLoader.js'),
        import('three/examples/jsm/environments/RoomEnvironment.js'),
        import('three/examples/jsm/lights/RectAreaLightUniformsLib.js'),
      ]);
      if (disposed) return;
      THREE = threeMod;
      tmpVec = new THREE.Vector3();
      tmpEuler = new THREE.Euler();

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      renderer.domElement.setAttribute('aria-hidden', 'true');
      host.appendChild(renderer.domElement);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(vFov, 1, 0.02, 50);

      // Soft studio reflections so the matte knit reads, without gloss.
      pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      envTexture = pmrem.fromScene(room, 0.04).texture;
      room.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      scene.environment = envTexture;
      scene.environmentIntensity = 0.14;

      // Studio rig, fixed in world space so the light stays consistent through the full 360° turn:
      // a large soft neutral key (area light) from the upper front-left, a directional twin for fibre sheen,
      // a cool low fill from the right, two champagne rims from behind and an overhead spot for the shoulders.
      // Intensities are modulated per stage in renderFrame.
      RectAreaLightUniformsLib.init();
      const keyArea = new THREE.RectAreaLight('#f4f1ea', 9, 3.4, 2.6);
      keyArea.position.set(-3.3, 2.6, 1.9);
      keyArea.lookAt(0, 0.05, 0);
      // Broad neutral softbox, front and slightly high: reveals the front panel's knit and seams at a
      // low level, so the cloth stays matte black rather than greying.
      const softbox = new THREE.RectAreaLight('#f1f1ef', 3, 3.4, 2.0);
      softbox.position.set(0.5, 1.0, 3.8);
      softbox.lookAt(0, 0, 0);
      const key = new THREE.DirectionalLight('#f3f1ec', 1.6);
      key.position.set(-3.0, 2.4, 1.6);
      const fill = new THREE.DirectionalLight('#dfe3ea', 0.7); // subtle neutral fill, front-right low
      fill.position.set(2.8, 0.2, 2.2);
      const rimR = new THREE.DirectionalLight('#e8c891', 6.5); // champagne rim, back-right
      rimR.position.set(2.3, 0.9, -3.2);
      const rimL = new THREE.DirectionalLight('#e2caa0', 4.5); // softer champagne rim, back-left
      rimL.position.set(-2.6, 0.6, -3.0);
      const top = new THREE.SpotLight('#fff8ee', 5.5, 8, Math.PI / 6, 0.85, 1.2); // shoulders & collar, pools on the plinth
      top.position.set(0, 3.2, 0.4);
      scene.add(keyArea, softbox, key, fill, rimR, rimL, top, top.target, new THREE.HemisphereLight('#1c1d22', '#050506', 0.12));
      lights = { keyArea, softbox, key, fill, rimR, rimL };

      pivot = new THREE.Group();
      scene.add(pivot);
      platform = buildPlatform();
      platform.visible = false;
      scene.add(platform);
      scene.add(camera); // camera-space backdrop needs the camera in the graph
      camera.add(buildRibbons());
      layoutRibbons();

      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
      resize();

      intersection = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          if (inView) start();
          else stop();
        },
        { rootMargin: '200px 0px' }
      );
      intersection.observe(section);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const loader = new GLTFLoader();
      loader.load(
        MODEL_URL,
        (gltf) => {
          if (disposed) {
            gltf.scene.traverse((o) => {
              if (o.isMesh) {
                o.geometry.dispose();
                (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
              }
            });
            return;
          }
          const model = gltf.scene;
          model.traverse((o) => {
            if (!o.isMesh) return;
            o.material = Array.isArray(o.material)
              ? o.material.map((m) => tuneMaterial(m, o.name, maxAniso))
              : tuneMaterial(o.material, o.name, maxAniso);
          });
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          model.position.sub(center); // dead-centre at the pivot
          modelSize.w = size.x;
          modelSize.h = size.y;
          pivot.add(model);
          resize();
          setLoadState({ status: 'ready', progress: 100 });
          if (reducedMotion) reveal.v = 1;
          else gsap.to(reveal, { v: 1, duration: 1.4, ease: 'power2.out', onUpdate: () => !inView && renderFrame(performance.now()) });
          if (!inView) renderFrame(performance.now());
          ScrollTrigger.refresh();
        },
        (evt) => {
          if (evt.total) setLoadState({ status: 'loading', progress: Math.round((evt.loaded / evt.total) * 100) });
        },
        (err) => {
          console.error('CraftShowcase: failed to load model', err);
          if (!disposed) setLoadState({ status: 'error', progress: 0 });
        }
      );
    })().catch((err) => {
      console.error('CraftShowcase: failed to initialise 3D stage', err);
      if (!disposed) setLoadState({ status: 'error', progress: 0 });
    });

    return () => {
      disposed = true;
      stop();
      gsap.killTweensOf(reveal);
      window.clearInterval(lenisPoll);
      window.clearTimeout(refreshTimer);
      lenisOff?.();
      ctx.revert(); // kills the timeline and its ScrollTrigger, restores inline styles
      resizeObserver?.disconnect();
      bodyObserver?.disconnect();
      intersection?.disconnect();
      if (scene) {
        scene.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
          mats.forEach((m) => {
            Object.values(m).forEach((v) => {
              if (v && v.isTexture) v.dispose();
            });
            m.dispose();
          });
          if (o.isLight && o.dispose) o.dispose();
        });
        scene.environment = null;
      }
      envTexture?.dispose();
      pmrem?.dispose();
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      }
      renderer = null;
      scene = null;
    };
  }, [reducedMotion]);

  const loading = loadState.status === 'loading';
  const failed = loadState.status === 'error';
  const cardClass =
    'rounded-2xl border border-white/[0.07] bg-[#141417]/75 p-5 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] backdrop-blur-md lg:p-6';

  return (
    <section
      ref={sectionRef}
      aria-label="The craft: heavyweight black full-sleeve tee"
      className={`relative bg-[#08080a] ${reducedMotion ? '' : 'h-[440vh]'}`}
    >
      <div
        ref={stageRef}
        className={`${reducedMotion ? 'relative' : 'sticky top-0'} h-[100svh] min-h-[560px] w-full overflow-hidden`}
        style={{ background: 'radial-gradient(85% 70% at 50% 44%, #131315 0%, #0b0b0d 48%, #060607 100%)' }}
      >
        {/* backdrop spotlight: positioned on the projected garment by the render loop */}
        <div
          ref={spotRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 rounded-full will-change-transform"
          style={{
            width: RING_BOX,
            height: RING_BOX,
            opacity: 0.35,
            transform: `translate3d(calc(50vw - ${RING_BOX / 2}px), calc(46svh - ${RING_BOX / 2}px), 0) scale(0.8)`,
            background:
              'radial-gradient(closest-side, rgba(53,53,56,0.85) 0%, rgba(38,38,41,0.5) 35%, rgba(22,22,25,0.18) 66%, rgba(22,22,25,0) 100%)',
          }}
        />


        {/* minimal display ring with rotation ticks, tracks the garment */}
        <div
          ref={ringRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 will-change-transform"
          style={{ width: RING_BOX, height: RING_BOX, opacity: 0 }}
        >
          <svg viewBox="-500 -500 1000 1000" className="h-full w-full" fill="none">
            <circle r="470" stroke="rgba(255,255,255,0.09)" strokeWidth="1.5" />
            <path d="M -332 -332 A 470 470 0 0 1 332 -332" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
            {Array.from({ length: RING_TICKS }, (_, i) => {
              const major = i % 6 === 0;
              return (
                <line
                  key={i}
                  x1="0"
                  y1={-488}
                  x2="0"
                  y2={major ? -510 : -500}
                  stroke={i === 0 ? GOLD : 'rgba(255,255,255,0.14)'}
                  strokeWidth={major ? 2 : 1.25}
                  transform={`rotate(${(i * 360) / RING_TICKS})`}
                />
              );
            })}
          </svg>
        </div>

        {/* subtle champagne light catch on the ring's upper-left arc (does not rotate) */}
        <div
          ref={ringArcRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 will-change-transform"
          style={{ width: RING_BOX, height: RING_BOX, opacity: 0 }}
        >
          <svg viewBox="-500 -500 1000 1000" className="h-full w-full" fill="none">
            <defs>
              <linearGradient id="cs-ring-arc" gradientUnits="userSpaceOnUse" x1="-460" y1="-60" x2="-60" y2="-466">
                <stop offset="0" stopColor="#C9A84C" stopOpacity="0" />
                <stop offset="0.5" stopColor="#C9A84C" stopOpacity="0.45" />
                <stop offset="1" stopColor="#C9A84C" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* 188° → 262° on the 470 radius */}
            <path d="M -465.4 -65.4 A 470 470 0 0 1 -65.4 -465.4" stroke="url(#cs-ring-arc)" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
        </div>

        {/* 3D canvas */}
        <div ref={canvasHostRef} className="pointer-events-none absolute inset-0" />

        {/* vignette, then feather the top and bottom into the neighbouring #08080a sections */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(130% 105% at 50% 45%, rgba(8,8,10,0) 52%, rgba(8,8,10,0.75) 100%), linear-gradient(to bottom, #08080a 0%, rgba(8,8,10,0) 12%, rgba(8,8,10,0) 86%, #08080a 100%)',
          }}
        />

        {/* macro reticle on fabric close-ups, positioned on the camera focus point */}
        {!reducedMotion && (
          <div ref={reticleRef} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2">
            <div data-cs="reticle" className="invisible relative -ml-10 -mt-10 h-20 w-20 opacity-0 lg:-ml-12 lg:-mt-12 lg:h-24 lg:w-24" style={{ transform: 'scale(0.92)' }}>
              {['left-0 top-0 border-l border-t', 'right-0 top-0 border-r border-t', 'left-0 bottom-0 border-l border-b', 'right-0 bottom-0 border-r border-b'].map((c) => (
                <span key={c} className={`absolute h-3 w-3 border-[#C9A84C]/80 ${c}`} />
              ))}
              <span className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C9A84C]/80" />
              {MACROS.map((m, i) => (
                <span
                  key={m.label}
                  data-cs-macro={i}
                  className="invisible absolute left-full top-0 ml-3 whitespace-nowrap opacity-0"
                >
                  <span className="block text-[9px] uppercase tracking-[0.32em] text-white/85">{m.label}</span>
                  <span className="mt-1 block text-[9px] uppercase tracking-[0.28em] text-[#8e909e]">{m.detail}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* loader */}
        {(loading || failed) && (
          <div className="absolute inset-0 flex items-center justify-center" role="status" aria-live="polite">
            <div className="flex flex-col items-center gap-5">
              {loading ? (
                <>
                  <div className="relative h-[200px] w-[260px] animate-pulse motion-reduce:animate-none sm:h-[240px] sm:w-[320px]">
                    {/* tee-shaped skeleton */}
                    <svg viewBox="0 0 160 120" className="h-full w-full text-[#1a1a1d]" fill="currentColor">
                      <path d="M62 8c4 5 10 7 18 7s14-2 18-7l22 8 4 2 30 62-12 6-26-44v70H44V40L18 86 6 80 36 18l4-2z" />
                    </svg>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="h-4 w-4 animate-spin rounded-full border border-[#2a2a2e] border-t-[#C9A84C] motion-reduce:animate-none" />
                    <span className="text-[11px] uppercase tracking-[0.3em] text-[#8e909e]">
                      Loading garment {loadState.progress ? `${loadState.progress}%` : ''}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-xs uppercase tracking-[0.3em] text-[#8e909e]">3D preview unavailable</p>
              )}
            </div>
          </div>
        )}

        {/* compact stage indicator (below xl) */}
        {!reducedMotion && (
          <div aria-hidden="true" className="absolute left-1/2 top-[4.75rem] flex -translate-x-1/2 flex-col items-center gap-2 xl:hidden">
            <div className="flex gap-1.5">
              {STAGES.map((label, i) => (
                <span key={label} className="relative h-[2px] w-7 overflow-hidden bg-white/[0.12] sm:w-9">
                  <span data-cs-seg={i} className="absolute inset-0 origin-left bg-[#C9A84C]" style={{ transform: 'scaleX(0)' }} />
                </span>
              ))}
            </div>
            <div className="relative h-3 w-40">
              {STAGES.map((label, i) => (
                <span
                  key={label}
                  data-cs-mlabel={i}
                  className={`absolute inset-0 text-center text-[9px] uppercase tracking-[0.34em] text-white/70 ${i === 0 ? '' : 'invisible opacity-0'}`}
                >
                  {String(i + 1).padStart(2, '0')} · {label}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* intro title */}
        <div
          data-cs="intro"
          className="absolute left-0 right-0 top-[7rem] px-6 text-center lg:left-16 lg:right-auto lg:top-[max(8rem,18%)] lg:max-w-sm lg:px-0 lg:text-left xl:left-20"
        >
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.42em] text-[#C9A84C]">
            The Craft · 01
          </p>
          <h2 className="font-display text-3xl font-bold uppercase leading-[0.95] text-white sm:text-4xl lg:text-5xl">
            Black,
            <br className="hidden lg:block" /> Full Sleeve.
          </h2>
          <p className="mx-auto mt-4 hidden max-w-[19rem] text-sm leading-relaxed text-[#9a9ca8] sm:block lg:mx-0">
            One garment, engineered from the yarn up. Scroll to take it apart.
          </p>
        </div>

        {!reducedMotion && (
          <>
            {/* callout 1: GSM */}
            <div className="absolute bottom-6 left-4 right-4 sm:left-1/2 sm:right-auto sm:w-[420px] sm:-translate-x-1/2 lg:bottom-auto lg:left-auto lg:right-16 lg:top-1/2 lg:w-[340px] lg:-translate-x-0 lg:-translate-y-1/2 xl:right-48">
              <div data-cs="gsm" className={`invisible relative opacity-0 ${cardClass}`}>
                {/* pointer line: up on mobile, left on desktop */}
                <span
                  data-cs="gsm-line"
                  aria-hidden="true"
                  className="absolute bottom-full left-8 h-12 w-px origin-bottom bg-gradient-to-t from-[#C9A84C]/70 to-transparent lg:bottom-auto lg:left-auto lg:right-full lg:top-1/2 lg:h-px lg:w-[clamp(48px,7vw,120px)] lg:origin-right lg:bg-gradient-to-l"
                >
                  <span className="absolute -top-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#C9A84C] lg:-left-1 lg:left-auto lg:top-1/2 lg:-translate-x-0 lg:-translate-y-1/2" />
                </span>
                <p className="text-[10px] uppercase tracking-[0.35em] text-[#8e909e]">Fabric weight</p>
                <p className="mt-2 font-display text-4xl font-bold text-white lg:text-5xl">
                  {gsm}
                  <span className="ml-2 text-lg font-semibold text-[#C9A84C] lg:text-xl">GSM</span>
                </p>
                <p className="mt-1 text-sm font-semibold uppercase tracking-[0.12em] text-white/90">
                  Heavyweight Combed Cotton
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#8e909e]">
                  Dense architectural drape engineered to hold its silhouette.
                </p>
              </div>
            </div>

            {/* callout 2: soft cotton */}
            <div className="absolute bottom-6 left-4 right-4 sm:left-1/2 sm:right-auto sm:w-[420px] sm:-translate-x-1/2 lg:bottom-auto lg:left-16 lg:right-auto lg:top-1/2 lg:w-[360px] lg:-translate-x-0 lg:-translate-y-1/2 xl:left-20">
              <div data-cs="cotton" className={`invisible opacity-0 ${cardClass}`}>
                <p className="text-[10px] uppercase tracking-[0.35em] text-[#8e909e]">Hand-feel</p>
                <p className="mt-2 font-display text-2xl font-bold leading-tight text-white lg:text-3xl">
                  100% Bio-Washed
                  <span className="block text-white/60">Soft Cotton</span>
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#8e909e]">
                  Ultra-soft enzyme-washed handfeel, breathable comfort, zero pilling.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {['Double-Stitched Ribbed Cuffs', 'Vertical Spine ICONIC Print'].map((pill) => (
                    <span
                      key={pill}
                      data-cs="pill"
                      className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#09090B]/60 px-3 py-1.5 text-[11px] font-medium text-white/85"
                    >
                      <span className="h-1 w-1 rounded-full bg-[#C9A84C]" />
                      {pill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* finale line: bottom-centre when stacked, left column on desktop */}
        <div
          data-cs="outro"
          className={`absolute bottom-[6%] left-0 right-0 px-6 text-center lg:bottom-auto lg:left-16 lg:right-auto lg:top-[max(8rem,18%)] lg:max-w-[20rem] lg:px-0 lg:text-left xl:left-20 ${reducedMotion ? 'hidden' : 'invisible opacity-0'}`}
        >
          <p className="mb-3 hidden text-[10px] font-medium uppercase tracking-[0.42em] text-[#C9A84C] lg:block">
            The Craft · 04
          </p>
          <p className="font-display text-xl font-bold uppercase tracking-wide text-white sm:text-2xl lg:text-3xl lg:leading-[1.02]">
            Built to hold its shape.
          </p>
          <p className="mt-2 text-[11px] uppercase tracking-[0.35em] text-[#8e909e] lg:mt-4">
            {gsm} GSM · Combed cotton · Matte black
          </p>
        </div>

        {/* stage rail (xl): active label in gold with a trailing dash */}
        {!reducedMotion && (
          <div aria-hidden="true" className="absolute right-8 top-1/2 hidden -translate-y-1/2 flex-col items-end gap-7 xl:flex 2xl:right-12">
            {STAGES.map((label, i) => (
              <div key={label} className="flex items-center gap-3">
                <span
                  data-cs-stage={i}
                  className="text-[10px] uppercase tracking-[0.3em]"
                  style={{ color: i === 0 ? GOLD : MUTED }}
                >
                  {String(i + 1).padStart(2, '0')} {label}
                </span>
                <span
                  data-cs-dash={i}
                  className="h-px w-5 origin-left bg-[#C9A84C]"
                  style={{ transform: `scaleX(${i === 0 ? 1 : 0})` }}
                />
              </div>
            ))}
          </div>
        )}

        {/* scroll hint */}
        {!reducedMotion && (
          <div data-cs="scroll-hint" aria-hidden="true" className="absolute bottom-8 left-8 hidden items-center gap-4 lg:flex xl:left-12">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-white/80" fill="none" stroke="currentColor" strokeWidth="1.25">
                <path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" />
              </svg>
            </span>
            <span className="text-[10px] uppercase tracking-[0.32em] text-white/70">Scroll</span>
          </div>
        )}

        {/* rotation readout + progress (desktop) */}
        {!reducedMotion && (
          <div aria-hidden="true" className="absolute bottom-8 right-8 hidden flex-col items-end gap-2.5 lg:flex 2xl:right-12">
            <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.32em] text-white/60">
              <span ref={degRef} className="tabular-nums text-white/85">000°</span>
              <span>/ 360° rotate</span>
            </div>
            <span className="relative h-px w-36 bg-white/[0.12]">
              <span data-cs="progress" className="absolute inset-0 origin-left bg-[#C9A84C]" style={{ transform: 'scaleX(0)' }} />
            </span>
          </div>
        )}
      </div>

      {reducedMotion && (
        <div className="mx-auto grid max-w-5xl gap-4 px-4 pb-16 sm:px-6 md:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.07] bg-[#141417] p-6">
            <p className="text-[10px] uppercase tracking-[0.35em] text-[#8e909e]">Fabric weight</p>
            <p className="mt-2 font-display text-4xl font-bold text-white">
              {gsm}
              <span className="ml-2 text-lg font-semibold text-[#C9A84C]">GSM</span>
            </p>
            <p className="mt-1 text-sm font-semibold uppercase tracking-[0.12em] text-white/90">Heavyweight Combed Cotton</p>
            <p className="mt-3 text-sm leading-relaxed text-[#8e909e]">
              Dense architectural drape engineered to hold its silhouette.
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-[#141417] p-6">
            <p className="text-[10px] uppercase tracking-[0.35em] text-[#8e909e]">Hand-feel</p>
            <p className="mt-2 font-display text-2xl font-bold text-white">
              100% Bio-Washed <span className="text-white/60">Soft Cotton</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#8e909e]">
              Ultra-soft enzyme-washed handfeel, breathable comfort, zero pilling.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {['Double-Stitched Ribbed Cuffs', 'Pre-Shrunk Matte Black'].map((pill) => (
                <span key={pill} className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] px-3 py-1.5 text-[11px] font-medium text-white/85">
                  <span className="h-1 w-1 rounded-full bg-[#C9A84C]" />
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
