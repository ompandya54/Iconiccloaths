import * as THREE from 'three';

/**
 * Real-Time Position Based Dynamics (PBD) & Verlet Fabric Simulation Engine
 * Specially engineered for 3D garment showcases, hanger inertia, and interactive fabric sway.
 */
export class ClothSimulation {
  constructor(mesh, options = {}) {
    this.mesh = mesh;
    this.geometry = mesh.geometry;

    // Configurable Physics Parameters
    this.params = {
      gravity: options.gravity !== undefined ? options.gravity : 0.0, // Gravity handled by hanger tension
      damping: options.damping !== undefined ? options.damping : 0.94, // Cotton internal friction
      stiffness: options.stiffness !== undefined ? options.stiffness : 0.14, // Spring recovery to rest
      inertiaStrength: options.inertiaStrength !== undefined ? options.inertiaStrength : 0.65, // Hanger motion transfer
      rotationInertia: options.rotationInertia !== undefined ? options.rotationInertia : 0.45, // Swivel reaction
      touchStrength: options.touchStrength !== undefined ? options.touchStrength : 0.25,
      pinThresholdY: options.pinThresholdY !== undefined ? options.pinThresholdY : 0.60, // Top % pinned to hanger
      ...options,
    };

    this.numVertices = 0;
    this.positions = null;
    this.prevPositions = null;
    this.restPositions = null;
    this.weights = null; // 0 = pinned (hanger), 1 = free (hem / sleeves)

    this.initialized = false;
    this.active = false;
    this.energy = 0; // Tracks active motion to sleep when resting

    this.init();
  }

  init() {
    if (!this.geometry || !this.geometry.attributes.position) return;

    const posAttr = this.geometry.attributes.position;
    this.numVertices = posAttr.count;

    // Ensure normals exist
    if (!this.geometry.attributes.normal) {
      this.geometry.computeVertexNormals();
    }

    // Allocate typed arrays for zero-GC 60 FPS simulation
    this.positions = new Float32Array(this.numVertices * 3);
    this.prevPositions = new Float32Array(this.numVertices * 3);
    this.restPositions = new Float32Array(this.numVertices * 3);
    this.weights = new Float32Array(this.numVertices);

    // Compute bounding box to determine pin threshold and weight gradient
    this.geometry.computeBoundingBox();
    const bbox = this.geometry.boundingBox;
    const minY = bbox.min.y;
    const maxY = bbox.max.y;
    const height = Math.max(maxY - minY, 0.001);
    const pinCutoff = maxY - height * 0.18; // Top 18% is pinned directly to wooden hanger

    for (let i = 0; i < this.numVertices; i++) {
      const idx = i * 3;
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);

      this.restPositions[idx] = x;
      this.restPositions[idx + 1] = y;
      this.restPositions[idx + 2] = z;

      this.positions[idx] = x;
      this.positions[idx + 1] = y;
      this.positions[idx + 2] = z;

      this.prevPositions[idx] = x;
      this.prevPositions[idx + 1] = y;
      this.prevPositions[idx + 2] = z;

      // Weight calculation: 0 at shoulders, smooth gradient to 1.0 at bottom hem
      if (y >= pinCutoff) {
        this.weights[i] = 0.0; // Strictly pinned to hanger
      } else {
        const normalizedDepth = (pinCutoff - y) / (pinCutoff - minY);
        // Hem and sleeves react with higher dynamic freedom
        const sleeveBonus = Math.abs(x) > 0.4 ? 0.25 : 0.0;
        this.weights[i] = Math.min(Math.pow(normalizedDepth, 1.2) + sleeveBonus, 1.0);
      }
    }

