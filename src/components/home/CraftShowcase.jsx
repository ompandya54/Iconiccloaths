'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Fabric weight shown in the first callout. Override per-product with the `gsm` prop. */
export const DEFAULT_GSM = 260;

const MODEL_URL = '/models/black-fullsleeve-tee.glb';

const STAGES = ['Silhouette', 'Weight', 'Hand-feel', 'Form'];

/*
 * Camera choreography, in timeline time (0 → 1 maps to the section's scroll range).
 * lx/ly/lz: point on the garment (model space) the camera aims at.
 * dist: multiple of the distance that frames the whole shirt.
 * elev: camera elevation in radians (positive looks down onto the collar).
 */
const SHOT_FULL = { rotY: 0, dist: 1, lx: 0, ly: 0, lz: 0, elev: 0, idle: 1 };
const SHOT_CHEST = { rotY: -0.58, dist: 0.54, lx: 0.02, ly: 0.1, lz: 0.08, elev: 0.05, idle: 0 };
const SHOT_COLLAR = { rotY: -0.22, dist: 0.3, lx: 0.0, ly: 0.34, lz: 0.03, elev: 0.32, idle: 0 };
const SHOT_CUFF = { rotY: -0.75, dist: 0.25, lx: 0.56, ly: -0.2, lz: 0.04, elev: 0.08, idle: 0 };

