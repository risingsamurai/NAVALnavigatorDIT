"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { latLonToScene, sceneToLatLon } from "@/lib/geo";
import { usePolarisStore } from "@/lib/store";
import type { FlowGridCell } from "@/lib/mockData";

const MAX_PARTICLES = 600;

interface ParticleData {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  concentration: number;
}

export function FreshwaterPlume() {
  const isLayerOn = usePolarisStore((s) => s.layers.freshwaterPlume);
  const flowField = usePolarisStore((s) => s.flowField);
  const instancedRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  // Particle pool state
  const particles = useRef<ParticleData[]>([]);

  // Function to sample velocity and concentration at any scene (x, z)
  const sampleField = useMemo(() => {
    return (sx: number, sz: number): { vx: number; vz: number; conc: number } => {
      const geo = sceneToLatLon(sx, sz);
      if (!flowField?.grid?.length) {
        return { vx: 0.15, vz: -0.2, conc: 0.3 };
      }

      // Fast nearest neighbor / grid lookup
      const b = flowField.gridBounds;
      const latIdx = Math.round((geo.lat - b.latMin) / b.latStep);
      const lonIdx = Math.round((geo.lon - b.lonMin) / b.lonStep);

      const r = Math.max(0, Math.min(b.rows - 1, latIdx));
      const c = Math.max(0, Math.min(b.cols - 1, lonIdx));
      const idx = r * b.cols + c;
      const cell: FlowGridCell | undefined = flowField.grid[idx];

      if (!cell) {
        return { vx: 0.15, vz: -0.15, conc: 0.2 };
      }

      // u is East (+X scene), v is North (-Z scene)
      // Scale velocity to 3D scene units per second
      return {
        vx: cell.u * 0.8,
        vz: -cell.v * 0.8,
        conc: cell.concentration,
      };
    };
  }, [flowField]);

  // Initialize particles across the visible ocean
  useEffect(() => {
    const list: ParticleData[] = [];
    for (let i = 0; i < MAX_PARTICLES; i++) {
      // Spawn within 180nm radius around origin
      const rx = (Math.random() - 0.5) * 260;
      const rz = (Math.random() - 0.5) * 260;
      const sampled = sampleField(rx, rz);

      list.push({
        x: rx,
        y: 0.08 + Math.random() * 0.12,
        z: rz,
        vx: sampled.vx,
        vz: sampled.vz,
        life: Math.random() * 100,
        maxLife: 80 + Math.random() * 80,
        scale: 0.4 + sampled.conc * 0.8,
        concentration: sampled.conc,
      });
    }
    particles.current = list;
  }, [sampleField]);

  useFrame((_, dt) => {
    if (!isLayerOn || !instancedRef.current) return;
    const mesh = instancedRef.current;
    const list = particles.current;
    const safeDt = Math.min(dt, 0.1);

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      p.life += 1;

      // Respawn when age expires
      if (p.life >= p.maxLife) {
        p.life = 0;
        p.maxLife = 80 + Math.random() * 80;
        p.x = (Math.random() - 0.5) * 260;
        p.z = (Math.random() - 0.5) * 260;
        const sampled = sampleField(p.x, p.z);
        p.vx = sampled.vx;
        p.vz = sampled.vz;
        p.concentration = sampled.conc;
        p.scale = 0.3 + sampled.conc * 0.9;
      } else {
        // Drift with local current velocity
        p.x += p.vx * safeDt * 4.0;
        p.z += p.vz * safeDt * 4.0;

        // Periodically update velocity from field
        if (p.life % 20 === 0) {
          const sampled = sampleField(p.x, p.z);
          p.vx = THREE.MathUtils.lerp(p.vx, sampled.vx, 0.4);
          p.vz = THREE.MathUtils.lerp(p.vz, sampled.vz, 0.4);
          p.concentration = sampled.conc;
        }
      }

      // Fade alpha with life
      const progress = p.life / p.maxLife;
      const alpha = Math.sin(progress * Math.PI) * (0.35 + p.concentration * 0.65);
      const currentScale = p.scale * (0.7 + 0.3 * Math.sin(progress * Math.PI));

      dummy.position.set(p.x, p.y, p.z);
      dummy.scale.set(currentScale, 0.04, currentScale * 2.2);
      // Align particle rotation with current flow direction
      const angle = Math.atan2(p.vx, -p.vz);
      dummy.rotation.set(0, angle, 0);
      dummy.updateMatrix();

      mesh.setMatrixAt(i, dummy.matrix);

      // Color: cyan-white for high melt concentration, teal for medium, blue for ambient
      if (p.concentration > 0.6) {
        color.setRGB(0.75 * alpha, 0.92 * alpha, 1.0 * alpha);
      } else if (p.concentration > 0.25) {
        color.setRGB(0.15 * alpha, 0.72 * alpha, 0.95 * alpha);
      } else {
        color.setRGB(0.05 * alpha, 0.45 * alpha, 0.85 * alpha);
      }
      mesh.setColorAt(i, color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  if (!isLayerOn) return null;

  return (
    <instancedMesh
      ref={instancedRef}
      args={[undefined, undefined, MAX_PARTICLES]}
      frustumCulled={false}
    >
      <boxGeometry args={[0.8, 0.05, 1.6]} />
      <meshBasicMaterial
        transparent
        opacity={0.85}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </instancedMesh>
  );
}