    this.initialized = true;
    this.active = true;
  }

  /**
   * Apply physics step given hanger velocity and rotational change
   * @param {number} dt Delta time in seconds (clamped)
   * @param {Object} motion { deltaX, deltaY, deltaRotY, touchPos, touchDelta }
   */
  update(dt, motion = {}) {
    if (!this.initialized || !this.active) return;

    const {
      deltaX = 0,
      deltaY = 0,
      deltaRotY = 0,
      touchPos = null,
      touchDelta = null,
    } = motion;

    // Inertial impulses from hanger movement & rotation
    const accelX = -deltaX * this.params.inertiaStrength * 12.0;
    const accelY = -deltaY * this.params.inertiaStrength * 12.0;
    const rotForce = -deltaRotY * this.params.rotationInertia * 8.0;

    const damping = this.params.damping;
    const stiffness = this.params.stiffness;
    const touchStrength = this.params.touchStrength;

    let totalEnergy = 0;
    const count = this.numVertices;
    const pos = this.positions;
    const prev = this.prevPositions;
    const rest = this.restPositions;
    const weights = this.weights;

    // Verlet Integration & Constraint Solve
    for (let i = 0; i < count; i++) {
      const w = weights[i];
      if (w <= 0.0001) continue; // Pinned vertex

      const idx = i * 3;

      const px = pos[idx];
      const py = pos[idx + 1];
      const pz = pos[idx + 2];

      const ox = rest[idx];
      const oy = rest[idx + 1];
      const oz = rest[idx + 2];

      // Current velocity from Verlet history
      let vx = (px - prev[idx]) * damping;
      let vy = (py - prev[idx + 1]) * damping;
      let vz = (pz - prev[idx + 2]) * damping;

      // Add hanger sliding inertia (lower fabric lags behind hanger motion)
      vx += accelX * w;
      vy += accelY * w;

      // Add rotational centrifugal / tangential inertia (sleeves and hem flare out)
      // Tangential direction in local XZ plane: (-z, x)
      vx += -oz * rotForce * w;
      vz += ox * rotForce * w;

      // Interactive touch / mouse pointer drag impulse
      if (touchPos && touchDelta) {
        const dx = px - touchPos.x;
        const dy = py - touchPos.y;
        const dz = pz - touchPos.z;
        const distSq = dx * dx + dy * dy + dz * dz;
        const radiusSq = 0.25; // 50cm radius of touch influence

        if (distSq < radiusSq) {
          const falloff = Math.exp(-distSq / (radiusSq * 0.4));
          vx += touchDelta.x * falloff * touchStrength * w;
          vy += touchDelta.y * falloff * touchStrength * w;
          vz += touchDelta.z * falloff * touchStrength * w;
        }
      }

      // Record current as previous before advancing
      prev[idx] = px;
      prev[idx + 1] = py;
      prev[idx + 2] = pz;

      // Spring restoring force towards resting position (restoring fabric elasticity)
      const springX = (ox - px) * stiffness;
      const springY = (oy - py) * stiffness;
      const springZ = (oz - pz) * stiffness;

      // Integrate new position
      pos[idx] = px + vx + springX;
      pos[idx + 1] = py + vy + springY;
      pos[idx + 2] = pz + vz + springZ;

      // Clamp max displacement to prevent any rubbery distortion or mesh clipping
      const dispX = pos[idx] - ox;
      const dispY = pos[idx + 1] - oy;
      const dispZ = pos[idx + 2] - oz;
      const maxDisp = 0.22 * w; // Max displacement scales with distance from hanger

      if (dispX * dispX + dispY * dispY + dispZ * dispZ > maxDisp * maxDisp) {
        const curDist = Math.sqrt(dispX * dispX + dispY * dispY + dispZ * dispZ);
        const ratio = maxDisp / curDist;
        pos[idx] = ox + dispX * ratio;
        pos[idx + 1] = oy + dispY * ratio;
        pos[idx + 2] = oz + dispZ * ratio;
      }

      totalEnergy += Math.abs(vx) + Math.abs(vy) + Math.abs(vz);
    }

    this.energy = totalEnergy;

    // Apply updated positions to Three.js BufferAttribute
    const posAttr = this.geometry.attributes.position;
    posAttr.copyArray(pos);
    posAttr.needsUpdate = true;

    // Recompute normals every 2 frames or when energy is high for dynamic lighting response
    if (totalEnergy > 0.05) {
      this.geometry.computeVertexNormals();
    }
  }

  /**
   * Reset the simulation smoothly back to the rest model
   */
  reset() {
    if (!this.initialized) return;
    const count = this.numVertices;
    const pos = this.positions;
    const prev = this.prevPositions;
    const rest = this.restPositions;

    for (let i = 0; i < count * 3; i++) {
      pos[i] = rest[i];
      prev[i] = rest[i];
    }

    const posAttr = this.geometry.attributes.position;
    posAttr.copyArray(pos);
    posAttr.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.energy = 0;
  }
}
