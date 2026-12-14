import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { LatticeAnalysis, Vec3 } from '../engine/lattice';
import type { ShorSimulationResult } from '../engine/shor';
import type { CameraFocus, StationId } from '../data/curriculum';

interface Scene3DProps {
  shorResult: ShorSimulationResult;
  lattice: LatticeAnalysis;
  cameraFocus: CameraFocus;
  focusTrigger: number;
  selectedStation: StationId;
  onSelectStation: (id: StationId) => void;
  showGoodBasis: boolean;
  showBadBasis: boolean;
  noiseLevel: number;
  hideHtmlOverlays?: boolean;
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

function CameraController({
  focus,
  trigger,
}: {
  focus: CameraFocus;
  trigger: number;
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
    if (!isAnimating.current || !controlsRef.current) return;
    const step = 1 - Math.exp(-4.5 * delta);
    camera.position.lerp(desiredPos.current, step);
    controlsRef.current.target.lerp(desiredTarget.current, step);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.05 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.05
    ) {
      isAnimating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      minDistance={3.5}
      maxDistance={26}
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
      return {
        mid: start,
        length: 0,
        quaternion: new THREE.Quaternion(),
        tipPos: end,
      };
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
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={tipPos} quaternion={quaternion}>
        <coneGeometry args={[radius * 2.4, Math.min(0.24, length * 0.45 + 0.12), 12]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.4} />
      </mesh>
    </group>
  );
}

function StationBadge({
  position,
  code,
  active,
  dotColor,
  onClick,
  hidden,
}: {
  position: [number, number, number];
  code: string;
  active: boolean;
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
          active
            ? 'border-cyan-400 bg-[#14171D] text-white ring-1 ring-cyan-400/40'
            : 'border-[#333A46] bg-[#14171D]/90 text-slate-200 hover:border-slate-400'
        }`}
      >
        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} />
        <span>{code}</span>
      </button>
    </Html>
  );
}

function LabFacilityEnvironment() {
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
      {/* Architectural concrete lab floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1, 0, 0]} receiveShadow>
        <planeGeometry args={[48, 36]} />
        <meshStandardMaterial color="#cfd5df" roughness={0.85} metalness={0.05} />
      </mesh>

      {/* Subtle architectural floor grid */}
      <gridHelper args={[40, 40, '#9aa4b2', '#bcc4cf']} position={[-1, 0.005, 0]} />

      {/* Yellow industrial safety zone markings */}
      {safetyLines.map((pts, idx) => (
        <Line key={idx} points={pts} color="#eab308" lineWidth={2} />
      ))}

      {/* Overhead gantry frame (inspired by industrial digital twins) */}
      {[-12.5, -1, 10.5].map((xPos, idx) => (
        <group key={idx} position={[xPos, 0, 0]}>
          <mesh position={[0, 3.2, -4.6]} castShadow>
            <boxGeometry args={[0.16, 6.4, 0.16]} />
            <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.6} />
          </mesh>
          <mesh position={[0, 3.2, 4.6]} castShadow>
            <boxGeometry args={[0.16, 6.4, 0.16]} />
            <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Overhead gantry crossbeams */}
      <mesh position={[-1, 6.3, -4.6]}>
        <boxGeometry args={[23.2, 0.2, 0.2]} />
        <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.65} />
      </mesh>
      <mesh position={[-1, 6.3, 4.6]}>
        <boxGeometry args={[23.2, 0.2, 0.2]} />
        <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.65} />
      </mesh>

      {/* Background clean lab storage racks for realistic spatial depth */}
      <group position={[-11.8, 0, -4.0]}>
        <mesh position={[0, 0.85, 0]} castShadow>
          <boxGeometry args={[2.2, 1.7, 0.7]} />
          <meshStandardMaterial color="#3b82f6" roughness={0.6} metalness={0.2} />
        </mesh>
        <mesh position={[0, 1.75, 0]}>
          <boxGeometry args={[2.3, 0.08, 0.78]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

function ShorZone({
  shorResult,
  selectedStation,
  onSelectStation,
  hideHtmlOverlays,
}: {
  shorResult: ShorSimulationResult;
  selectedStation: StationId;
  onSelectStation: (id: StationId) => void;
  hideHtmlOverlays?: boolean;
}) {
  const pulseRef = useRef<THREE.Mesh | null>(null);

  useFrame(({ clock }) => {
    if (pulseRef.current) {
      const t = clock.getElapsedTime();
      pulseRef.current.rotation.y = t * 0.9;
    }
  });

  // Sample 32 points from QFT spectrum for crisp 3D bar spacing
  const bars = useMemo(() => {
    const step = Math.max(1, Math.floor(shorResult.qftSpectrum.length / 32));
    return shorResult.qftSpectrum.filter((_, idx) => idx % step === 0).slice(0, 32);
  }, [shorResult.qftSpectrum]);

  const maxProb = useMemo(() => Math.max(0.05, ...bars.map((b) => b.probability)), [bars]);

  return (
    <group position={[-7.2, 0, 0]}>
      {/* Optical Bench Pedestal */}
      <mesh position={[0, 0.45, 0]} receiveShadow castShadow>
        <boxGeometry args={[10.4, 0.9, 5.2]} />
        <meshStandardMaterial color="#374151" roughness={0.5} metalness={0.35} />
      </mesh>
      {/* Brushed top plate */}
      <mesh position={[0, 0.92, 0]} receiveShadow>
        <boxGeometry args={[10.1, 0.06, 4.9]} />
        <meshStandardMaterial color="#4b5563" roughness={0.4} metalness={0.5} />
      </mesh>

      {/* Station 1: Cloud GPU Cluster Rack (Stalled) */}
      <group position={[-3.7, 0.95, 0]} onClick={() => onSelectStation('GPU-RIG')}>
        <mesh position={[0, 0.95, 0]} castShadow>
          <boxGeometry args={[1.4, 1.9, 1.6]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.45} />
        </mesh>
        {/* Amber/Red stall LED strips */}
        {[0.4, 0.8, 1.2, 1.6].map((y, idx) => (
          <mesh key={idx} position={[0, y, 0.82]}>
            <boxGeometry args={[1.05, 0.08, 0.03]} />
            <meshStandardMaterial
              color={idx === 0 ? '#ef4444' : '#f59e0b'}
              emissive={idx === 0 ? '#ef4444' : '#f59e0b'}
              emissiveIntensity={0.6}
            />
          </mesh>
        ))}
        <StationBadge
          position={[0, 2.35, 0]}
          code="GPU-01 · STALL"
          active={selectedStation === 'GPU-RIG'}
          dotColor="#f59e0b"
          onClick={() => onSelectStation('GPU-RIG')}
          hidden={hideHtmlOverlays}
        />
      </group>

      {/* Station 2: Modular Arithmetic Ring a^x mod N */}
      <group position={[-1.4, 1.55, 0]} onClick={() => onSelectStation('RSA-MOD')}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.95, 0.08, 16, 40]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.75} />
        </mesh>
        <mesh ref={pulseRef}>
          <boxGeometry args={[0.3, 0.3, 0.3]} />
          <meshStandardMaterial color="#eab308" roughness={0.3} metalness={0.5} />
        </mesh>
        <StationBadge
          position={[0, 1.5, 0]}
          code={`RSA N=${shorResult.N}`}
          active={selectedStation === 'RSA-MOD'}
          dotColor="#ef4444"
          onClick={() => onSelectStation('RSA-MOD')}
          hidden={hideHtmlOverlays}
        />
      </group>

      {/* Station 3: 3D QFT Interference Spectrum */}
      <group position={[2.2, 0.96, 0]} onClick={() => onSelectStation('QFT-SPEC')}>
        <mesh position={[0, 0.04, 0]}>
          <boxGeometry args={[5.1, 0.08, 1.8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.4} />
        </mesh>
        {bars.map((bar, idx) => {
          const h = Math.max(0.06, (bar.probability / maxProb) * 2.5);
          const x = -2.35 + idx * (4.7 / 31);
          const barColor = bar.isPeak ? '#00d4ff' : '#64748b';
          return (
            <mesh key={bar.k} position={[x, h / 2 + 0.08, 0]} castShadow>
              <boxGeometry args={[0.1, h, 0.45]} />
              <meshStandardMaterial
                color={barColor}
                emissive={bar.isPeak ? '#00d4ff' : '#000000'}
                emissiveIntensity={bar.isPeak ? 0.55 : 0}
                roughness={0.3}
                metalness={0.4}
              />
            </mesh>
          );
        })}
        <StationBadge
          position={[0, 3.0, 0]}
          code={shorResult.truePeriod ? `QFT · r=${shorResult.truePeriod}` : 'QFT-64'}
          active={selectedStation === 'QFT-SPEC' || selectedStation === 'PERIOD-R'}
          dotColor="#10b981"
          onClick={() => onSelectStation('QFT-SPEC')}
          hidden={hideHtmlOverlays}
        />
      </group>
    </group>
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
}: {
  lattice: LatticeAnalysis;
  selectedStation: StationId;
  onSelectStation: (id: StationId) => void;
  showGoodBasis: boolean;
  showBadBasis: boolean;
  noiseLevel: number;
  hideHtmlOverlays?: boolean;
}) {
  const originWorld = toWorldLattice([0, 0, 0]);
  const secretWorld = toWorldLattice(lattice.secretPoint);
  const targetWorld = toWorldLattice(lattice.targetPoint);
  const badRecoveryWorld = toWorldLattice(lattice.badBasisRecovery);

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

  return (
    <group>
      {/* Lattice Pedestal */}
      <mesh position={[LATTICE_CENTER[0], 0.35, 0]} receiveShadow castShadow>
        <boxGeometry args={[9.4, 0.7, 7.8]} />
        <meshStandardMaterial color="#374151" roughness={0.5} metalness={0.35} />
      </mesh>
      <mesh position={[LATTICE_CENTER[0], 0.72, 0]} receiveShadow>
        <boxGeometry args={[9.1, 0.05, 7.5]} />
        <meshStandardMaterial color="#4b5563" roughness={0.4} metalness={0.5} />
      </mesh>

      {/* Subtle 3D Lattice Skeleton */}
      {gridLines.slice(0, 36).map((pts, idx) => (
        <Line key={idx} points={pts} color="#94a3b8" lineWidth={0.75} transparent opacity={0.22} />
      ))}

      {/* 125 Lattice Points */}
      {lattice.points.map((pt, idx) => {
        const w = toWorldLattice(pt.position);
        const isSecret =
          Math.abs(pt.position[0] - lattice.secretPoint[0]) < 1e-4 &&
          Math.abs(pt.position[1] - lattice.secretPoint[1]) < 1e-4 &&
          Math.abs(pt.position[2] - lattice.secretPoint[2]) < 1e-4;

        if (pt.isOrigin) {
          return (
            <mesh key={idx} position={w}>
              <sphereGeometry args={[0.13, 16, 16]} />
              <meshStandardMaterial color="#ffffff" roughness={0.2} metalness={0.5} />
            </mesh>
          );
        }
        if (isSecret) {
          return (
            <mesh key={idx} position={w} onClick={() => onSelectStation('KYBER-KEM')}>
              <sphereGeometry args={[0.16, 20, 20]} />
              <meshStandardMaterial
                color="#10b981"
                emissive="#10b981"
                emissiveIntensity={0.45}
                roughness={0.2}
              />
            </mesh>
          );
        }
        return (
          <mesh key={idx} position={w}>
            <sphereGeometry args={[0.065, 10, 10]} />
            <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.3} />
          </mesh>
        );
      })}

      {/* Good Private Basis Arrows (Emerald) */}
      {showGoodBasis &&
        lattice.goodBasis.map((vec, idx) => (
          <VectorArrow
            key={`good-${idx}`}
            start={originWorld}
            end={toWorldLattice(vec)}
            color="#10b981"
            radius={0.045}
          />
        ))}

      {/* Bad Public Skewed Basis Arrows (Amber) */}
      {showBadBasis &&
        lattice.badBasis.map((vec, idx) => (
          <VectorArrow
            key={`bad-${idx}`}
            start={originWorld}
            end={toWorldLattice(vec)}
            color="#f59e0b"
            radius={0.036}
          />
        ))}

      {/* LWE Error Noise Cloud around Secret Point */}
      {noiseLevel > 0.01 && (
        <mesh position={secretWorld} onClick={() => onSelectStation('LWE-ERR')}>
          <sphereGeometry args={[noiseLevel * LATTICE_SCALE, 20, 20]} />
          <meshStandardMaterial
            color="#00d4ff"
            transparent
            opacity={0.24}
            wireframe
          />
        </mesh>
      )}

      {/* LWE Error Vector & Ciphertext Target Point */}
      <Line points={[secretWorld, targetWorld]} color="#00d4ff" lineWidth={2.5} />
      <mesh position={targetWorld} onClick={() => onSelectStation('LWE-ERR')}>
        <octahedronGeometry args={[0.15, 0]} />
        <meshStandardMaterial color="#00d4ff" emissive="#00d4ff" emissiveIntensity={0.5} />
      </mesh>

      {/* Attacker's Recovery Attempt (Crimson when attacker fails!) */}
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
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.45} />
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
        position={[targetWorld[0], targetWorld[1] + 0.75, targetWorld[2]]}
        code={lattice.badRecoverySucceeded ? 'LWE · EXPOSED' : 'LWE · PROTECTED'}
        active={selectedStation === 'LWE-ERR' || selectedStation === 'KYBER-KEM'}
        dotColor={lattice.badRecoverySucceeded ? '#ef4444' : '#10b981'}
        onClick={() => onSelectStation('LWE-ERR')}
        hidden={hideHtmlOverlays}
      />
    </group>
  );
}

export const Scene3D: React.FC<Scene3DProps> = (props) => {
  return (
    <div className="relative h-full w-full bg-[#cfd5df]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: CAMERA_PRESETS.OVERVIEW.pos, fov: 46, near: 0.1, far: 120 }}
      >
        <color attach="background" args={['#dbe1ea']} />
        <fog attach="fog" args={['#dbe1ea', 26, 56]} />
        <hemisphereLight args={['#ffffff', '#94a3b8', 0.7]} />
        <directionalLight
          position={[8, 16, 10]}
          intensity={1.15}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-10, 8, -6]} intensity={0.45} />

        <LabFacilityEnvironment />
        <ShorZone
          shorResult={props.shorResult}
          selectedStation={props.selectedStation}
          onSelectStation={props.onSelectStation}
          hideHtmlOverlays={props.hideHtmlOverlays}
        />
        <LatticeZone
          lattice={props.lattice}
          selectedStation={props.selectedStation}
          onSelectStation={props.onSelectStation}
          showGoodBasis={props.showGoodBasis}
          showBadBasis={props.showBadBasis}
          noiseLevel={props.noiseLevel}
          hideHtmlOverlays={props.hideHtmlOverlays}
        />
        <CameraController focus={props.cameraFocus} trigger={props.focusTrigger} />
      </Canvas>
    </div>
  );
};
