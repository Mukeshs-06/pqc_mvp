import React from 'react';
import type { LatticeAnalysis } from '../engine/lattice';
import type { ShorSimulationResult } from '../engine/shor';

interface Schematic2DProps {
  shorResult: ShorSimulationResult;
  lattice: LatticeAnalysis;
  showGoodBasis: boolean;
  showBadBasis: boolean;
  noiseLevel: number;
}

export const Schematic2D: React.FC<Schematic2DProps> = ({
  shorResult,
  lattice,
  showGoodBasis,
  showBadBasis,
  noiseLevel,
}) => {
  const maxProb = Math.max(0.05, ...shorResult.qftSpectrum.map((p) => p.probability));

  // 2D projection (X, Y) of the 3D lattice onto SVG coordinate space [0..360] x [0..300]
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

  // Deduplicate XY points for clean 2D view
  const xyPoints: Array<{ x: number; y: number }> = [];
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      xyPoints.push({ x: i * 2, y: j * 2 });
    }
  }

  return (
    <div className="grid h-full w-full grid-cols-1 gap-4 overflow-y-auto bg-[#0E1116] px-5 pb-5 pt-16 lg:grid-cols-2">
      {/* Left CAD Panel: Shor's QFT Interference */}
      <div className="flex flex-col rounded border border-[#272C36] bg-[#14171D] p-4">
        <div className="mb-3 flex items-center justify-between border-b border-[#272C36] pb-2">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-cyan-400">
              CAD SCHEMATIC · ZONE A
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
          {/* Grid */}
          {[45, 90, 135, 180].map((y) => (
            <line key={y} x1="25" y1={y} x2="405" y2={y} stroke="#1f2530" strokeWidth="1" />
          ))}
          {shorResult.qftSpectrum.map((pt, idx) => {
            const x = 30 + (idx / (shorResult.qftSpectrum.length - 1)) * 370;
            const barH = (pt.probability / maxProb) * 145;
            return (
              <rect
                key={pt.k}
                x={x - 2}
                y={185 - barH}
                width="4"
                height={Math.max(2, barH)}
                fill={pt.isPeak ? '#00D4FF' : '#475569'}
              />
            );
          })}
          <line x1="25" y1="185" x2="405" y2="185" stroke="#475569" strokeWidth="1.5" />
          <text x="30" y="205" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono">
            k = 0
          </text>
          <text x="175" y="205" fill="#00D4FF" fontSize="10" fontFamily="JetBrains Mono">
            Peaks at s · Q / r
          </text>
          <text x="360" y="205" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono">
            k = {shorResult.Q - 1}
          </text>
        </svg>

        <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs">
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
        </div>
      </div>

      {/* Right CAD Panel: 2D Cross-Section of 3D Lattice */}
      <div className="flex flex-col rounded border border-[#272C36] bg-[#14171D] p-4">
        <div className="mb-3 flex items-center justify-between border-b border-[#272C36] pb-2">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-emerald-400">
              CAD SCHEMATIC · ZONE B (X-Y SLICE)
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
            {lattice.badRecoverySucceeded ? 'ATTACKER SUCCEEDS' : 'QUANTUM-SAFE'}
          </span>
        </div>

        <svg viewBox="0 0 360 300" className="w-full rounded border border-[#272C36] bg-[#0E1116]">
          <defs>
            <marker id="arrow-good" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#10B981" />
            </marker>
            <marker id="arrow-bad" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="#F59E0B" />
            </marker>
          </defs>

          {/* Lattice grid dots */}
          {xyPoints.map((pt, idx) => {
            const [px, py] = proj(pt.x, pt.y);
            return <circle key={idx} cx={px} cy={py} r="3" fill="#475569" />;
          })}

          {/* Origin */}
          <circle cx={cx} cy={cy} r="5" fill="#F1F5F9" />

          {/* Good Basis Vectors */}
          {showGoodBasis && (
            <g>
              <line x1={cx} y1={cy} x2={goodB1[0]} y2={goodB1[1]} stroke="#10B981" strokeWidth="2.5" markerEnd="url(#arrow-good)" />
              <line x1={cx} y1={cy} x2={goodB2[0]} y2={goodB2[1]} stroke="#10B981" strokeWidth="2.5" markerEnd="url(#arrow-good)" />
            </g>
          )}

          {/* Bad Skewed Basis Vectors */}
          {showBadBasis && (
            <g>
              <line x1={cx} y1={cy} x2={badB1[0]} y2={badB1[1]} stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 2" markerEnd="url(#arrow-bad)" />
              <line x1={cx} y1={cy} x2={badB2[0]} y2={badB2[1]} stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 2" markerEnd="url(#arrow-bad)" />
            </g>
          )}

          {/* Noise radius around secret */}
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

          {/* Secret, Target, and Attacker Guess */}
          <circle cx={secX} cy={secY} r="6" fill="#10B981" />
          <line x1={secX} y1={secY} x2={tgtX} y2={tgtY} stroke="#00D4FF" strokeWidth="2" />
          <circle cx={tgtX} cy={tgtY} r="4.5" fill="#00D4FF" />

          {!lattice.badRecoverySucceeded && (
            <g>
              <line x1={tgtX} y1={tgtY} x2={badX} y2={badY} stroke="#EF4444" strokeWidth="1.8" strokeDasharray="3 3" />
              <circle cx={badX} cy={badY} r="5.5" fill="#EF4444" />
            </g>
          )}
        </svg>

        <div className="mt-3 flex flex-wrap gap-3 font-mono text-[11px] text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Secret Vector
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan-400" /> Noisy Ciphertext (t)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Skewed Public Basis
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-red-500" /> Attacker Wrong Snap
          </span>
        </div>
      </div>
    </div>
  );
};
