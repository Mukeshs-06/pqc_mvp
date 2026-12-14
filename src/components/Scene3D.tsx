import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import {
  ContactShadows,
  GizmoHelper,
  GizmoViewport,
  Html,
  Line,
  OrbitControls,
  Text,
} from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  getFundamentalParallelepipedEdges,
  type LatticeAnalysis,
  type Vec3,
} from '../engine/lattice';
import type { ShorSimulationResult } from '../engine/shor';
import type { CameraFocus, StationId } from '../data/curriculum';
import type { LatticeInspectMode } from '../data/demoTimeline';

export type InterferenceStage = 1 | 2 | 3 | 4;
export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';

interface Scene3DProps {
  shorResult: ShorSimulationResult;
  interferenceStage: InterferenceStage;
  measuredK: number | null;
  lattice: LatticeAnalysis;
  cameraFocus: CameraFocus;
  focusTrigger: number;
  selectedStation: StationId;
  onSelectStation: (id: StationId) => void;
  showGoodBasis: boolean;
  showBadBasis: boolean;
  noiseLevel: number;
  hideHtmlOverlays?: boolean;
  onDragTargetOffset: (offset: Vec3) => void;
  reducedMotion?: boolean;
  inspectMode?: LatticeInspectMode;
  graphicsQuality?: GraphicsQuality;
  autoOrbitDemo?: boolean;
}

const LATTICE_CENTER: [number, number, number] = [5.2, 2.5, 0];
const LATTICE_SCALE = 0.72;

function toWorldLattice(v: Vec3): [number, number, number] {
  return [
    LATTICE_CENTER[0] + v[0] * LATTICE_SCALE,
    LATTICE_CENTER[1] + v[1] * LATTICE_SCALE,
    LATTICE_CENTER[2] + v[2] * LATTICE_SCALE,
  ];
}

const CAMERA_PRESETS: Record<CameraFocus, { pos: [number, number, number]; target: [number, number, number] }> = {
  OVERVIEW: { pos: [-1.1, 11.2, 24.0], target: [-1.0, 2.1, 0] },
  SHOR_ZONE: { pos: [-7.2, 5.6, 11.4], target: [-7.0, 1.8, 0] },
  LATTICE_ZONE: { pos: [5.4, 5.8, 11.2], target: [5.2, 2.5, 0] },
  NOISE_CLOSEUP: { pos: [8.8, 4.8, 6.4], target: [6.4, 2.8, 1.2] },
};

const QUALITY_CONFIG: Record<
  GraphicsQuality,
  { dpr: [number, number]; shadows: boolean; shadowSize: number; particles: number; contactShadows: boolean }
> = {
  LOW: { dpr: [1, 1], shadows: false, shadowSize: 512, particles: 12, contactShadows: false },
  MEDIUM: { dpr: [1, 1.25], shadows: true, shadowSize: 512, particles: 20, contactShadows: false },
  HIGH: { dpr: [1, 1.5], shadows: true, shadowSize: 1024, particles: 30, contactShadows: true },
  ULTRA: { dpr: [1, 2], shadows: true, shadowSize: 2048, particles: 42, contactShadows: true },
};

function createOpticalBreadboardTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#333b48';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle brushed streaks
  for (let y = 0; y < 256; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(0, y, 256, 1);
  }

  // Precision M6 tapped optical mounting holes
  ctx.fillStyle = '#141921';
  for (let x = 16; x < 256; x += 32) {
    for (let y = 16; y < 256; y += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

function createConcreteFloorTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#cfd5df';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle concrete grain
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(15,23,42,0.03)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Architectural slab seam
  ctx.strokeStyle = 'rgba(100,116,139,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 10);
  return tex;
}

function CameraController({
  focus,
  trigger,
  isDraggingTarget,
  autoOrbitDemo,
  reducedMotion,
}: {
  focus: CameraFocus;
  trigger: number;
  isDraggingTarget: boolean;
  autoOrbitDemo?: boolean;
  reducedMotion?: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const isAnimating = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.OVERVIEW.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.OVERVIEW.target));

  useEffect(() => {
    const preset = CAMERA_PRESETS[focus];
    desiredPos.current.set(...preset.pos);
    desiredTarget.current.set(...preset.target);
    isAnimating.current = true;
  }, [focus, trigger]);

  useFrame((_, delta) => {
    if (!controlsRef.current || isDraggingTarget) return;
    if (isAnimating.current) {
      const step = reducedMotion ? 1 : 1 - Math.exp(-4.2 * delta);
      camera.position.lerp(desiredPos.current, step);
      controlsRef.current.target.lerp(desiredTarget.current, step);
      controlsRef.current.update();

      if (
        camera.position.distanceTo(desiredPos.current) < 0.06 &&
        controlsRef.current.target.distanceTo(desiredTarget.current) < 0.06
      ) {
        isAnimating.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingTarget}
      enableDamping
      dampingFactor={0.07}
      autoRotate={Boolean(autoOrbitDemo && !reducedMotion)}
      autoRotateSpeed={0.55}
      minDistance={3.5}
      maxDistance={28}
      maxPolarAngle={Math.PI / 2 - 0.05}
      onStart={() => {
        isAnimating.current = false;
      }}
    />
  );
}

function VectorArrow({
  start,
  end,
  color,
  radius = 0.045,
}: {
  start: [number, number, number];
  end: [number, number, number];
  color: string;
  radius?: number;
}) {
  const { mid, length, quaternion, tipPos } = useMemo(() => {
    const s = new THREE.Vector3(...start);
    const e = new THREE.Vector3(...end);
    const dir = e.clone().sub(s);
    const len = dir.length();
    if (len < 0.001) {
      return { mid: start, length: 0, quaternion: new THREE.Quaternion(), tipPos: end };
    }
    const normDir = dir.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normDir);
    const coneLen = Math.min(0.24, len * 0.3);
    const shaftLen = Math.max(0.01, len - coneLen);
    const shaftMid = s.clone().addScaledVector(normDir, shaftLen / 2);
    const coneCenter = s.clone().addScaledVector(normDir, shaftLen + coneLen / 2);

    return {
      mid: [shaftMid.x, shaftMid.y, shaftMid.z] as [number, number, number],
      length: shaftLen,
      quaternion: quat,
      tipPos: [coneCenter.x, coneCenter.y, coneCenter.z] as [number, number, number],
    };
  }, [start, end]);

  if (length < 0.01) return null;

  return (
    <group>
      <mesh position={mid} quaternion={quaternion}>
        <cylinderGeometry args={[radius, radius, length, 10]} />
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.4} />
      </mesh>
      <mesh position={tipPos} quaternion={quaternion}>
        <coneGeometry args={[radius * 2.4, Math.min(0.24, length * 0.45 + 0.12), 12]} />
        <meshStandardMaterial color={color} roughness={0.28} metalness={0.45} />
      </mesh>
    </group>
  );
}

