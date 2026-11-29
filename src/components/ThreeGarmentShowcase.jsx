'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import gsap from 'gsap';
import {
  Sparkles,
  ShoppingBag,
  Check,
  X,
  MoveHorizontal
} from 'lucide-react';
import { useCart } from '@/context/CartContext';

// 5 Curated Wardrobe Drop Colorways
const WARDROBE_ITEMS = [
  {
    id: 'tee-black',
    name: 'ICONIC CLOTHES // PITCH BLACK',
    subtitle: 'Signature Heavyweight Drop',
    price: 1199,
    originalPrice: 1799,
    tint: 0xffffff,
    badge: 'BESTSELLER',
    fabric: '280 GSM Pure Loopknit',
  },
  {
    id: 'tee-charcoal',
    name: 'ICONIC CLOTHES // WASHED CHARCOAL',
    subtitle: 'Vintage Mineral Enzyme Wash',
    price: 1199,
    originalPrice: 1799,
    tint: 0x9494a3,
    badge: 'LIMITED ARCHIVE',
    fabric: '260 GSM French Terry',
  },
  {
    id: 'tee-bone',
    name: 'ICONIC CLOTHES // VINTAGE BONE',
    subtitle: 'Raw Minimalist Ecru Edition',
    price: 1099,
    originalPrice: 1699,
    tint: 0xf2ede4,
    badge: 'NEW DROP',
    fabric: '240 GSM Bio-Washed Cotton',
  },
  {
    id: 'tee-crimson',
    name: 'ICONIC CLOTHES // ACID CRIMSON',
    subtitle: 'High-Density Reactive Dye',
    price: 1249,
    originalPrice: 1899,
    tint: 0xd94452,
    badge: 'LIMITED DROP',
    fabric: '280 GSM Compact Loopknit',
  },
  {
    id: 'tee-slate',
    name: 'ICONIC CLOTHES // SLATE BLUE',
    subtitle: 'Subculture Atelier Colorway',
    price: 1149,
    originalPrice: 1749,
    tint: 0x64748b,
    badge: 'CORE DROP',
    fabric: '250 GSM Heavy Jersey',
  },
];