export default function CraftShowcase({ gsm = DEFAULT_GSM }) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const canvasHostRef = useRef(null);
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
    let THREE = null;
    let baseDist = 3;
    let isMobile = false;
    let resizeObserver = null;
    let bodyObserver = null;
    let intersection = null;
    let refreshTimer = 0;
    let lenisOff = null;
    let lenisPoll = 0;

    // Animated values; GSAP writes them, the render loop reads them.
    const shot = { ...SHOT_FULL };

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

      // 0–20 %: centred intro (hold). Intro title leaves as the turn begins.
      tl.to(q('[data-cs="intro"]'), { autoAlpha: 0, y: -28, duration: 0.06 }, 0.17);
      tl.to(q('[data-cs="ground"]'), { autoAlpha: 0, duration: 0.08 }, 0.2);

      // 20–45 %: rotate + zoom to chest, GSM callout
      tl.to(shot, { ...SHOT_CHEST, duration: 0.25 }, 0.2);
      tl.fromTo(
        q('[data-cs="gsm"]'),
        { autoAlpha: 0, y: 26 },
        { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power3.out' },
        0.27
      );
      tl.fromTo(
        q('[data-cs="gsm-line"]'),
        { scaleX: 0, scaleY: 0 },
        { scaleX: 1, scaleY: 1, duration: 0.05, ease: 'power2.out' },
        0.31
      );
      tl.to(q('[data-cs="gsm"]'), { autoAlpha: 0, y: -22, duration: 0.05 }, 0.43);

      // 45–75 %: collar close-up, then sweep to the ribbed cuff; cotton callouts
      tl.to(shot, { ...SHOT_COLLAR, duration: 0.13 }, 0.45);
      tl.to(shot, { ...SHOT_CUFF, duration: 0.15 }, 0.59);
      tl.fromTo(
        q('[data-cs="cotton"]'),
        { autoAlpha: 0, y: 26 },
        { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power3.out' },
        0.48
      );
      tl.fromTo(
        q('[data-cs="pill"]'),
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.04, stagger: 0.03, ease: 'power3.out' },
        0.55
      );
      tl.to(q('[data-cs="cotton"]'), { autoAlpha: 0, y: -22, duration: 0.05 }, 0.72);

      // 75–100 %: zoom out, straighten, re-centre (held for the last 5 %)
      tl.to(shot, { ...SHOT_FULL, duration: 0.2 }, 0.75);
      tl.to(q('[data-cs="ground"]'), { autoAlpha: 1, duration: 0.1 }, 0.82);
      tl.fromTo(
        q('[data-cs="outro"]'),
        { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, duration: 0.06, ease: 'power3.out' },
        0.88
      );

      // progress rail + stage labels
      tl.fromTo(
        q('[data-cs="rail-fill"]'),
        { scaleY: 0 },
        { scaleY: 1, duration: 1, ease: 'none' },
        0
      );
      [0, 0.2, 0.45, 0.75].forEach((at, i) => {
        tl.to(q(`[data-cs-stage="${i}"]`), { color: '#d4af37', duration: 0.02, ease: 'none' }, at);
        if (i > 0) {
          tl.to(q(`[data-cs-stage="${i - 1}"]`), { color: '#5b5d69', duration: 0.02, ease: 'none' }, at);
        }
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
      isMobile = w < 768;
      const half = THREE.MathUtils.degToRad(vFov / 2);
      const distH = modelSize.h / 2 / Math.tan(half);
      const distW = modelSize.w / 2 / (Math.tan(half) * aspect);
      baseDist = isMobile ? Math.max(distH * 1.45, distW * 1.1) : Math.max(distH * 1.55, distW * 1.2);
    };

    const resize = () => {
      if (!renderer) return;
      const { clientWidth: w, clientHeight: h } = host;
      // Lighter on phones: cap DPR at 1.5 below md, 2 elsewhere.
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 768 ? 1.5 : 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      frameFor(w, h);
      renderFrame(performance.now());
    };

    const target = { x: 0, y: 0, z: 0 };
    let tmpVec = null;
    let tmpEuler = null;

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

      const d = baseDist * shot.dist;
      // On mobile keep the shirt in the upper/middle frame, leaving room for cards below.
      const visH = 2 * d * Math.tan(THREE.MathUtils.degToRad(vFov / 2));
      const frameShift = isMobile ? -visH * 0.08 : visH * 0.025;

      camera.position.set(
        target.x,
        target.y + Math.sin(shot.elev) * d + frameShift,
        target.z + Math.cos(shot.elev) * d
      );
      camera.lookAt(target.x, target.y + frameShift, target.z);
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

    // Generates tileable, mipmapped cotton jersey knit + rib normal/roughness maps (avoids close-up moire).
    const createCottonMaps = (isRib, maxAniso) => {
      const size = 256;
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
          const grain = (hash(x, y) - 0.5) * 0.22 + (hash(x >> 1, y >> 1) - 0.5) * 0.16;
          let h;
          if (isRib) {
            const rib = Math.cos(u * twoPi * 24) * 0.55;
            const course = Math.sin(v * twoPi * 36) * 0.18;
            h = rib + course + grain * 0.65;
          } else {
            // Subtle single-jersey V-knit weave + organic combed-cotton micro-slub
            const wale = Math.cos(u * twoPi * 32 + Math.sin(v * twoPi * 24) * 0.65) * 0.34;
            const course = Math.sin(v * twoPi * 24) * 0.22;
            const slub = Math.sin(u * twoPi * 4 + v * twoPi * 2) * 0.08;
            h = wale + course + slub + grain;
          }
          heights[y * size + x] = h;
        }
      }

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

      const strength = isRib ? 1.35 : 0.85;
      for (let y = 0; y < size; y++) {
        const ym = (y - 1 + size) % size;
        const yp = (y + 1) % size;
        for (let x = 0; x < size; x++) {
          const xm = (x - 1 + size) % size;
          const xp = (x + 1) % size;
          const idx = y * size + x;
          const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
          const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
          const len = Math.hypot(-dx, -dy, 1);
          const p = idx * 4;

          normImg.data[p] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
          normImg.data[p + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
          normImg.data[p + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
          normImg.data[p + 3] = 255;

          const rVal = Math.max(216, Math.min(242, Math.round(229 - heights[idx] * 12)));
          roughImg.data[p] = rVal;
          roughImg.data[p + 1] = rVal;
          roughImg.data[p + 2] = rVal;
          roughImg.data[p + 3] = 255;
        }
      }
      normCtx.putImageData(normImg, 0, 0);
      roughCtx.putImageData(roughImg, 0, 0);

      const repeat = isRib ? 10 : 14;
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
        normalMap: makeTex(normCanvas, false),
        roughnessMap: makeTex(roughCanvas, false),
      };
    };

    let sharedBodyMaps = null;
    let sharedRibMaps = null;

    const tuneMaterial = (src, meshName, maxAniso) => {
      const isRib = /rib|neck|rip_/i.test(`${src.name || ''} ${meshName || ''}`);
      if (isRib && !sharedRibMaps) sharedRibMaps = createCottonMaps(true, maxAniso);
      if (!isRib && !sharedBodyMaps) sharedBodyMaps = createCottonMaps(false, maxAniso);
      const fallbackMaps = isRib ? sharedRibMaps : sharedBodyMaps;

      const normalMap = src.normalMap || fallbackMaps.normalMap;
      const roughnessMap = src.roughnessMap || fallbackMaps.roughnessMap;

      const mat = new THREE.MeshPhysicalMaterial({
        name: src.name,
        color: new THREE.Color(isRib ? '#09090b' : '#0c0c0e'),
        metalness: 0,
        // Roughness map carries subtle knit variation (~0.85–0.95).
        roughness: 1,
        roughnessMap,
        normalMap,
        normalScale: new THREE.Vector2(isRib ? 0.38 : 0.25, isRib ? 0.38 : 0.25),
        sheen: 0.28,
        sheenRoughness: 0.9,
        sheenColor: new THREE.Color('#202024'),
        specularIntensity: 0.14,
        envMapIntensity: 0.42,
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

    (async () => {
      const [threeMod, { GLTFLoader }, { RoomEnvironment }] = await Promise.all([
        import('three'),
        import('three/examples/jsm/loaders/GLTFLoader.js'),
        import('three/examples/jsm/environments/RoomEnvironment.js'),
      ]);
      if (disposed) return;
      THREE = threeMod;
      tmpVec = new THREE.Vector3();
      tmpEuler = new THREE.Euler();

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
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
      scene.environmentIntensity = 0.35;

      // 3-point luxury fashion studio lighting (neutral rims keep black cotton deep & true)
      const key = new THREE.DirectionalLight('#fff6ea', 2.8); // warm key, front-left high
      key.position.set(-2.2, 2.4, 3.0);
      const fill = new THREE.DirectionalLight('#f4f5f8', 0.85); // soft fill, front-right low
      fill.position.set(2.6, 0.2, 2.4);
      const rimR = new THREE.DirectionalLight('#eef1f6', 2.2); // neutral rim behind right shoulder
      rimR.position.set(2.4, 2.2, -2.6);
      const rimL = new THREE.DirectionalLight('#e6e9f0', 1.6); // neutral rim behind left sleeve
      rimL.position.set(-2.6, 0.8, -2.2);
      const top = new THREE.SpotLight('#ffffff', 4.8, 8, Math.PI / 7, 0.85, 1.2); // soft halo over shoulders
      top.position.set(0, 3.2, 0.6);
      scene.add(key, fill, rimR, rimL, top, top.target, new THREE.HemisphereLight('#1a1b20', '#050506', 0.55));

      pivot = new THREE.Group();
      scene.add(pivot);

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

  return (
    <section
      ref={sectionRef}
      aria-label="The craft: heavyweight black full-sleeve tee"
      className={`relative bg-[#08080a] ${reducedMotion ? '' : 'h-[440vh]'}`}
    >
      <div
        ref={stageRef}
        className={`${reducedMotion ? 'relative' : 'sticky top-0'} h-[100svh] min-h-[560px] w-full overflow-hidden`}
      >
        {/* studio backdrop: soft key spot + vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 55% 60% at 50% 46%, rgba(255,244,228,0.075) 0%, rgba(255,244,228,0.025) 38%, rgba(8,8,10,0) 70%), radial-gradient(ellipse 120% 90% at 50% 50%, rgba(8,8,10,0) 55%, rgba(0,0,0,0.65) 100%)',
          }}
        />
        <div
          data-cs="ground"
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[66%] md:top-[78%] h-10 w-[46%] max-w-[520px] -translate-x-1/2 rounded-[50%] blur-2xl"
          style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.9), rgba(0,0,0,0) 70%)' }}
        />

        {/* 3D canvas */}
        <div ref={canvasHostRef} className="pointer-events-none absolute inset-0" />

        {/* loader */}
        {(loading || failed) && (
          <div className="absolute inset-0 flex items-center justify-center" role="status" aria-live="polite">
            <div className="flex flex-col items-center gap-5">
              {loading ? (
                <>
                  <div className="relative h-[200px] w-[260px] animate-pulse sm:h-[240px] sm:w-[320px]">
                    {/* tee-shaped skeleton */}
                    <svg viewBox="0 0 160 120" className="h-full w-full text-[#121216]" fill="currentColor">
                      <path d="M62 8c4 5 10 7 18 7s14-2 18-7l22 8 4 2 30 62-12 6-26-44v70H44V40L18 86 6 80 36 18l4-2z" />
                    </svg>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="h-4 w-4 animate-spin rounded-full border border-[#24242e] border-t-[#d4af37]" />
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

        {/* intro title */}
        <div
          data-cs="intro"
          className="absolute left-0 right-0 top-[6.25rem] px-6 text-center md:left-10 md:right-auto md:top-[max(8rem,16%)] md:max-w-sm md:px-0 md:text-left lg:left-16"
        >
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.42em] text-[#d4af37]">
            The Craft · 01
          </p>
          <h2 className="font-display text-3xl font-bold uppercase leading-[0.95] text-white sm:text-4xl lg:text-5xl">
            Black,
            <br className="hidden md:block" /> Full Sleeve.
          </h2>
          <p className="mx-auto mt-4 hidden max-w-[19rem] text-sm leading-relaxed text-[#8e909e] sm:block md:mx-0">
            One garment, engineered from the yarn up. Scroll to take it apart.
          </p>
        </div>

        {!reducedMotion && (
        <>
        {/* callout 1: GSM */}
        <div className="absolute bottom-6 left-4 right-4 md:bottom-auto md:left-auto md:right-10 md:top-1/2 md:w-[340px] md:-translate-y-1/2 lg:right-16 xl:right-40 2xl:right-44">
          <div data-cs="gsm" className="invisible relative rounded-2xl opacity-0 border border-[#24242e] bg-[#121216]/85 p-5 backdrop-blur-md md:p-6">
            {/* pointer line: up on mobile, left on desktop */}
            <span
              data-cs="gsm-line"
              aria-hidden="true"
              className="absolute bottom-full left-8 h-12 w-px origin-bottom bg-gradient-to-t from-[#d4af37]/80 to-transparent md:bottom-auto md:left-auto md:right-full md:top-1/2 md:h-px md:w-[clamp(48px,9vw,140px)] md:origin-right md:bg-gradient-to-l"
            >
              <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#d4af37] shadow-[0_0_12px_rgba(212,175,55,0.8)] md:-left-1 md:left-auto md:top-1/2 md:-translate-x-0 md:-translate-y-1/2" />
            </span>
            <p className="text-[10px] uppercase tracking-[0.35em] text-[#8e909e]">Fabric weight</p>
            <p className="mt-2 font-display text-4xl font-bold text-white md:text-5xl">
              {gsm}
              <span className="ml-2 text-lg font-semibold text-[#d4af37] md:text-xl">GSM</span>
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
        <div className="absolute bottom-6 left-4 right-4 md:bottom-auto md:left-10 md:right-auto md:top-1/2 md:w-[360px] md:-translate-y-1/2 lg:left-16">
          <div data-cs="cotton" className="invisible opacity-0 rounded-2xl border border-[#24242e] bg-[#121216]/85 p-5 backdrop-blur-md md:p-6">
            <p className="text-[10px] uppercase tracking-[0.35em] text-[#8e909e]">Hand-feel</p>
            <p className="mt-2 font-display text-2xl font-bold leading-tight text-white md:text-3xl">
              100% Bio-Washed
              <span className="block text-[#d4af37]">Soft Cotton</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#8e909e]">
              Ultra-soft enzyme-washed handfeel, breathable comfort, zero pilling.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {['Double-Stitched Ribbed Cuffs', 'Pre-Shrunk Matte Black'].map((pill) => (
                <span
                  key={pill}
                  data-cs="pill"
                  className="inline-flex items-center gap-2 rounded-full border border-[#24242e] bg-[#08080a]/70 px-3 py-1.5 text-[11px] font-medium text-white/85"
                >
                  <span className="h-1 w-1 rounded-full bg-[#d4af37]" />
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </div>

        </>
        )}

        {/* finale line */}
        <div
          data-cs="outro"
          className={`absolute bottom-[7%] left-0 right-0 px-6 text-center ${reducedMotion ? 'hidden' : 'invisible opacity-0'}`}
        >
          <p className="font-display text-xl font-bold uppercase tracking-wide text-white sm:text-2xl">
            Built to hold its shape.
          </p>
          <p className="mt-2 text-[11px] uppercase tracking-[0.35em] text-[#8e909e]">
            {gsm} GSM · Combed cotton · Matte black
          </p>
        </div>

        {/* progress rail (desktop) */}
        {!reducedMotion && (
          <div aria-hidden="true" className="absolute right-6 top-1/2 hidden -translate-y-1/2 items-center gap-4 xl:flex">
            <div className="flex flex-col gap-7 text-right">
              {STAGES.map((label, i) => (
                <span
                  key={label}
                  data-cs-stage={i}
                  className="text-[10px] uppercase tracking-[0.3em]"
                  style={{ color: i === 0 ? '#d4af37' : '#5b5d69' }}
                >
                  {String(i + 1).padStart(2, '0')} {label}
                </span>
              ))}
            </div>
            <div className="relative h-40 w-px bg-[#24242e]">
              <span data-cs="rail-fill" className="absolute inset-0 origin-top bg-[#d4af37]" style={{ transform: 'scaleY(0)' }} />
            </div>
          </div>
        )}
      </div>

      {reducedMotion && (
        <div className="mx-auto grid max-w-5xl gap-4 px-4 pb-16 sm:px-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#24242e] bg-[#121216] p-6">
            <p className="text-[10px] uppercase tracking-[0.35em] text-[#8e909e]">Fabric weight</p>
            <p className="mt-2 font-display text-4xl font-bold text-white">
              {gsm}
              <span className="ml-2 text-lg font-semibold text-[#d4af37]">GSM</span>
            </p>
            <p className="mt-1 text-sm font-semibold uppercase tracking-[0.12em] text-white/90">Heavyweight Combed Cotton</p>
            <p className="mt-3 text-sm leading-relaxed text-[#8e909e]">
              Dense architectural drape engineered to hold its silhouette.
            </p>
          </div>
          <div className="rounded-2xl border border-[#24242e] bg-[#121216] p-6">
            <p className="text-[10px] uppercase tracking-[0.35em] text-[#8e909e]">Hand-feel</p>
            <p className="mt-2 font-display text-2xl font-bold text-white">
              100% Bio-Washed <span className="text-[#d4af37]">Soft Cotton</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#8e909e]">
              Ultra-soft enzyme-washed handfeel, breathable comfort, zero pilling.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {['Double-Stitched Ribbed Cuffs', 'Pre-Shrunk Matte Black'].map((pill) => (
                <span key={pill} className="inline-flex items-center gap-2 rounded-full border border-[#24242e] px-3 py-1.5 text-[11px] font-medium text-white/85">
                  <span className="h-1 w-1 rounded-full bg-[#d4af37]" />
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