function StationBadge({
  position,
  code,
  active,
  hovered,
  dotColor,
  onClick,
  hidden,
}: {
  position: [number, number, number];
  code: string;
  active: boolean;
  hovered?: boolean;
  dotColor: string;
  onClick: () => void;
  hidden?: boolean;
}) {
  if (hidden) return null;
  return (
    <Html position={position} center zIndexRange={[10, 0]}>
      <button
        type="button"
        onClick={onClick}
        className={`flex items-center gap-1.5 whitespace-nowrap rounded border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider shadow-md transition ${
          active || hovered
            ? 'border-cyan-400 bg-[#14171D] text-white ring-1 ring-cyan-400/50'
            : 'border-[#333A46] bg-[#14171D]/85 text-slate-300 opacity-85 hover:border-slate-400 hover:opacity-100'
        }`}
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} />
        <span>{code}</span>
      </button>
    </Html>
  );
}

/**
 * Animated directional particles flowing along optical conduits between components.
 */
function DataFlowParticles({
  paths,
  count,
  color,
  reducedMotion,
}: {
  paths: Array<{ start: Vec3; end: Vec3 }>;
  count: number;
  color: string;
  reducedMotion?: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh || paths.length === 0) return;
    const t = reducedMotion ? 0.35 : clock.getElapsedTime() * 0.48;

    for (let i = 0; i < count; i++) {
      const path = paths[i % paths.length];
      const frac = (t + i / count) % 1;
      const x = path.start[0] + (path.end[0] - path.start[0]) * frac;
      const y =
        path.start[1] +
        (path.end[1] - path.start[1]) * frac +
        Math.sin(frac * Math.PI) * 0.25;
      const z = path.start[2] + (path.end[2] - path.start[2]) * frac;
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(0.85 + Math.sin(frac * Math.PI) * 0.4);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[0.048, 8, 8]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.85}
        roughness={0.2}
      />
    </instancedMesh>
  );
}