export default function ThreeGarmentShowcase({
  modelUrl = '/models/model_optimized.glb',
}) {
  const mountRef = useRef(null);
  const { addToCart } = useCart();

  // State
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [addedToCart, setAddedToCart] = useState(false);

  // References for scene & dynamic physics interpolation
  const selectedIndexRef = useRef(null);
  const cameraRef = useRef(null);
  const teesRef = useRef([]);
  const clickableMeshesRef = useRef([]);

  useEffect(() => {
    selectedIndexRef.current = selectedIndex;
  }, [selectedIndex]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || container.offsetWidth || 1200;
    const height = container.clientHeight || container.offsetHeight || 620;

    // 1. Scene
    const scene = new THREE.Scene();

    // 2. Camera: Fixed showroom perspective (NO WHOLE SCENE ROTATION)
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.05, 3.6);
    camera.lookAt(0, 0.05, 0);
    cameraRef.current = camera;

    // 3. WebGL Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 4. Studio Multi-Point Lighting (Fixed showroom lights)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x333344, 1.6);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    const frontKey = new THREE.DirectionalLight(0xffffff, 2.8);
    frontKey.position.set(2, 4, 4);
    scene.add(frontKey);

    const fillLeft = new THREE.DirectionalLight(0xdbeafe, 1.8);
    fillLeft.position.set(-4, 2, 3);
    scene.add(fillLeft);

    const rimBack = new THREE.DirectionalLight(0xffffff, 3.2);
    rimBack.position.set(0, 4, -4);
    scene.add(rimBack);

    const bottomBounce = new THREE.DirectionalLight(0x778899, 1.2);
    bottomBounce.position.set(0, -3, 2);
    scene.add(bottomBounce);

    // 5. Extended Wardrobe Rail & Cables (Extra length so sliding tees stay on the bar!)
    const railGeo = new THREE.CylinderGeometry(0.016, 0.016, 4.0, 32);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xdddddd,
      metalness: 0.95,
      roughness: 0.15,
    });
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 0.98, 0); // Where hanger hooks sit
    scene.add(rail);

    // Rail End Caps
    const endCapGeo = new THREE.SphereGeometry(0.026, 16, 16);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x222226, metalness: 0.8, roughness: 0.2 });
    const capLeft = new THREE.Mesh(endCapGeo, capMat);
    capLeft.position.set(-2.0, 0.98, 0);
    scene.add(capLeft);

    const capRight = new THREE.Mesh(endCapGeo, capMat);
    capRight.position.set(2.0, 0.98, 0);
    scene.add(capRight);

    // Suspension Cables to Ceiling
    const cableGeo = new THREE.CylinderGeometry(0.004, 0.004, 2.5, 16);
    const cableMat = new THREE.MeshBasicMaterial({ color: 0x888899 });

    const cable1 = new THREE.Mesh(cableGeo, cableMat);
    cable1.position.set(-1.45, 2.2, 0);
    scene.add(cable1);

    const cable2 = new THREE.Mesh(cableGeo, cableMat);
    cable2.position.set(1.45, 2.2, 0);
    scene.add(cable2);

    // 6. ResizeObserver for responsive sizing
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    // 7. Load GLB Model & Clone Across the Wardrobe (Optimized Meshopt & WebP)
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    teesRef.current = [];
    clickableMeshesRef.current = [];

    loader.load(
      modelUrl,
      (gltf) => {
        const baseModel = gltf.scene;

        // Auto-scale base model to 1.8 units height
        const box = new THREE.Box3().setFromObject(baseModel);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 1.8 / maxDim;
        baseModel.scale.setScalar(scale);

        // Center base geometry origin
        const cBox = new THREE.Box3().setFromObject(baseModel);
        const center = cBox.getCenter(new THREE.Vector3());
        baseModel.position.x = -center.x;
        baseModel.position.y = -center.y;
        baseModel.position.z = -center.z;

        // Align built-in hanger hook directly on the rail at y = 0.98
        const finalBox = new THREE.Box3().setFromObject(baseModel);
        const hangerTopY = finalBox.max.y;
        const yOffset = 0.98 - hangerTopY;

        // 5 T-shirts hanging side by side at sideways angle (-47°)
        const teeCount = WARDROBE_ITEMS.length;
        const spacing = 0.56;
        const defaultSideAngle = -Math.PI / 3.8;

        WARDROBE_ITEMS.forEach((item, i) => {
          const teeGroup = new THREE.Group();
          const teeClone = baseModel.clone(true);

          teeClone.traverse((child) => {
            if (child.isMesh && child.material) {
              child.material = child.material.clone();
              child.material.side = THREE.DoubleSide;
              child.material.color = new THREE.Color(item.tint);
              child.material.metalness = 0.0;
              child.material.roughness = 0.7;
              child.material.needsUpdate = true;

              child.userData = { teeIndex: i };
              clickableMeshesRef.current.push(child);
            }
          });

          teeGroup.add(teeClone);

          const xPos = (i - (teeCount - 1) / 2) * spacing;
          const yPos = yOffset;
          const zPos = 0;

          teeGroup.position.set(xPos, yPos, zPos);
          teeGroup.rotation.y = defaultSideAngle;

          scene.add(teeGroup);

          teesRef.current.push({
            index: i,
            data: item,
            group: teeGroup,
            baseX: xPos,
            baseY: yPos,
            baseZ: zPos,
            targetX: xPos,
            targetY: yPos,
            targetZ: zPos,
            baseRotY: defaultSideAngle,
            targetRotY: defaultSideAngle,
            targetRotZ: 0, // Hanger reactive tilt/sway
          });
        });

        setIsLoaded(true);
        setLoadingProgress(100);
      },
      (xhr) => {
        if (xhr.lengthComputable) {
          const percent = Math.round((xhr.loaded / xhr.total) * 100);
          setLoadingProgress(percent);
        }
      },
      (err) => {
        console.error('Error loading 3D wardrobe:', err);
        setLoadError('Failed to load wardrobe model.');
      }
    );

    // 8. Dynamic Wardrobe Collision & Smooth Hanger Sliding System
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    let isPointerDown = false;
    let startPointerX = 0;
    let lastPointerX = 0;
    let activePointerTeeIndex = null;
    let hasDragged = false;

    const onPointerDown = (event) => {
      isPointerDown = true;
      startPointerX = event.clientX;
      lastPointerX = event.clientX;
      hasDragged = false;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(clickableMeshesRef.current, true);

      if (intersects.length > 0) {
        activePointerTeeIndex = intersects[0].object.userData?.teeIndex;
      } else {
        activePointerTeeIndex = null;
      }
    };

    const onPointerMove = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      if (isPointerDown) {
        const deltaX = event.clientX - lastPointerX;
        lastPointerX = event.clientX;

        if (Math.abs(event.clientX - startPointerX) > 4) {
          hasDragged = true;
        }

        const isFocusMode = selectedIndexRef.current !== null;
        const targetIdx = isFocusMode ? selectedIndexRef.current : activePointerTeeIndex;

        if (targetIdx !== null && teesRef.current[targetIdx]) {
          const draggedTee = teesRef.current[targetIdx];

          // Rotate the dragged t-shirt
          draggedTee.group.rotation.y += deltaX * 0.015;

          // DYNAMIC WARDROBE COLLISION & SLIDING ON THE RAIL
          // When a t-shirt on the rack rotates, its projected width increases.
          // Slide neighboring t-shirts along the rail to create real clearance!
          if (!isFocusMode) {
            const angleDiff = Math.abs(draggedTee.group.rotation.y - draggedTee.baseRotY);
            // Dynamic push amount proportional to rotation swing
            const pushMagnitude = Math.min(Math.sin(angleDiff * 0.5) * 0.55, 0.45);

            teesRef.current.forEach((neighbor) => {
              if (neighbor.index !== targetIdx) {
                const isLeft = neighbor.index < targetIdx;
                // Closeness factor: direct neighbors get pushed more, outer ones get pushed along
                const orderDist = Math.abs(neighbor.index - targetIdx);
                const pushAmount = (isLeft ? -1 : 1) * (pushMagnitude / orderDist) * 1.1;

                // Push neighbor along the rail
                neighbor.targetX = neighbor.baseX + pushAmount;

                // Reactive hanger tilt: touching neighbor sways slightly away!
                const tiltSign = isLeft ? 0.08 : -0.08;
                neighbor.targetRotZ = tiltSign * (pushMagnitude / orderDist);
              }
            });
          }
        }
      } else {
        // Hover pointer cursor
        raycaster.setFromCamera(pointer, camera);
        const intersects = raycaster.intersectObjects(clickableMeshesRef.current, true);
        if (intersects.length > 0) {
          container.style.cursor = 'grab';
        } else {
          container.style.cursor = 'default';
        }
      }
    };

    const onPointerUp = () => {
      isPointerDown = false;

      // When letting go of drag on the rack, smoothly return neighbors to resting positions
      if (selectedIndexRef.current === null) {
        teesRef.current.forEach((t) => {
          t.targetX = t.baseX;
          t.targetZ = t.baseZ;
          t.targetRotZ = 0;
        });
      }

      if (!hasDragged) {
        // Clean Click
        if (activePointerTeeIndex !== null) {
          focusTee(activePointerTeeIndex);
        } else {
          resetWardrobe();
        }
      }
      activePointerTeeIndex = null;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // 9. Animation Render Loop with 60 FPS Buttery Smooth Physics
    let animationFrameId;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      // Smoothly interpolate positions & hanger tilts of all t-shirts every frame
      teesRef.current.forEach((tee) => {
        // Position lerp (smoothly slide along rail)
        tee.group.position.x += (tee.targetX - tee.group.position.x) * 0.12;
        tee.group.position.y += (tee.targetY - tee.group.position.y) * 0.12;
        tee.group.position.z += (tee.targetZ - tee.group.position.z) * 0.12;

        // Hanger sway lerp (gentle reactionary tilt)
        tee.group.rotation.z += (tee.targetRotZ - tee.group.rotation.z) * 0.10;
      });

      renderer.render(scene, camera);
    };
    animate();

    // 10. Cleanup
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [modelUrl]);

  // Focus and Zoom in on Clicked T-shirt (Smooth Wardrobe Parting & Left View)
  const focusTee = (index) => {
    if (selectedIndex === index) {
      resetWardrobe();
      return;
    }

    setSelectedIndex(index);

    const camera = cameraRef.current;
    const allTees = teesRef.current;
    if (!camera || allTees.length === 0) return;

    allTees.forEach((tee) => {
      if (tee.index === index) {
        // Pull clicked tee forward into the spotlight and face directly front (0°)
        // Lower y slightly to -0.15 and set z to 0.45 so the entire garment (hanger hook to bottom hem) fits comfortably
        tee.targetX = 0;
        tee.targetY = -0.15;
        tee.targetZ = 0.45;
        tee.targetRotZ = 0;

        gsap.to(tee.group.rotation, {
          y: 0, // Face front towards user
          duration: 0.85,
          ease: 'power3.out',
        });
      } else {
        // Other tees on the rail part wide left and right to give maximum clearance!
        const dir = tee.index < index ? -1 : 1;
        tee.targetX = tee.baseX + dir * 0.65;
        tee.targetY = tee.baseY;
        tee.targetZ = -0.40; // Push slightly into the background
        tee.targetRotZ = 0;

        gsap.to(tee.group.rotation, {
          y: tee.baseRotY, // Maintain sideways wardrobe angle
          duration: 0.75,
          ease: 'power2.out',
        });
      }
    });

    // Smooth camera glide forward (perfect framing: entire t-shirt with wooden hanger and hem fully visible)
    gsap.to(camera.position, {
      x: 0,
      y: -0.05,
      z: 3.2,
      duration: 0.85,
      ease: 'power3.out',
    });
  };

  // Return all t-shirts smoothly to their natural wardrobe hanging slots
  const resetWardrobe = () => {
    setSelectedIndex(null);

    const camera = cameraRef.current;
    const allTees = teesRef.current;
    if (!camera || allTees.length === 0) return;

    allTees.forEach((tee) => {
      tee.targetX = tee.baseX;
      tee.targetY = tee.baseY;
      tee.targetZ = tee.baseZ;
      tee.targetRotZ = 0;

      gsap.to(tee.group.rotation, {
        y: tee.baseRotY, // Back to natural sideways wardrobe angle (-47°)
        duration: 0.8,
        ease: 'power3.out',
      });
    });

    // Camera zooms back out to full wardrobe rack view
    gsap.to(camera.position, {
      x: 0,
      y: 0.05,
      z: 3.6,
      duration: 0.8,
      ease: 'power3.out',
    });
  };

  // Add currently focused piece to bag
  const handleQuickAdd = () => {
    if (selectedIndex === null) return;
    const activeItem = WARDROBE_ITEMS[selectedIndex];

    addToCart(
      {
        id: activeItem.id,
        name: activeItem.name,
        price: activeItem.price,
        image: '/models/texture_0.png',
      },
      activeItem.name.split('// ')[1] || 'Pitch Black',
      'L',
      1
    );
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  };

  const selectedItem = selectedIndex !== null ? WARDROBE_ITEMS[selectedIndex] : null;

  return (
    <section className="relative w-full min-h-[90vh] sm:min-h-screen bg-[#07070a] text-white overflow-hidden flex flex-col justify-between pt-32 sm:pt-40 pb-8 select-none border-b border-white/10">
      
      {/* ================= 1. CINEMATIC LUXURY SHOWROOM ATMOSPHERE ================= */}
      {/* Overhead Volumetric Spotlight beaming directly onto the rack */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[650px] pointer-events-none transition-opacity duration-1000"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(255, 255, 255, 0.20) 0%, rgba(99, 102, 241, 0.08) 45%, transparent 75%)',
        }}
      />

      {/* Cyberpunk Darkroom Glows */}
      <div className="absolute top-1/4 -left-48 w-[450px] h-[450px] bg-blue-600/10 rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute top-1/3 -right-48 w-[450px] h-[450px] bg-purple-600/10 rounded-full blur-[160px] pointer-events-none" />

      {/* Runway Wall Backdrop Watermark */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden select-none">
        <span className="text-[15vw] font-black tracking-tighter text-white/[0.015] uppercase whitespace-nowrap font-sans">
          ICONIC WARDROBE
        </span>
      </div>

      {/* Ground Perspective Floor Grid */}
      <div
        className="absolute bottom-0 inset-x-0 h-44 pointer-events-none opacity-25"
        style={{
          background:
            'linear-gradient(to top, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          transform: 'perspective(400px) rotateX(68deg)',
          transformOrigin: 'bottom center',
        }}
      />

      {/* ================= 2. CLEAN EDITORIAL HEADER (NO NAVBAR OVERLAP) ================= */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 w-full text-center space-y-2 pointer-events-none mt-2 sm:mt-4">
        {/* <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-white/[0.06] border border-white/15 backdrop-blur-md text-[10px] sm:text-[11px] font-mono font-bold tracking-[0.25em] text-neutral-300 uppercase shadow-2xl">
          <Sparkles className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
          <span>PHYSICAL EXHIBIT // 3D WARDROBE RACK</span>
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black uppercase tracking-[0.05em] text-white leading-none font-sans drop-shadow-2xl">
          THE ATELIER WARDROBE
        </h1> */}

        <div className="flex items-center justify-center space-x-2 text-[11px] sm:text-xs text-neutral-400 font-mono tracking-wider max-w-lg mx-auto">
          <MoveHorizontal className="w-3.5 h-3.5 text-blue-400" />
          {selectedIndex !== null ? (
            <span className="text-blue-400 font-semibold animate-pulse">
              INSPECTING: {selectedItem?.name} • DRAG T-SHIRT TO ROTATE • CLICK TO RETURN
            </span>
          ) : (
            <span>
              Dynamic wardrobe rack. <strong className="text-white">Click any t-shirt</strong> to pull it front-facing.
            </span>
          )}
        </div>
      </div>

      {/* ================= 3. 3D WEBGL WARDROBE CANVAS ================= */}
      <div className="relative flex-1 w-full min-h-[520px] sm:min-h-[620px] flex items-center justify-center my-auto">
        
        {/* Loading Progress */}
        {!isLoaded && !loadError && (
          <div className="absolute inset-0 z-30 bg-[#07070a]/90 backdrop-blur-md flex flex-col items-center justify-center p-6 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-[0.45em] text-center inline-block iconic-shine pl-2">
              ICONIC
            </h2>
            <div className="w-56 h-1 bg-white/10 rounded-full overflow-hidden relative">
              <div
                className="h-full bg-white transition-all duration-200"
                style={{ width: `${Math.max(loadingProgress, 8)}%` }}
              />
            </div>
            <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-neutral-400">
              BUILDING 3D WARDROBE EXHIBIT... {loadingProgress}%
            </p>
          </div>
        )}

        {/* Load Error Fallback */}
        {loadError && (
          <div className="absolute inset-0 z-30 bg-[#07070a]/95 flex flex-col items-center justify-center p-6 space-y-2 text-center">
            <p className="text-xs font-mono text-rose-400 uppercase tracking-widest">{loadError}</p>
          </div>
        )}

        {/* The Three.js WebGL Mount Element */}
        <div
          ref={mountRef}
          className="w-full h-full min-h-[520px] sm:min-h-[620px] relative select-none"
        />

        {/* ================= 4. SLEEK MINIMAL SELECTED PIECE FLOATING PILL ================= */}
        {selectedItem && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center space-x-3 p-2 pr-3 rounded-full bg-black/85 border border-white/20 backdrop-blur-xl shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-mono font-bold uppercase tracking-wider text-white">
              {selectedItem.badge}
            </div>

            <div className="text-left pr-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                {selectedItem.name}
              </h4>
              <p className="text-[10px] text-neutral-400 font-mono">
                ₹{selectedItem.price} • {selectedItem.fabric}
              </p>
            </div>

            {/* Quick Add Button */}
            <button
              type="button"
              onClick={handleQuickAdd}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-full bg-white text-black font-bold text-xs uppercase tracking-wider hover:bg-neutral-200 transition-colors active:scale-95 shadow-lg"
            >
              {addedToCart ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>ADDED</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>ADD TO BAG</span>
                </>
              )}
            </button>

            {/* Return to Wardrobe Button */}
            <button
              type="button"
              onClick={resetWardrobe}
              title="Return to Wardrobe Rack"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

      </div>

      {/* ================= 5. BOTTOM MINIMAL SPECS FOOTER ================= */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 w-full flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono text-neutral-400 border-t border-white/10 pt-4">
        <div className="flex items-center space-x-3">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="uppercase tracking-widest text-neutral-300">
            DYNAMIC WARDROBE PARTING // HANGERS SLIDE TO CLEAR WAY
          </span>
        </div>

        <div className="flex items-center space-x-4 text-[10px] sm:text-[11px]">
          <span>5 SIGNATURE COLORWAYS</span>
          <span>•</span>
          <span>100% FRENCH TERRY</span>
          <span>•</span>
          <span>4K PUFF GRAPHICS</span>
        </div>
      </div>

    </section>
  );
}
