import React, { useRef, useState } from 'react';
import type { LatticeAnalysis, Vec3 } from '../engine/lattice';
import type { ShorBatchResult, ShorSimulationResult } from '../engine/shor';
import type { InterferenceStage } from './Scene3D';

interface Schematic2DProps {
  shorResult: ShorSimulationResult;
  batchResult?: ShorBatchResult | null;
  interferenceStage: InterferenceStage;
  measuredK: number | null;
  lattice: LatticeAnalysis;
  showGoodBasis: boolean;
  showBadBasis: boolean;
  noiseLevel: number;
  onDragTargetOffset: (offset: Vec3) => void;
}

export const Schematic2D: React.FC<Schematic2DProps> = ({
  shorResult,
  batchResult,
  interferenceStage,
  measuredK,
  lattice,
  showGoodBasis,
  showBadBasis,
  noiseLevel,
  onDragTargetOffset,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const maxProb = Math.max(0.05, ...shorResult.qftSpectrum.map((p) => p.probability));

  const cx = 180;
  const cy = 155;
  const scale = 32;
  const proj = (x: number, y: number): [number, number] => [cx + x * scale, cy - y * scale];

  const [secX, secY] = proj(lattice.secretPoint[0], lattice.secretPoint[1]);
  const [tgtX, tgtY] = proj(lattice.targetPoint[0], lattice.targetPoint[1]);
  const [badX, badY] = proj(lattice.badBasisRecovery[0], lattice.badBasisRecovery[1]);

  const goodB1 = proj(lattice.goodBasis[0][0], lattice.goodBasis[0][1]);
  const goodB2 = proj(lattice.goodBasis[1][0], lattice.goodBasis[1][1]);
  const badB1 = proj(lattice.badBasis[0][0], lattice.badBasis[0][1]);
  const badB2 = proj(lattice.badBasis[1][0], lattice.badBasis[1][1]);

  const xyPoints: Array<{ x: number; y: number }> = [];
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      xyPoints.push({ x: i * 2, y: j * 2 });
    }
  }

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 360;
    const svgY = ((e.clientY - rect.top) / rect.height) * 300;
    const worldX = (svgX - cx) / scale;
    const worldY = (cy - svgY) / scale;
    const dx = Math.max(-1.45, Math.min(1.45, worldX - lattice.secretPoint[0]));
    const dy = Math.max(-1.45, Math.min(1.45, worldY - lattice.secretPoint[1]));
    onDragTargetOffset([dx, dy, lattice.errorVector[2]]);
  };

  return (
    <div className="grid h-full w-full grid-cols-1 gap-4 overflow-y-auto bg-[#0E1116] px-5 pb-5 pt-16 lg:grid-cols-2">
      {/* Left CAD Panel: Synchronized 64-State Shor QFT Interference */}
      <div className="flex flex-col rounded border border-[#272C36] bg-[#14171D] p-4">
        <div className="mb-3 flex items-center justify-between border-b border-[#272C36] pb-2">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-cyan-400">
              CAD SCHEMATIC · ZONE A ({shorResult.Q} STATES · STAGE 0{interferenceStage})
            </div>
            <h3 className="text-sm font-semibold text-slate-100">
              Shor’s QFT Interference Spectrum (N = {shorResult.N}, a = {shorResult.a})
            </h3>
          </div>
          <span className="rounded border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 font-mono text-xs text-cyan-300">
            r = {shorResult.truePeriod ?? '—'}
          </span>
        </div>

        <svg viewBox="0 0 420 220" className="w-full rounded border border-[#272C36] bg-[#0E1116]">
          {[45, 90, 135, 180].map((y) => (
            <line key={y} x1="25" y1={y} x2="405" y2={y} stroke="#1f2530" strokeWidth="1" />
          ))}
          {shorResult.qftSpectrum.map((pt, idx) => {
            const x = 30 + (idx / Math.max(1, shorResult.qftSpectrum.length - 1)) * 370;
            const barW = Math.max(1, 300 / shorResult.qftSpectrum.length);
            let barH = (pt.probability / maxProb) * 145;
            let fill = pt.isPeak ? '#00D4FF' : '#475569';

            if (interferenceStage === 1) {
              barH = 42;
              fill = '#38BDF8';
            } else if (interferenceStage === 2) {
              const r = shorResult.truePeriod ?? 4;
              barH = pt.k % r === 0 ? 110 : 14;
              fill = pt.k % r === 0 ? '#F59E0B' : '#334155';
            } else if (interferenceStage === 4 && measuredK === pt.k) {
              fill = '#10B981';
            }

            const batchCount = batchResult?.histogram[pt.k] ?? 0;
            const batchH = batchResult ? ((batchCount / batchResult.shots) / maxProb) * 145 : 0;

            return (
              <g key={pt.k}>
                <rect
                  x={x - barW / 2}
                  y={185 - barH}
                  width={barW}
                  height={Math.max(2, barH)}
                  fill={fill}
                />
                {batchResult && batchCount > 0 && (
                  <circle cx={x} cy={185 - batchH} r="2.2" fill="#F59E0B" />
                )}
              </g>
            );
          })}
          <line x1="25" y1="185" x2="405" y2="185" stroke="#475569" strokeWidth="1.5" />
          <text x="30" y="205" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono">
            k = 0
          </text>
          <text x="155" y="205" fill="#00D4FF" fontSize="10" fontFamily="JetBrains Mono">
            {shorResult.peakIndices.length > 0
              ? `Peaks: ${shorResult.peakIndices.slice(0, 5).join(', ')}${
                  shorResult.peakIndices.length > 5
                    ? ` (+${shorResult.peakIndices.length - 5})`
                    : ''
                }`
              : 'Uniform / Classical'}
          </text>
          <text x="360" y="205" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono">
            k = {shorResult.Q - 1}
          </text>
        </svg>

        <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-xs">
          <div className="rounded border border-[#272C36] bg-[#0E1116] p-2.5">
            <div className="text-[10px] text-slate-400">DETECTED PERIOD (r)</div>
            <div className="mt-1 text-base font-bold text-cyan-400">
              {shorResult.truePeriod ?? 'N/A'}
            </div>
          </div>
          <div className="rounded border border-[#272C36] bg-[#0E1116] p-2.5">
            <div className="text-[10px] text-slate-400">EXTRACTED FACTORS</div>
            <div className="mt-1 text-base font-bold text-emerald-400">
              {shorResult.factors ? `${shorResult.factors[0]} × ${shorResult.factors[1]}` : 'Try another base a'}
            </div>
          </div>
          <div className="rounded border border-[#272C36] bg-[#0E1116] p-2.5">
            <div className="text-[10px] text-slate-400">PEAK STATEVECTOR</div>
            <div className="mt-1 text-[11px] font-semibold text-amber-300">
              {(() => {
                const k0 = shorResult.peakIndices[0];
                const pt = k0 !== undefined ? shorResult.qftSpectrum[k0] : null;
                if (!pt) return 'Uniform';
                const deg = Math.round((pt.phaseRad * 180) / Math.PI);
                return `${pt.amplitudeRe.toFixed(2)}${pt.amplitudeIm >= 0 ? '+' : ''}${pt.amplitudeIm.toFixed(2)}i (${deg}°)`;
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* Right CAD Panel: Draggable 2D Cross-Section of 3D Lattice */}
      <div className="flex flex-col rounded border border-[#272C36] bg-[#14171D] p-4">
        <div className="mb-3 flex items-center justify-between border-b border-[#272C36] pb-2">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-emerald-400">
              CAD SCHEMATIC · ZONE B (DRAG CYAN POINT)
            </div>
            <h3 className="text-sm font-semibold text-slate-100">
              Lattice Basis Skew & LWE Noise Trap
            </h3>
          </div>
          <span
            className={`rounded border px-2 py-0.5 font-mono text-xs ${
              lattice.badRecoverySucceeded
                ? 'border-red-500/40 bg-red-500/10 text-red-400'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
            }`}
          >
            {lattice.badRecoverySucceeded ? 'PUBLIC BASIS RECOVERED' : 'PUBLIC BASIS MISLED'}
          </span>
        </div>

        <svg
          ref={svgRef}
          viewBox="0 0 360 300"
          className="w-full cursor-crosshair rounded border border-[#272C36] bg-[#0E1116]"
          onPointerMove={handleSvgPointerMove}
          onPointerUp={() => setDragging(false)}
          onPointerLeave={() => setDragging(false)}
        >
          <defs>
            <marker id="arrow-good" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#10B981" />
            </marker>
            <marker id="arrow-bad" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#F59E0B" />
            </marker>
          </defs>

          {xyPoints.map((pt, idx) => {
            const [px, py] = proj(pt.x, pt.y);
            return <circle key={idx} cx={px} cy={py} r="3" fill="#475569" />;
          })}

          <circle cx={cx} cy={cy} r="5" fill="#F1F5F9" />

          {showGoodBasis && (
            <g>
              <line x1={cx} y1={cy} x2={goodB1[0]} y2={goodB1[1]} stroke="#10B981" strokeWidth="2.5" markerEnd="url(#arrow-good)" />
              <line x1={cx} y1={cy} x2={goodB2[0]} y2={goodB2[1]} stroke="#10B981" strokeWidth="2.5" markerEnd="url(#arrow-good)" />
            </g>
          )}

          {showBadBasis && (
            <g>
              <line x1={cx} y1={cy} x2={badB1[0]} y2={badB1[1]} stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 2" markerEnd="url(#arrow-bad)" />
              <line x1={cx} y1={cy} x2={badB2[0]} y2={badB2[1]} stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 2" markerEnd="url(#arrow-bad)" />
            </g>
          )}

          {noiseLevel > 0.01 && (
            <circle
              cx={secX}
              cy={secY}
              r={noiseLevel * scale}
              fill="rgba(0, 212, 255, 0.12)"
              stroke="#00D4FF"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
          )}

          <circle cx={secX} cy={secY} r="6" fill="#10B981" />
          <line x1={secX} y1={secY} x2={tgtX} y2={tgtY} stroke="#00D4FF" strokeWidth="2" />
          <circle
            cx={tgtX}
            cy={tgtY}
            r="7"
            fill="#00D4FF"
            stroke="#ffffff"
            strokeWidth="1.5"
            className="cursor-grab"
            onPointerDown={() => setDragging(true)}
          />

          {!lattice.badRecoverySucceeded && (
            <g>
              <line x1={tgtX} y1={tgtY} x2={badX} y2={badY} stroke="#EF4444" strokeWidth="1.8" strokeDasharray="3 3" />
              <circle cx={badX} cy={badY} r="5.5" fill="#EF4444" />
            </g>
          )}
        </svg>

        <div className="mt-2.5 rounded border border-[#272C36] bg-[#0E1116] p-2 font-mono text-[10px] text-slate-400">
          Educational 3D intuition only: standardized ML-KEM (FIPS 203) operates over 512–1024D module lattices.
        </div>
      </div>
    </div>
  );
};