function LabFacilityEnvironment({
  floorTexture,
}: {
  floorTexture: THREE.CanvasTexture | null;
}) {
  const safetyLines: Array<[number, number, number][]> = [
    [
      [-13.5, 0.01, -5.2],
      [11.5, 0.01, -5.2],
      [11.5, 0.01, 5.2],
      [-13.5, 0.01, 5.2],
      [-13.5, 0.01, -5.2],
    ],
    [
      [-1.0, 0.01, -5.2],
      [-1.0, 0.01, 5.2],
    ],
  ];

  return (
    <group>
      {/* Concrete lab floor with procedural texture */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1, 0, 0]} receiveShadow>
        <planeGeometry args={[52, 40]} />
        <meshStandardMaterial
          map={floorTexture}
          color="#cfd5df"
          roughness={0.82}
          metalness={0.08}
        />
      </mesh>

      <gridHelper args={[42, 42, '#9aa4b2', '#bcc4cf']} position={[-1, 0.005, 0]} />

      {safetyLines.map((pts, idx) => (
        <Line key={idx} points={pts} color="#eab308" lineWidth={2} />
      ))}

      {/* Inter-bay optical data conduit along floor */}
      <Line
        points={[
          [-2.3, 0.03, 0],
          [0.5, 0.03, 0],
        ]}
        color="#00d4ff"
        lineWidth={2}
        dashed
        dashSize={0.25}
        gapSize={0.15}
      />

      <Text
        position={[-7.2, 0.02, 3.8]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.42}
        color="#475569"
        anchorX="center"
        anchorY="middle"
      >
        STATION 01 · SHOR QFT vs GPU
      </Text>
      <Text
        position={[5.2, 0.02, 4.4]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.42}
        color="#475569"
        anchorX="center"
        anchorY="middle"
      >
        STATION 02 · 3D LATTICE & LWE
      </Text>

      {/* Overhead gantry frame */}
      {[-12.5, -1, 10.5].map((xPos, idx) => (
        <group key={idx} position={[xPos, 0, 0]}>
          <mesh position={[0, 3.2, -4.6]} castShadow>
            <boxGeometry args={[0.16, 6.4, 0.16]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.65} />
          </mesh>
          <mesh position={[0, 3.2, 4.6]} castShadow>
            <boxGeometry args={[0.16, 6.4, 0.16]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.65} />
          </mesh>
        </group>
      ))}
      <mesh position={[-1, 6.3, -4.6]}>
        <boxGeometry args={[23.2, 0.2, 0.2]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.7} />
      </mesh>
      <mesh position={[-1, 6.3, 4.6]}>
        <boxGeometry args={[23.2, 0.2, 0.2]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.7} />
      </mesh>

      {/* Lab instrumentation cabinet */}
      <group position={[-11.8, 0, -4.0]}>
        <mesh position={[0, 0.85, 0]} castShadow>
          <boxGeometry args={[2.2, 1.7, 0.7]} />
          <meshStandardMaterial color="#2563eb" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, 1.75, 0]}>
          <boxGeometry args={[2.3, 0.08, 0.78]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

function InstancedQftBars({
  shorResult,
  interferenceStage,
  measuredK,
  reducedMotion,
}: {
  shorResult: ShorSimulationResult;
  interferenceStage: InterferenceStage;
  measuredK: number | null;
  reducedMotion?: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const phaseWaveRef = useRef<THREE.InstancedMesh | null>(null);
  const Q = shorResult.qftSpectrum.length;
  const currentHeights = useRef<Float32Array>(new Float32Array(Q).fill(0.4));
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    if (currentHeights.current.length !== Q) {
      currentHeights.current = new Float32Array(Q).fill(0.35);
    }
  }, [Q]);

  const targetHeights = useMemo(() => {
    const maxProb = Math.max(0.05, ...shorResult.qftSpectrum.map((b) => b.probability));
    const arr = new Float32Array(Q);

    for (let k = 0; k < Q; k++) {
      const pt = shorResult.qftSpectrum[k];
      if (interferenceStage === 1) {
        arr[k] = 0.75;
      } else if (interferenceStage === 2) {
        const r = shorResult.truePeriod ?? 4;
        arr[k] = k % r === 0 ? 1.85 : 0.22;
      } else {
        arr[k] = Math.max(0.06, (pt.probability / maxProb) * 2.55);
      }
    }
    return arr;
  }, [shorResult, interferenceStage, Q]);

  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    const wave = phaseWaveRef.current;
    if (!mesh) return;
    const speed = reducedMotion ? 1 : 1 - Math.exp(-8 * delta);
    const t = clock.getElapsedTime();
    const stepW = Math.min(1, 64 / Q);

    for (let k = 0; k < Q; k++) {
      const pt = shorResult.qftSpectrum[k];
      const prev = currentHeights.current[k] ?? 0.35;
      const waveCancellationOffset =
        !reducedMotion && interferenceStage === 3 && !pt.isPeak && k > 0
          ? Math.abs(Math.sin(t * 4.5 + k * 0.75)) * 0.12
          : 0;

      const targetH = targetHeights[k] + waveCancellationOffset;
      const next = prev + (targetH - prev) * speed;
      currentHeights.current[k] = next;

      const x = -2.42 + (k / Math.max(1, Q - 1)) * 4.84;
      dummy.position.set(x, next / 2 + 0.08, 0);
      dummy.scale.set(stepW, next, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(k, dummy.matrix);

      if (interferenceStage === 1) {
        colorObj.set('#38bdf8');
      } else if (interferenceStage === 2) {
        const r = shorResult.truePeriod ?? 4;
        colorObj.set(k % r === 0 ? '#f59e0b' : '#475569');
      } else if (interferenceStage === 4 && measuredK === k) {
        colorObj.set('#10b981');
      } else if (pt.isPeak) {
        colorObj.set('#00d4ff');
      } else if (k === 0) {
        colorObj.set('#94a3b8');
      } else {
        colorObj.set('#475569');
      }
      mesh.setColorAt(k, colorObj);

      if (wave) {
        const r = shorResult.truePeriod ?? 6;
        const phaseAmp =
          interferenceStage === 1
            ? 0.05
            : interferenceStage === 2
              ? Math.sin(t * 3 + (k * 2 * Math.PI) / r) * 0.18
              : pt.isPeak
                ? 0.12 * Math.cos(t * 4)
                : Math.sin(t * 6 + k * 1.3) * 0.06;
        const beadY = next + 0.34 + phaseAmp;
        dummy.position.set(x, beadY, 0);
        dummy.scale.setScalar((pt.isPeak && interferenceStage >= 3 ? 1.55 : 0.75) * Math.max(0.45, stepW));
        dummy.updateMatrix();
        wave.setMatrixAt(k, dummy.matrix);
        wave.setColorAt(k, colorObj);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (wave) {
      wave.instanceMatrix.needsUpdate = true;
      if (wave.instanceColor) wave.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group key={Q}>
      <instancedMesh ref={meshRef} args={[undefined, undefined, Q]} castShadow>
        <boxGeometry args={[0.058, 1, 0.48]} />
        <meshStandardMaterial roughness={0.28} metalness={0.42} />
      </instancedMesh>
      <instancedMesh ref={phaseWaveRef} args={[undefined, undefined, Q]}>
        <sphereGeometry args={[0.032, 8, 8]} />
        <meshStandardMaterial roughness={0.2} metalness={0.35} />
      </instancedMesh>
    </group>
  );
}

function ShorZone({
  shorResult,
  interferenceStage,
  measuredK,
  selectedStation,
  onSelectStation,
  hideHtmlOverlays,
  reducedMotion,
  breadboardTexture,
  particleCount,
  dimmed,
}: {
  shorResult: ShorSimulationResult;
  interferenceStage: InterferenceStage;
  measuredK: number | null;
  selectedStation: StationId;
  onSelectStation: (id: StationId) => void;
  hideHtmlOverlays?: boolean;
  reducedMotion?: boolean;
  breadboardTexture: THREE.CanvasTexture | null;
  particleCount: number;
  dimmed?: boolean;
}) {
  const pulseRef = useRef<THREE.Mesh | null>(null);
  const fanRef = useRef<THREE.Group | null>(null);
  const [hoveredStation, setHoveredStation] = useState<StationId | null>(null);

  const isZoneFocused =
    selectedStation === 'GPU-RIG' ||
    selectedStation === 'RSA-MOD' ||
    selectedStation === 'QFT-SPEC' ||
    selectedStation === 'PERIOD-R';

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (pulseRef.current) pulseRef.current.rotation.y = t * 0.9;
    if (fanRef.current) fanRef.current.rotation.y = t * 5.0;
  });

  if (dimmed) return null;

  return (
    <group position={[-7.2, 0, 0]}>
      {/* Optical Bench Pedestal */}
      <mesh position={[0, 0.45, 0]} receiveShadow castShadow>
        <boxGeometry args={[10.4, 0.9, 5.2]} />
        <meshStandardMaterial color={isZoneFocused ? '#3f4959' : '#313946'} roughness={0.45} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.92, 0]} receiveShadow>
        <boxGeometry args={[10.1, 0.06, 4.9]} />
        <meshStandardMaterial
          map={breadboardTexture}
          color="#556173"
          roughness={0.35}
          metalness={0.62}
        />
      </mesh>

      {/* Optical bus rails connecting GPU -> RSA Ring -> QFT */}
      <Line
        points={[
          [-3.0, 1.4, 0],
          [-2.3, 1.55, 0],
          [-0.45, 1.55, 0],
          [0.0, 1.15, 0],
        ]}
        color="#38bdf8"
        lineWidth={1.6}
      />

      {/* Directional particles flowing into QFT */}
      <DataFlowParticles
        paths={[
          { start: [-3.0, 1.45, 0], end: [-1.4, 1.55, 0] },
          { start: [-1.4, 1.55, 0], end: [0.3, 1.2, 0] },
        ]}
        count={Math.max(6, Math.floor(particleCount / 2))}
        color="#00d4ff"
        reducedMotion={reducedMotion}
      />

      {/* Station 1: Detailed Cloud GPU Cluster Rack with spinning top cooling turbine */}
      <group
        position={[-3.7, 0.95, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectStation('GPU-RIG');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredStation('GPU-RIG');
        }}
        onPointerOut={() => setHoveredStation(null)}
      >
        <mesh position={[0, 0.95, 0]} castShadow>
          <boxGeometry args={[1.4, 1.9, 1.6]} />
          <meshStandardMaterial color="#273244" roughness={0.38} metalness={0.6} />
        </mesh>
        {/* Brushed aluminum side rails */}
        <mesh position={[-0.72, 0.95, 0]}>
          <boxGeometry args={[0.06, 1.94, 1.64]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
        </mesh>
        <mesh position={[0.72, 0.95, 0]}>
          <boxGeometry args={[0.06, 1.94, 1.64]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
        </mesh>
        {/* Top spinning cooling fan */}
        <group ref={fanRef} position={[0, 1.92, 0]}>
          <mesh>
            <cylinderGeometry args={[0.45, 0.45, 0.04, 18]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.78, 0.05, 0.08]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[0.78, 0.05, 0.08]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.8} />
          </mesh>
        </group>
        {[0.4, 0.8, 1.2, 1.6].map((y, idx) => (
          <mesh key={idx} position={[0, y, 0.82]}>
            <boxGeometry args={[1.05, 0.08, 0.03]} />
            <meshStandardMaterial
              color={idx === 0 ? '#ef4444' : '#f59e0b'}
              emissive={idx === 0 ? '#ef4444' : '#f59e0b'}
              emissiveIntensity={0.7}
            />
          </mesh>
        ))}
        {(selectedStation === 'GPU-RIG' || hoveredStation === 'GPU-RIG') && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
            <ringGeometry args={[1.08, 1.18, 32]} />
            <meshBasicMaterial color="#00d4ff" side={THREE.DoubleSide} />
          </mesh>
        )}
        <StationBadge
          position={[0, 2.38, 0]}
          code="GPU-01 · STALL"
          active={selectedStation === 'GPU-RIG'}
          hovered={hoveredStation === 'GPU-RIG'}
          dotColor="#f59e0b"
          onClick={() => onSelectStation('GPU-RIG')}
          hidden={hideHtmlOverlays}
        />
      </group>

      {/* Station 2: Machined Modular Arithmetic Ring a^x mod N */}
      <group
        position={[-1.4, 1.55, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectStation('RSA-MOD');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredStation('RSA-MOD');
        }}
        onPointerOut={() => setHoveredStation(null)}
      >
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.95, 0.08, 16, 48]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.25} metalness={0.85} />
        </mesh>
        {/* 12 perimeter tick markers */}
        {Array.from({ length: 12 }).map((_, i) => {
          const ang = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(ang) * 0.95, 0, Math.sin(ang) * 0.95]}>
              <sphereGeometry args={[0.045, 8, 8]} />
              <meshStandardMaterial
                color="#eab308"
                emissive="#eab308"
                emissiveIntensity={0.4}
              />
            </mesh>
          );
        })}
        <mesh ref={pulseRef}>
          <octahedronGeometry args={[0.28, 0]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#f59e0b"
            emissiveIntensity={0.35}
            roughness={0.25}
            metalness={0.6}
          />
        </mesh>
        {(selectedStation === 'RSA-MOD' || hoveredStation === 'RSA-MOD') && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.55, 0]}>
            <ringGeometry args={[1.05, 1.15, 32]} />
            <meshBasicMaterial color="#00d4ff" side={THREE.DoubleSide} />
          </mesh>
        )}
        <StationBadge
          position={[0, 1.5, 0]}
          code={`RSA N=${shorResult.N}`}
          active={selectedStation === 'RSA-MOD'}
          hovered={hoveredStation === 'RSA-MOD'}
          dotColor="#ef4444"
          onClick={() => onSelectStation('RSA-MOD')}
          hidden={hideHtmlOverlays}
        />
      </group>

      {/* Station 3: Instanced 64-State QFT Interference Spectrum */}
      <group
        position={[2.2, 0.96, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectStation('QFT-SPEC');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredStation('QFT-SPEC');
        }}
        onPointerOut={() => setHoveredStation(null)}
      >
        <mesh position={[0, 0.04, 0]}>
          <boxGeometry args={[5.2, 0.08, 1.8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.5} />
        </mesh>
        <InstancedQftBars
          shorResult={shorResult}
          interferenceStage={interferenceStage}
          measuredK={measuredK}
          reducedMotion={reducedMotion}
        />
        <StationBadge
          position={[0, 3.05, 0]}
          code={
            interferenceStage === 4 && measuredK !== null
              ? `SHOT k=${measuredK}`
              : shorResult.truePeriod
                ? `QFT-${shorResult.Q} · r=${shorResult.truePeriod}`
                : `QFT-${shorResult.Q}`
          }
          active={selectedStation === 'QFT-SPEC' || selectedStation === 'PERIOD-R'}
          hovered={hoveredStation === 'QFT-SPEC'}
          dotColor="#10b981"
          onClick={() => onSelectStation('QFT-SPEC')}
          hidden={hideHtmlOverlays}
        />
      </group>

      {/* Pedestal status LED strip */}
      <mesh position={[0, 0.08, 2.61]}>
        <boxGeometry args={[10.2, 0.06, 0.04]} />
        <meshStandardMaterial
          color={shorResult.factors ? '#ef4444' : '#00d4ff'}
          emissive={shorResult.factors ? '#ef4444' : '#00d4ff'}
          emissiveIntensity={0.8}
        />
      </mesh>
    </group>
  );
}

