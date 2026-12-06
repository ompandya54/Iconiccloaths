'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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
    tint: 0x1e2026,
    dyeStrength: 0.0, // Keep original pitch black texture + lift shadow folds slightly
    badge: 'BESTSELLER',
    fabric: '280 GSM Pure Loopknit',
  },
  {
    id: 'tee-charcoal',
    name: 'ICONIC CLOTHES // WASHED CHARCOAL',
    subtitle: 'Vintage Mineral Enzyme Wash',
    price: 1199,
    originalPrice: 1799,
    tint: 0x454854,
    dyeStrength: 1.0,
    badge: 'LIMITED ARCHIVE',
    fabric: '260 GSM French Terry',
  },
  {
    id: 'tee-bone',
    name: 'ICONIC CLOTHES // VINTAGE BONE',
    subtitle: 'Raw Minimalist Ecru Edition',
    price: 1099,
    originalPrice: 1699,
    tint: 0xd8cfc0,
    dyeStrength: 1.0,
    badge: 'NEW DROP',
    fabric: '240 GSM Bio-Washed Cotton',
  },
  {
    id: 'tee-crimson',
    name: 'ICONIC CLOTHES // ACID CRIMSON',
    subtitle: 'High-Density Reactive Dye',
    price: 1249,
    originalPrice: 1899,
    tint: 0x8f222d,
    dyeStrength: 1.0,
    badge: 'LIMITED DROP',
    fabric: '280 GSM Compact Loopknit',
  },
  {
    id: 'tee-slate',
    name: 'ICONIC CLOTHES // SLATE BLUE',
    subtitle: 'Subculture Atelier Colorway',
    price: 1149,
    originalPrice: 1749,
    tint: 0x3b4d63,
    dyeStrength: 1.0,
    badge: 'CORE DROP',
    fabric: '250 GSM Heavy Jersey',
  },
];