function InstancedLatticePoints({
  lattice,
  inspectMode,
}: {
  lattice: LatticeAnalysis;
  inspectMode: LatticeInspectMode;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    lattice.points.forEach((pt, idx) => {
      const [wx, wy, wz] = toWorldLattice(pt.position);
      const isSecret =
        Math.abs(pt.position[0] - lattice.secretPoint[0]) < 1e-4 &&
        Math.abs(pt.position[1] - lattice.secretPoint[1]) < 1e-4 &&
        Math.abs(pt.position[2] - lattice.secretPoint[2]) < 1e-4;

      // Apply Exploded or Cross-Section transformations cleanly
      const explodedYOffset = inspectMode === 'EXPLODED' ? pt.coords[1] * 0.42 : 0;
      const hiddenBySlice = inspectMode === 'CROSS_SECTION' && pt.coords[2] !== 0;

      const scale = hiddenBySlice ? 0.001 : pt.isOrigin ? 1.85 : isSecret ? 2.25 : 1.0;
      dummy.position.set(wx, wy + explodedYOffset, wz);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);

      if (pt.isOrigin) color.set('#ffffff');
      else if (isSecret) color.set('#10b981');
      else color.set('#475569');

      mesh.setColorAt(idx, color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [lattice, inspectMode]);

  const scalePoint = lattice.points.length > 200 ? 0.052 : 0.068;

  return (
    <instancedMesh
      key={lattice.points.length}
      ref={meshRef}
      args={[undefined, undefined, lattice.points.length]}
    >
      <sphereGeometry args={[scalePoint, 10, 10]} />
      <meshStandardMaterial roughness={0.35} metalness={0.45} />
    </instancedMesh>
  );
}

function LatticeZone({
  lattice,
  selectedStation,
  onSelectStation,
  showGoodBasis,
  showBadBasis,
  noiseLevel,
  hideHtmlOverlays,
  onDragTargetOffset,
  setIsDraggingTarget,
  breadboardTexture,
  particleCount,
  inspectMode,
  reducedMotion,
  dimmed,
}: {
  lattice: LatticeAnalysis;
  selectedStation: StationId;
  onSelectStation: (id: StationId) => void;
  showGoodBasis: boolean;
  showBadBasis: boolean;
  noiseLevel: number;
  hideHtmlOverlays?: boolean;
  onDragTargetOffset: (offset: Vec3) => void;
  setIsDraggingTarget: (dragging: boolean) => void;
  breadboardTexture: THREE.CanvasTexture | null;
  particleCount: number;
  inspectMode: LatticeInspectMode;
  reducedMotion?: boolean;
  dimmed?: boolean;
}) {
  const originWorld = toWorldLattice([0, 0, 0]);
  const secretWorld = toWorldLattice(lattice.secretPoint);
  const targetWorld = toWorldLattice(lattice.targetPoint);
  const badRecoveryWorld = toWorldLattice(lattice.badBasisRecovery);
  const [dragging, setDragging] = useState(false);
  const [hoveredTarget, setHoveredTarget] = useState(false);

  const isZoneFocused =
    selectedStation === 'BASIS-G' ||
    selectedStation === 'BASIS-B' ||
    selectedStation === 'LWE-ERR' ||
    selectedStation === 'KYBER-KEM';

  const goodCellEdges = useMemo(
    () => getFundamentalParallelepipedEdges(lattice.goodBasis),
    [lattice.goodBasis]
  );
  const badCellEdges = useMemo(
    () => getFundamentalParallelepipedEdges(lattice.badBasis),
    [lattice.badBasis]
  );

  const gridLines = useMemo(() => {
    const lines: Array<[number, number, number][]> = [];
    const coords = [-4, -2, 0, 2, 4];
    for (const a of coords) {
      for (const b of coords) {
        if (Math.abs(a) === 4 && Math.abs(b) === 4) continue;
        lines.push([toWorldLattice([-4, a, b]), toWorldLattice([4, a, b])]);
        lines.push([toWorldLattice([a, -4, b]), toWorldLattice([a, 4, b])]);
        lines.push([toWorldLattice([a, b, -4]), toWorldLattice([a, b, 4])]);
      }
    }
    return lines;
  }, []);

  if (dimmed) return null;

  const handleDragPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!dragging) return;
    e.stopPropagation();
    const dx = THREE.MathUtils.clamp((e.point.x - secretWorld[0]) / LATTICE_SCALE, -1.45, 1.45);
    const dz = THREE.MathUtils.clamp((e.point.z - secretWorld[2]) / LATTICE_SCALE, -1.45, 1.45);
    onDragTargetOffset([dx, lattice.errorVector[1], dz]);
  };

  const stopDrag = () => {
    if (dragging) {
      setDragging(false);
      setIsDraggingTarget(false);
    }
  };

  return (
    <group>
      {dragging && (
        <mesh
          position={[secretWorld[0], targetWorld[1], secretWorld[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerMove={handleDragPointerMove}
          onPointerUp={stopDrag}
          onPointerOut={stopDrag}
        >
          <planeGeometry args={[18, 18]} />
          <meshBasicMaterial transparent opacity={0} />
        </mesh>
      )}

      {/* Lattice Pedestal with optical breadboard texture */}
      <mesh position={[LATTICE_CENTER[0], 0.35, 0]} receiveShadow castShadow>
        <boxGeometry args={[9.4, 0.7, 7.8]} />
        <meshStandardMaterial color={isZoneFocused ? '#3f4959' : '#313946'} roughness={0.45} metalness={0.45} />
      </mesh>
      <mesh position={[LATTICE_CENTER[0], 0.72, 0]} receiveShadow>
        <boxGeometry args={[9.1, 0.05, 7.5]} />
        <meshStandardMaterial
          map={breadboardTexture}
          color="#556173"
          roughness={0.35}
          metalness={0.62}
        />
      </mesh>

      {/* Directional LWE perturbation particles flowing from secret point to ciphertext target */}
      {noiseLevel > 0.05 && (
        <DataFlowParticles
          paths={[{ start: secretWorld, end: targetWorld }]}
          count={Math.max(4, Math.floor(particleCount / 3))}
          color="#00d4ff"
          reducedMotion={reducedMotion}
        />
      )}

      {/* Subtle 3D Lattice Skeleton */}
      {inspectMode === 'NORMAL' &&
        gridLines.slice(0, 36).map((pts, idx) => (
          <Line key={idx} points={pts} color="#94a3b8" lineWidth={0.75} transparent opacity={0.22} />
        ))}

      {/* Cross-Section Highlight Plane */}
      {inspectMode === 'CROSS_SECTION' && (
        <mesh position={[LATTICE_CENTER[0], LATTICE_CENTER[1], LATTICE_CENTER[2]]}>
          <planeGeometry args={[6.4, 6.4]} />
          <meshBasicMaterial color="#00d4ff" transparent opacity={0.07} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Instanced 125 Lattice Points */}
      <InstancedLatticePoints lattice={lattice} inspectMode={inspectMode} />

      {/* Good Private Basis Arrows + Fundamental Cube Wireframe */}
      {showGoodBasis && (
        <group>
          {lattice.goodBasis.map((vec, idx) => (
            <VectorArrow
              key={`good-${idx}`}
              start={originWorld}
              end={toWorldLattice(vec)}
              color="#10b981"
              radius={0.045}
            />
          ))}
          {goodCellEdges.map(([p1, p2], idx) => (
            <Line
              key={`gcell-${idx}`}
              points={[toWorldLattice(p1), toWorldLattice(p2)]}
              color="#10b981"
              lineWidth={1.1}
              transparent
              opacity={0.45}
            />
          ))}
        </group>
      )}

      {/* Bad Public Skewed Basis Arrows + Stretched Parallelepiped */}
      {showBadBasis && (
        <group>
          {lattice.badBasis.map((vec, idx) => (
            <VectorArrow
              key={`bad-${idx}`}
              start={originWorld}
              end={toWorldLattice(vec)}
              color="#f59e0b"
              radius={0.036}
            />
          ))}
          {badCellEdges.map(([p1, p2], idx) => (
            <Line
              key={`bcell-${idx}`}
              points={[toWorldLattice(p1), toWorldLattice(p2)]}
              color="#f59e0b"
              lineWidth={1.1}
              dashed
              dashSize={0.16}
              gapSize={0.1}
              transparent
              opacity={0.5}
            />
          ))}
        </group>
      )}

      {/* Pedestal security status LED strip */}
      <mesh position={[LATTICE_CENTER[0], 0.08, 3.91]}>
        <boxGeometry args={[9.2, 0.06, 0.04]} />
        <meshStandardMaterial
          color={lattice.badRecoverySucceeded ? '#ef4444' : '#10b981'}
          emissive={lattice.badRecoverySucceeded ? '#ef4444' : '#10b981'}
          emissiveIntensity={0.8}
        />
      </mesh>

      {/* Private Voronoi / Decoding Cell around Secret Point (2x2x2 cube in lattice units) */}
      {showGoodBasis && (
        <mesh position={secretWorld}>
          <boxGeometry args={[2 * LATTICE_SCALE, 2 * LATTICE_SCALE, 2 * LATTICE_SCALE]} />
          <meshBasicMaterial
            color={lattice.goodRecoverySucceeded ? '#10b981' : '#ef4444'}
            wireframe
            transparent
            opacity={0.26}
          />
        </mesh>
      )}

      {/* LWE Error Noise Cloud */}
      {noiseLevel > 0.01 && (
        <mesh position={secretWorld} onClick={() => onSelectStation('LWE-ERR')}>
          <sphereGeometry args={[noiseLevel * LATTICE_SCALE, 20, 20]} />
          <meshPhysicalMaterial
            color="#00d4ff"
            transparent
            opacity={0.18}
            roughness={0.15}
            metalness={0.1}
            wireframe
          />
        </mesh>
      )}

      {/* Draggable Cyan Target Point */}
      <Line points={[secretWorld, targetWorld]} color="#00d4ff" lineWidth={2.5} />
      <mesh
        position={targetWorld}
        onPointerDown={(e) => {
          e.stopPropagation();
          setDragging(true);
          setIsDraggingTarget(true);
          onSelectStation('LWE-ERR');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredTarget(true);
        }}
        onPointerOut={() => setHoveredTarget(false)}
        onPointerUp={stopDrag}
      >
        <octahedronGeometry args={[dragging || hoveredTarget ? 0.22 : 0.17, 0]} />
        <meshStandardMaterial
          color="#00d4ff"
          emissive="#00d4ff"
          emissiveIntensity={dragging || hoveredTarget ? 0.9 : 0.5}
        />
      </mesh>

      {/* Attacker's Failed Guess */}
      {!lattice.badRecoverySucceeded && (
        <group>
          <Line
            points={[targetWorld, badRecoveryWorld]}
            color="#ef4444"
            lineWidth={2}
            dashed
            dashSize={0.18}
            gapSize={0.1}
          />
          <mesh position={badRecoveryWorld}>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.5} />
          </mesh>
        </group>
      )}

      {/* Station Labels */}
      <StationBadge
        position={[LATTICE_CENTER[0] - 2.3, 4.7, 0]}
        code="LAT-G · PRIVATE"
        active={selectedStation === 'BASIS-G'}
        dotColor="#10b981"
        onClick={() => onSelectStation('BASIS-G')}
        hidden={hideHtmlOverlays}
      />
      <StationBadge
        position={[LATTICE_CENTER[0] + 2.4, 4.7, 0]}
        code="LAT-B · PUBLIC SKEW"
        active={selectedStation === 'BASIS-B'}
        dotColor="#f59e0b"
        onClick={() => onSelectStation('BASIS-B')}
        hidden={hideHtmlOverlays}
      />
      <StationBadge
        position={[targetWorld[0], targetWorld[1] + 0.78, targetWorld[2]]}
        code={lattice.badRecoverySucceeded ? 'LWE · EXPOSED (DRAG)' : 'LWE · PROTECTED (DRAG)'}
        active={selectedStation === 'LWE-ERR' || selectedStation === 'KYBER-KEM'}
        hovered={hoveredTarget}
        dotColor={lattice.badRecoverySucceeded ? '#ef4444' : '#10b981'}
        onClick={() => onSelectStation('LWE-ERR')}
        hidden={hideHtmlOverlays}
      />
    </group>
  );
}

export const Scene3D: React.FC<Scene3DProps> = (props) => {
  const [isDraggingTarget, setIsDraggingTarget] = useState(false);
  const quality = props.graphicsQuality ?? 'HIGH';
  const qCfg = QUALITY_CONFIG[quality];
  const inspectMode = props.inspectMode ?? 'NORMAL';

  const breadboardTexture = useMemo(() => createOpticalBreadboardTexture(), []);
  const floorTexture = useMemo(() => createConcreteFloorTexture(), []);

  useEffect(() => {
    return () => {
      breadboardTexture?.dispose();
      floorTexture?.dispose();
    };
  }, [breadboardTexture, floorTexture]);

  const isShorSelected =
    props.selectedStation === 'GPU-RIG' ||
    props.selectedStation === 'RSA-MOD' ||
    props.selectedStation === 'QFT-SPEC' ||
    props.selectedStation === 'PERIOD-R';

  return (
    <div className="relative h-full w-full bg-[#cfd5df]">
      <Canvas
        shadows={qCfg.shadows}
        dpr={qCfg.dpr}
        camera={{ position: CAMERA_PRESETS.OVERVIEW.pos, fov: 46, near: 0.1, far: 120 }}
      >
        <color attach="background" args={['#dbe1ea']} />
        <fog attach="fog" args={['#dbe1ea', 26, 56]} />
        <hemisphereLight args={['#ffffff', '#94a3b8', 0.72]} />
        <directionalLight
          position={[8, 16, 10]}
          intensity={1.15}
          castShadow={qCfg.shadows}
          shadow-mapSize-width={qCfg.shadowSize}
          shadow-mapSize-height={qCfg.shadowSize}
        />
        <directionalLight position={[-10, 8, -6]} intensity={0.45} />

        {qCfg.contactShadows && (
          <ContactShadows
            position={[-1, 0.02, 0]}
            opacity={0.28}
            scale={30}
            blur={2.2}
            far={8}
          />
        )}

        <LabFacilityEnvironment floorTexture={floorTexture} />
        <ShorZone
          shorResult={props.shorResult}
          interferenceStage={props.interferenceStage}
          measuredK={props.measuredK}
          selectedStation={props.selectedStation}
          onSelectStation={props.onSelectStation}
          hideHtmlOverlays={props.hideHtmlOverlays}
          reducedMotion={props.reducedMotion}
          breadboardTexture={breadboardTexture}
          particleCount={qCfg.particles}
          dimmed={inspectMode === 'ISOLATED' && !isShorSelected}
        />
        <LatticeZone
          lattice={props.lattice}
          selectedStation={props.selectedStation}
          onSelectStation={props.onSelectStation}
          showGoodBasis={props.showGoodBasis}
          showBadBasis={props.showBadBasis}
          noiseLevel={props.noiseLevel}
          hideHtmlOverlays={props.hideHtmlOverlays}
          onDragTargetOffset={props.onDragTargetOffset}
          setIsDraggingTarget={setIsDraggingTarget}
          breadboardTexture={breadboardTexture}
          particleCount={qCfg.particles}
          inspectMode={inspectMode}
          reducedMotion={props.reducedMotion}
          dimmed={inspectMode === 'ISOLATED' && isShorSelected}
        />
        <CameraController
          focus={props.cameraFocus}
          trigger={props.focusTrigger}
          isDraggingTarget={isDraggingTarget}
          autoOrbitDemo={props.autoOrbitDemo}
          reducedMotion={props.reducedMotion}
        />
        <GizmoHelper alignment="bottom-right" margin={[58, 58]}>
          <GizmoViewport axisColors={['#ef4444', '#10b981', '#00d4ff']} labelColor="#ffffff" />
        </GizmoHelper>
      </Canvas>
    </div>
  );
};

export default Scene3D;