// Procedural seamless cotton jersey/French terry micro-weave bump map
function createCottonWeaveTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Neutral mid-gray base
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Subtle interlocking knit loops + organic cotton fiber grain
  const cellW = 4;
  const cellH = 4;
  for (let y = 0; y < size; y += cellH) {
    const rowOffset = ((y / cellH) % 2) * 2;
    for (let x = 0; x < size; x += cellW) {
      const grain = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      const noise = Math.floor((grain - Math.floor(grain) - 0.5) * 18);

      // Knit rib ridge
      const v1 = Math.max(0, Math.min(255, 148 + noise));
      const v2 = Math.max(0, Math.min(255, 108 + noise));

      ctx.fillStyle = `rgb(${v1},${v1},${v1})`;
      ctx.fillRect((x + rowOffset) % size, y, 2, cellH - 1);

      ctx.fillStyle = `rgb(${v2},${v2},${v2})`;
      ctx.fillRect((x + rowOffset + 2) % size, y + 1, 2, cellH - 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(28, 28);
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

// Inject real-time GPU cloth drape lag, spin billow, sleeve flutter & selective fabric dyeing
function attachClothShader(material, clothUniforms, toTeeMatrix, teeBounds, item) {
  const teeToLocalMatrix = new THREE.Matrix3().setFromMatrix4(toTeeMatrix).invert();
  const fabricDye = new THREE.Color(item.tint);
  const dyeStrength = item.dyeStrength ?? 1.0;

  material.customProgramCacheKey = () => 'iconic-cotton-cloth-v4';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWavePhase = clothUniforms.uWavePhase;
    shader.uniforms.uTwistLag = clothUniforms.uTwistLag;
    shader.uniforms.uSpinEnergy = clothUniforms.uSpinEnergy;
    shader.uniforms.uSwingLagX = clothUniforms.uSwingLagX;
    shader.uniforms.uSwingLagZ = clothUniforms.uSwingLagZ;
    shader.uniforms.uPhase = clothUniforms.uPhase;
    shader.uniforms.uFabricDye = { value: fabricDye };
    shader.uniforms.uDyeStrength = { value: dyeStrength };
    shader.uniforms.uClothMinY = { value: teeBounds.minY };
    shader.uniforms.uClothMaxY = { value: teeBounds.maxY };
    shader.uniforms.uHalfWidth = { value: teeBounds.halfWidth };
    shader.uniforms.uToTee = { value: toTeeMatrix };
    shader.uniforms.uTeeToLocal = { value: teeToLocalMatrix };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWavePhase;
        uniform float uTwistLag;
        uniform float uSpinEnergy;
        uniform float uSwingLagX;
        uniform float uSwingLagZ;
        uniform float uPhase;
        uniform float uClothMinY;
        uniform float uClothMaxY;
        uniform float uHalfWidth;
        uniform mat4 uToTee;
        uniform mat3 uTeeToLocal;
        varying float vTeeNormDown;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 teePos = (uToTee * vec4(transformed, 1.0)).xyz;
        float spanY = max(uClothMaxY - uClothMinY, 0.001);
        float normDown = clamp((uClothMaxY - teePos.y) / spanY, 0.0, 1.0);
        vTeeNormDown = normDown;

        // Lock top ~16% (hanger hook, collar & upper shoulder seam) so garment stays anchored on hanger
        float bodyFlex = smoothstep(0.16, 0.90, normDown);
        float sleeveOut = smoothstep(0.22, 0.72, abs(teePos.x) / max(uHalfWidth, 0.001));
        float sleeveBand = smoothstep(0.14, 0.28, normDown) * (1.0 - smoothstep(0.48, 0.68, normDown));
        float flex = clamp(bodyFlex * 0.88 + sleeveOut * sleeveBand * 0.65, 0.0, 1.0);
        flex = flex * flex;

        // Monotonic phase-integrated airflow ripples (never flickers when spin speed changes)
        float waveBoost = 1.0 + uSpinEnergy * 1.45;
        float wave1 = sin(teePos.x * 5.2 + uWavePhase + uPhase) * cos(teePos.y * 3.6 - uWavePhase * 0.72 + uPhase * 0.5);
        float wave2 = sin(teePos.x * 9.8 - uWavePhase * 1.35 + teePos.y * 4.6 + uPhase * 1.3);
        float breezeZ = (wave1 * 0.019 + wave2 * 0.006) * waveBoost * flex;
        float breezeX = sin(teePos.y * 3.0 + uWavePhase * 0.85 + uPhase) * 0.009 * waveBoost * flex;

        // Follow-through rotational twist lag when spinning (hem & sleeves trail behind shoulders)
        float twistAngle = clamp(uTwistLag, -0.58, 0.58) * flex;
        float ct = cos(twistAngle);
        float st = sin(twistAngle);
        vec2 twistedXZ = vec2(teePos.x * ct - teePos.z * st, teePos.x * st + teePos.z * ct);
        vec3 deltaTee = vec3(twistedXZ.x - teePos.x, 0.0, twistedXZ.y - teePos.z);

        // Centrifugal fabric flare when manually spinning (hem & sleeves gently billow outward)
        float radialLen = length(teePos.xz);
        vec2 radialDir = radialLen > 0.001 ? teePos.xz / radialLen : vec2(0.0);
        float flare = uSpinEnergy * 0.068 * flex;
        deltaTee.xz += radialDir * flare;
        deltaTee.y += uSpinEnergy * 0.024 * flex;

        // Lateral & forward inertia drape curve
        deltaTee.x += clamp(uSwingLagX, -0.35, 0.35) * flex * 0.14 + breezeX;
        deltaTee.z += clamp(uSwingLagZ, -0.35, 0.35) * flex * 0.14 + breezeZ;
        deltaTee.y += abs(breezeZ) * 0.22;

        transformed += uTeeToLocal * deltaTee;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uFabricDye;
        uniform float uDyeStrength;
        varying float vTeeNormDown;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        #ifdef USE_MAP
          float rawLum = dot(sampledDiffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          float maxC = max(sampledDiffuseColor.r, max(sampledDiffuseColor.g, sampledDiffuseColor.b));
          float minC = min(sampledDiffuseColor.r, min(sampledDiffuseColor.g, sampledDiffuseColor.b));
          float chroma = maxC - minC;

          // Target ONLY the dark neutral cotton fabric, leaving wood/chrome hanger & colorful chest print untouched
          float isNeutral = 1.0 - smoothstep(0.025, 0.065, chroma);
          float isDarkFabric = 1.0 - smoothstep(0.10, 0.22, rawLum);
          float belowHook = smoothstep(0.085, 0.125, vTeeNormDown);
          float fabricMask = isNeutral * isDarkFabric * belowHook;

          // Preserve crease/fold contrast from the base texture
          float foldShade = clamp(rawLum / 0.045, 0.35, 1.38);
          vec3 dyedColor = uFabricDye * foldShade;

          // For Pitch Black, gently lift crushed black shadows so garment folds stay clearly visible
          vec3 liftedBlack = sampledDiffuseColor.rgb * 1.45 + vec3(0.008);
          vec3 targetFabric = mix(liftedBlack, dyedColor, uDyeStrength);

          diffuseColor.rgb = mix(diffuseColor.rgb, targetFabric, fabricMask);
        #endif`
      );
  };
}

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

    let isDisposed = false;
    const width = container.clientWidth || container.offsetWidth || 1200;
    const height = container.clientHeight || container.offsetHeight || 620;

    // 1. Scene
    const scene = new THREE.Scene();

    // 2. Camera: Fixed showroom perspective (NO WHOLE SCENE ROTATION)
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.05, 3.6);
    camera.lookAt(0, 0.05, 0);
    cameraRef.current = camera;

    // 3. WebGL Renderer (Balanced exposure so cotton stays matte & deep)
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Subtle Studio IBL (adds fold depth while keeping blacks deep and rich)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnvironment = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnvironment, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.15;
    roomEnvironment.dispose();

    // Procedural cotton weave bump texture
    const cottonBumpTex = createCottonWeaveTexture();

    // 4. Diffused Studio Multi-Point Lighting (Clear fold definition on dark fabrics, zero plastic glare)
    const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0x101016, 0.58);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    const frontKey = new THREE.DirectionalLight(0xfff9f2, 1.75);
    frontKey.position.set(2.2, 3.6, 4.2);
    scene.add(frontKey);

    const fillLeft = new THREE.DirectionalLight(0xdbeafe, 0.75);
    fillLeft.position.set(-4, 1.8, 3);
    scene.add(fillLeft);

    const rimBack = new THREE.DirectionalLight(0xffffff, 1.9);
    rimBack.position.set(0, 3.8, -4);
    scene.add(rimBack);

    const bottomBounce = new THREE.DirectionalLight(0x64748b, 0.35);
    bottomBounce.position.set(0, -3, 2);
    scene.add(bottomBounce);

    // 5. Extended Wardrobe Rail & Cables (Extra length so sliding tees stay on the bar!)
    const railGeo = new THREE.CylinderGeometry(0.016, 0.016, 4.0, 32);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xdddddd,
      metalness: 0.95,
      roughness: 0.18,
    });
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 0.98, 0); // Where hanger hooks sit
    scene.add(rail);

    // Rail End Caps
    const endCapGeo = new THREE.SphereGeometry(0.026, 16, 16);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x222226, metalness: 0.8, roughness: 0.25 });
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
        if (isDisposed) return;

        teesRef.current = [];
        clickableMeshesRef.current = [];
        const baseModel = gltf.scene;

        // Auto-scale base model to 1.8 units height
        const box = new THREE.Box3().setFromObject(baseModel);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = 1.8 / maxDim;
        baseModel.scale.setScalar(scale);
        baseModel.updateMatrixWorld(true);

        // Pivot base geometry so (0, 0, 0) in teeGroup sits right at the TOP hanger hook!
        // This lets every swing & tilt pivot realistically from the rail instead of the chest center.
        const cBox = new THREE.Box3().setFromObject(baseModel);
        const center = cBox.getCenter(new THREE.Vector3());
        baseModel.position.x = -center.x;
        baseModel.position.y = -cBox.max.y;
        baseModel.position.z = -center.z;
        baseModel.updateMatrixWorld(true);

        const uprightBox = new THREE.Box3().setFromObject(baseModel);
        const teeBounds = {
          minY: uprightBox.min.y,
          maxY: uprightBox.max.y,
          halfWidth: Math.max(Math.abs(uprightBox.min.x), Math.abs(uprightBox.max.x)),
        };

        // 5 T-shirts hanging side by side at sideways angle (-47°)
        const teeCount = WARDROBE_ITEMS.length;
        const spacing = 0.56;
        const defaultSideAngle = -Math.PI / 3.8;
        const railHookY = 0.98;

        WARDROBE_ITEMS.forEach((item, i) => {
          const teeGroup = new THREE.Group();
          const teeClone = baseModel.clone(true);
          teeGroup.add(teeClone);
          teeGroup.updateMatrixWorld(true);

          const clothUniforms = {
            uWavePhase: { value: i * 0.9 },
            uTwistLag: { value: 0 },
            uSpinEnergy: { value: 0 },
            uSwingLagX: { value: 0 },
            uSwingLagZ: { value: 0 },
            uPhase: { value: i * 1.35 },
          };

          const invTeeWorld = new THREE.Matrix4().copy(teeGroup.matrixWorld).invert();
          // Keep sheen tinted & subtle so dark/black fabric stays rich rather than looking milky white
          const sheenColor = new THREE.Color(item.tint).multiplyScalar(0.35);

          teeClone.traverse((child) => {
            if (child.isMesh && child.material) {
              const srcMat = child.material;
              const meshLabel = `${child.name || ''} ${srcMat.name || ''}`;
              const isHangerHardware = /(hanger|hook|metal|steel|wood)/i.test(meshLabel);

              if (isHangerHardware) {
                const hwMat = srcMat.clone();
                hwMat.side = THREE.DoubleSide;
                hwMat.needsUpdate = true;
                child.material = hwMat;
              } else {
                // Keep material.color white so wood hanger & colorful chest print stay pure;
                // shader selectively dyes only the neutral fabric pixels into each colorway.
                const cottonMat = new THREE.MeshPhysicalMaterial({
                  color: new THREE.Color(0xffffff),
                  map: srcMat.map || null,
                  normalMap: srcMat.normalMap || null,
                  normalScale: new THREE.Vector2(0.48, 0.48),
                  aoMap: srcMat.aoMap || null,
                  aoMapIntensity: srcMat.aoMapIntensity ?? 1.0,
                  alphaMap: srcMat.alphaMap || null,
                  transparent: Boolean(srcMat.transparent),
                  alphaTest: srcMat.alphaTest || 0,
                  // Explicitly drop AI-baked glossy roughnessMap/metalnessMap so cloth stays pure matte cotton
                  roughness: 0.94,
                  metalness: 0.0,
                  ior: 1.45,
                  specularIntensity: 0.05,
                  specularColor: new THREE.Color(0x18181b),
                  sheen: 0.18,
                  sheenRoughness: 0.92,
                  sheenColor: new THREE.Color(item.tint).multiplyScalar(0.28),
                  bumpMap: cottonBumpTex,
                  bumpScale: 0.009,
                  envMapIntensity: 0.2,
                  side: THREE.DoubleSide,
                });

                const toTeeMatrix = new THREE.Matrix4().multiplyMatrices(invTeeWorld, child.matrixWorld);
                attachClothShader(cottonMat, clothUniforms, toTeeMatrix, teeBounds, item);
                cottonMat.needsUpdate = true;
                child.material = cottonMat;
              }

              child.userData = { teeIndex: i };
              clickableMeshesRef.current.push(child);
            }
          });

          const xPos = (i - (teeCount - 1) / 2) * spacing;
          const yPos = railHookY;
          const zPos = 0;

          // ZXY order keeps world rail pendulum swing consistent even when shirt spins 360° around Y
          teeGroup.rotation.order = 'ZXY';
          teeGroup.position.set(xPos, yPos, zPos);
          teeGroup.rotation.y = defaultSideAngle;

          scene.add(teeGroup);

          teesRef.current.push({
            index: i,
            data: item,
            group: teeGroup,
            clothUniforms,
            baseX: xPos,
            baseY: yPos,
            baseZ: zPos,
            targetX: xPos,
            targetY: yPos,
            targetZ: zPos,
            baseRotY: defaultSideAngle,
            targetRotZ: 0,
            // Spring-damper pendulum & rotational inertia state
            rotZ: 0,
            velRotZ: 0,
            rotX: 0,
            velRotX: 0,
            angularVelY: 0,
            isDraggingTee: false,
            prevPosX: xPos,
            prevPosZ: zPos,
            prevRotY: defaultSideAngle,
            twistLag: 0,
            spinEnergy: 0,
            swingLagX: 0,
            swingLagZ: 0,
          });
        });

        setIsLoaded(true);
        setLoadingProgress(100);
      },
      (xhr) => {
        if (isDisposed) return;
        if (xhr.lengthComputable) {
          const percent = Math.round((xhr.loaded / xhr.total) * 100);
          setLoadingProgress(percent);
        }
      },
      (err) => {
        if (isDisposed) return;
        console.error('Error loading 3D wardrobe:', err);
        setLoadError('Failed to load wardrobe model.');
      }
    );

    // 8. Dynamic Wardrobe Collision, Pendulum Inertia & Smooth Hanger Sliding System
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    let isPointerDown = false;
    let startPointerX = 0;
    let lastPointerX = 0;
    let lastHoverX = null;
    let activePointerTeeIndex = null;
    let hasDragged = false;

    const onPointerDown = (event) => {
      event.preventDefault();
      isPointerDown = true;
      startPointerX = event.clientX;
      lastPointerX = event.clientX;
      hasDragged = false;
      container.style.cursor = 'grabbing';
      try {
        renderer.domElement.setPointerCapture?.(event.pointerId);
      } catch {}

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
        const draggedTee = targetIdx !== null ? teesRef.current.find((t) => t.index === targetIdx) : null;

        if (draggedTee) {
          if (!draggedTee.isDraggingTee) {
            gsap.killTweensOf(draggedTee.group.rotation);
            draggedTee.isDraggingTee = true;
          }

          // Smooth, responsive garment rotation + cloth drag impulse
          const rotStep = deltaX * 0.012;
          draggedTee.group.rotation.y += rotStep;
          draggedTee.angularVelY = THREE.MathUtils.clamp(
            draggedTee.angularVelY * 0.6 + rotStep * 10.0,
            -4.5,
            4.5
          );
          draggedTee.velRotZ += THREE.MathUtils.clamp(-deltaX * 0.0022, -0.07, 0.07);

          // DYNAMIC WARDROBE COLLISION & SLIDING ON THE RAIL
          if (!isFocusMode) {
            const angleDiff = Math.abs(draggedTee.group.rotation.y - draggedTee.baseRotY);
            const pushMagnitude = Math.min(Math.sin(angleDiff * 0.5) * 0.55, 0.45);

            teesRef.current.forEach((neighbor) => {
              if (neighbor.index !== targetIdx) {
                const isLeft = neighbor.index < targetIdx;
                const orderDist = Math.abs(neighbor.index - targetIdx);
                const pushAmount = (isLeft ? -1 : 1) * (pushMagnitude / orderDist) * 1.1;

                neighbor.targetX = neighbor.baseX + pushAmount;

                // Reactive hanger tilt: touching neighbor sways naturally away
                const tiltSign = isLeft ? 0.09 : -0.09;
                neighbor.targetRotZ = tiltSign * (pushMagnitude / orderDist);
              }
            });
          }
        }
      } else {
        // Hover cursor + subtle air ripple when brushing over hanging garments
        raycaster.setFromCamera(pointer, camera);
        const intersects = raycaster.intersectObjects(clickableMeshesRef.current, true);
        if (intersects.length > 0) {
          container.style.cursor = 'grab';
          const hoveredIdx = intersects[0].object.userData?.teeIndex;
          if (
            lastHoverX !== null &&
            hoveredIdx !== undefined &&
            teesRef.current[hoveredIdx]
          ) {
            const hoverDeltaX = pointer.x - lastHoverX;
            if (Math.abs(hoverDeltaX) > 0.001) {
              teesRef.current[hoveredIdx].velRotZ += THREE.MathUtils.clamp(-hoverDeltaX * 0.45, -0.08, 0.08);
            }
          }
        } else {
          container.style.cursor = 'default';
        }
        lastHoverX = pointer.x;
      }
    };

    const onPointerUp = (event) => {
      if (event?.pointerId !== undefined) {
        try {
          if (renderer.domElement.hasPointerCapture?.(event.pointerId)) {
            renderer.domElement.releasePointerCapture(event.pointerId);
          }
        } catch {}
      }
      isPointerDown = false;
      container.style.cursor = 'grab';
      teesRef.current.forEach((t) => {
        t.isDraggingTee = false;
      });

      // When letting go of drag on the rack, smoothly return neighbors to resting positions
      if (selectedIndexRef.current === null) {
        teesRef.current.forEach((t) => {
          t.targetX = t.baseX;
          t.targetZ = t.baseZ;
          t.targetRotZ = 0;
        });
      }

      if (!hasDragged) {
        if (activePointerTeeIndex !== null) {
          focusTee(activePointerTeeIndex);
        } else {
          resetWardrobe();
        }
      }
      activePointerTeeIndex = null;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    // 9. Animation Render Loop: Pendulum Hanger Physics + Cloth Drape Shader
    let animationFrameId;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const focusedIdx = selectedIndexRef.current;

      teesRef.current.forEach((tee) => {
        const isFocused = focusedIdx === tee.index;
        const posLerp = 1 - Math.exp(-7.5 * dt);

        // Slide smoothly along rail / spotlight
        tee.group.position.x += (tee.targetX - tee.group.position.x) * posLerp;
        tee.group.position.y += (tee.targetY - tee.group.position.y) * posLerp;
        tee.group.position.z += (tee.targetZ - tee.group.position.z) * posLerp;

        // Measure movement velocities for realistic cloth lag & hanger swing
        const vx = dt > 0 ? (tee.group.position.x - tee.prevPosX) / dt : 0;
        const vz = dt > 0 ? (tee.group.position.z - tee.prevPosZ) / dt : 0;
        tee.prevPosX = tee.group.position.x;
        tee.prevPosZ = tee.group.position.z;

        // Rotational coast inertia after user releases drag (decays smoothly like real hanging cloth)
        if (!tee.isDraggingTee && Math.abs(tee.angularVelY) > 0.001) {
          tee.group.rotation.y += tee.angularVelY * dt;
          tee.angularVelY *= Math.exp(-5.0 * dt);
        } else if (tee.isDraggingTee) {
          // Decay buffered velocity if user pauses mid-drag before releasing
          tee.angularVelY *= Math.exp(-5.0 * dt);
        } else {
          tee.angularVelY = 0;
        }

        const rotYVel = dt > 0 ? (tee.group.rotation.y - tee.prevRotY) / dt : 0;
        tee.prevRotY = tee.group.rotation.y;

        // Ambient studio airflow sway (stronger on hanging rack, gentler when inspecting front print)
        const breezeAmp = isFocused ? 0.005 : 0.017;
        const phase = tee.clothUniforms.uPhase.value;
        const ambientRotZ =
          (Math.sin(elapsed * 1.15 + phase) * 0.72 + Math.sin(elapsed * 2.05 + phase * 1.7) * 0.28) *
          breezeAmp;
        const ambientRotX = Math.cos(elapsed * 0.95 + phase * 1.3) * breezeAmp * 0.65;

        // Spring-damper pendulum solver around hook pivot (includes spin sway impulse)
        const spinSwing = THREE.MathUtils.clamp(-rotYVel * 0.025, -0.1, 0.1);
        const restRotZ = tee.targetRotZ + ambientRotZ + spinSwing - THREE.MathUtils.clamp(vx * 0.055, -0.18, 0.18);
        const restRotX = ambientRotX + THREE.MathUtils.clamp(vz * 0.055, -0.16, 0.16);

        const springK = 22.0;
        const damping = 5.2;

        const accZ = (restRotZ - tee.rotZ) * springK - tee.velRotZ * damping;
        tee.velRotZ += accZ * dt;
        tee.rotZ += tee.velRotZ * dt;

        const accX = (restRotX - tee.rotX) * springK - tee.velRotX * damping;
        tee.velRotX += accX * dt;
        tee.rotX += tee.velRotX * dt;

        tee.group.rotation.z = tee.rotZ;
        tee.group.rotation.x = tee.rotX;

        // Transform world rail velocity into tee-local space for shader drape lag
        const cosY = Math.cos(tee.group.rotation.y);
        const sinY = Math.sin(tee.group.rotation.y);
        const localVx = vx * cosY - vz * sinY;
        const localVz = vx * sinY + vz * cosY;

        // Pronounced cloth twist lag, centrifugal flare & smooth phase-integrated ripples
        // Full billow during manual drag/spin; gentle organic drape during click select/deselect
        const isManualSpin = tee.isDraggingTee || Math.abs(tee.angularVelY) > 0.05;
        const spinFactor = isManualSpin ? 1.0 : 0.25;

        const targetTwistLag = THREE.MathUtils.clamp(-rotYVel * 0.2 * spinFactor, -0.58, 0.58);
        const targetSpinEnergy = isManualSpin
          ? THREE.MathUtils.clamp(Math.abs(rotYVel) * 0.34, 0.0, 1.0)
          : 0.0;
        const targetSwingLagX = THREE.MathUtils.clamp(-localVx * 0.085 - tee.velRotZ * 0.16, -0.28, 0.28);
        const targetSwingLagZ = THREE.MathUtils.clamp(-localVz * 0.085 + tee.velRotX * 0.16, -0.28, 0.28);

        const lagLerp = 1 - Math.exp(-7.5 * dt);
        tee.twistLag += (targetTwistLag - tee.twistLag) * lagLerp;
        tee.spinEnergy += (targetSpinEnergy - tee.spinEnergy) * lagLerp;
        tee.swingLagX += (targetSwingLagX - tee.swingLagX) * lagLerp;
        tee.swingLagZ += (targetSwingLagZ - tee.swingLagZ) * lagLerp;

        // Integrate wave phase smoothly with dt so speed changes never jump or flicker
        tee.clothUniforms.uWavePhase.value += dt * (1.55 + tee.spinEnergy * 1.6);
        tee.clothUniforms.uTwistLag.value = tee.twistLag;
        tee.clothUniforms.uSpinEnergy.value = tee.spinEnergy;
        tee.clothUniforms.uSwingLagX.value = tee.swingLagX;
        tee.clothUniforms.uSwingLagZ.value = tee.swingLagZ;
      });

      renderer.render(scene, camera);
    };
    animate();

    // 10. Cleanup
    return () => {
      isDisposed = true;
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);

      teesRef.current = [];
      clickableMeshesRef.current = [];

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose());
        }
      });
      cottonBumpTex.dispose();
      envRT.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [modelUrl]);

  // Focus and Zoom in on Clicked T-shirt (Smooth Wardrobe Parting & Front View)
  const focusTee = (index) => {
    if (selectedIndexRef.current === index) {
      resetWardrobe();
      return;
    }

    selectedIndexRef.current = index;
    setSelectedIndex(index);

    const camera = cameraRef.current;
    const allTees = teesRef.current;
    if (!camera || allTees.length === 0) return;

    allTees.forEach((tee) => {
      if (tee.index === index) {
        // Pull clicked tee forward into the spotlight and face directly front (0°)
        // Hook pivot sits at y = 0.78 so entire garment (hook to bottom hem) frames cleanly
        tee.targetX = 0;
        tee.targetY = 0.78;
        tee.targetZ = 0.45;
        tee.targetRotZ = 0;
        tee.angularVelY = 0;

        gsap.to(tee.group.rotation, {
          y: 0,
          duration: 0.85,
          ease: 'power3.out',
        });
      } else {
        // Other tees on the rail part wide left and right to give maximum clearance
        const dir = tee.index < index ? -1 : 1;
        tee.targetX = tee.baseX + dir * 0.65;
        tee.targetY = tee.baseY;
        tee.targetZ = -0.40;
        tee.targetRotZ = 0;
        tee.angularVelY = 0;

        gsap.to(tee.group.rotation, {
          y: tee.baseRotY,
          duration: 0.75,
          ease: 'power2.out',
        });
      }
    });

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
    selectedIndexRef.current = null;
    setSelectedIndex(null);

    const camera = cameraRef.current;
    const allTees = teesRef.current;
    if (!camera || allTees.length === 0) return;

    allTees.forEach((tee) => {
      tee.targetX = tee.baseX;
      tee.targetY = tee.baseY;
      tee.targetZ = tee.baseZ;
      tee.targetRotZ = 0;
      tee.angularVelY = 0;

      gsap.to(tee.group.rotation, {
        y: tee.baseRotY,
        duration: 0.8,
        ease: 'power3.out',
      });
    });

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
          className="w-full h-full min-h-[520px] sm:min-h-[620px] relative select-none touch-none"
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
