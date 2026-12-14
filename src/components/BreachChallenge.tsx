import React, { useState } from 'react';
import { CheckCircle2, ShieldAlert, ShieldCheck, Target, RotateCcw } from 'lucide-react';
import type { LatticeAnalysis } from '../engine/lattice';
import type { ShorSimulationResult } from '../engine/shor';
import type { CameraFocus } from '../data/curriculum';

interface BreachChallengeProps {
  shorN: number;
  shorBase: number;
  shorResult: ShorSimulationResult;
  skewness: number;
  noiseLevel: number;
  lattice: LatticeAnalysis;
  onConfigureShor: (N: number, a: number, focus: CameraFocus) => void;
  onConfigureLattice: (skewness: number, noiseLevel: number, focus: CameraFocus) => void;
}

export const BreachChallenge: React.FC<BreachChallengeProps> = ({
  shorN,
  shorBase,
  shorResult,
  skewness,
  noiseLevel,
  lattice,
  onConfigureShor,
  onConfigureLattice,
}) => {
  const [mission1Started, setMission1Started] = useState(false);

  const mission1Passed =
    shorN === 35 &&
    shorResult.factors !== null &&
    shorResult.truePeriod !== null &&
    shorResult.truePeriod % 2 === 0;

  const mission2Passed =
    noiseLevel >= 0.45 &&
    lattice.goodRecoverySucceeded &&
    !lattice.badRecoverySucceeded &&
    lattice.badRecoveryErrorDistance >= 1.5;

  const candidateBases = [2, 4, 6, 9, 11, 13];

  return (
    <div className="space-y-4">
      <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-cyan-400" />
            <span className="font-mono text-xs font-semibold tracking-wider text-slate-100">
              MISSION 01 · BREAK RSA WITH SHOR’S QFT
            </span>
          </div>
          {mission1Passed ? (
            <span className="flex items-center gap-1 font-mono text-[10px] text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> PASSED
            </span>
          ) : (
            <span className="font-mono text-[10px] text-amber-400">IN PROGRESS</span>
          )}
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          Target modulus <span className="font-mono text-white">N = 35</span>. Pick a coprime base{' '}
          <span className="font-mono text-cyan-300">a</span> that yields an{' '}
          <strong>even QFT period r</strong> so Shor’s cracks 35 into <span className="font-mono">5 × 7</span>.
        </p>

        {!mission1Started && shorN !== 35 && (
          <button
            type="button"
            onClick={() => {
              setMission1Started(true);
              onConfigureShor(35, 6, 'SHOR_ZONE');
            }}
            className="mt-2.5 w-full rounded border border-cyan-500/40 bg-cyan-500/15 py-1.5 font-mono text-xs font-medium text-cyan-300 transition hover:bg-cyan-500/25"
          >
            LOAD MISSION 01 (N = 35)
          </button>
        )}

        <div className="mt-2.5 grid grid-cols-6 gap-1.5">
          {candidateBases.map((a) => {
            const active = shorN === 35 && shorBase === a;
            return (
              <button
                key={a}
                type="button"
                onClick={() => onConfigureShor(35, a, 'SHOR_ZONE')}
                className={`rounded border py-1 font-mono text-xs transition ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-[#272C36] bg-[#14171D] text-slate-300 hover:border-slate-500'
                }`}
              >
                a={a}
              </button>
            );
          })}
        </div>

        <div className="mt-2.5 rounded border border-[#272C36] bg-[#14171D] p-2 font-mono text-[11px]">
          {shorN !== 35 ? (
            <span className="text-slate-400">Select a base above to test N = 35 on the 3D QFT bench.</span>
          ) : mission1Passed ? (
            <span className="text-emerald-400">
              QFT found r = {shorResult.truePeriod} → Factors: {shorResult.factors?.[0]} × {shorResult.factors?.[1]}!
            </span>
          ) : (
            <span className="text-amber-300">
              {shorResult.failureReason ?? `r = ${shorResult.truePeriod ?? '?'} — try another base!`}
            </span>
          )}
        </div>
      </div>

      <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {mission2Passed ? (
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
            )}
            <span className="font-mono text-xs font-semibold tracking-wider text-slate-100">
              MISSION 02 · DEFEND THE 3D LATTICE
            </span>
          </div>
          {mission2Passed ? (
            <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> PASSED
            </span>
          ) : (
            <span className="shrink-0 font-mono text-[10px] text-amber-400">TUNE PARAMS</span>
          )}
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          Tune <strong>Public Basis Skewness</strong> and <strong>LWE Noise</strong> so Alice still
          recovers the secret, while the attacker’s closest-vector guess misses by{' '}
          <span className="font-mono text-red-400">≥ 1.50 units</span>.
        </p>

        <div className="mt-3 space-y-2.5">
          <div>
            <div className="mb-1 flex justify-between font-mono text-[11px]">
              <span className="text-amber-300">PUBLIC BASIS SKEWNESS</span>
              <span className="text-slate-200">{skewness}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={skewness}
              onChange={(e) => onConfigureLattice(Number(e.target.value), noiseLevel, 'LATTICE_ZONE')}
              className="lab-slider w-full"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between font-mono text-[11px]">
              <span className="text-cyan-300">LWE ERROR NOISE (||e||)</span>
              <span className="text-slate-200">{noiseLevel.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1.1}
              step={0.05}
              value={noiseLevel}
              onChange={(e) => onConfigureLattice(skewness, Number(e.target.value), 'NOISE_CLOSEUP')}
              className="lab-slider w-full"
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1.5 font-mono text-[10px]">
          <div className="rounded border border-[#272C36] bg-[#14171D] p-2">
            <div className="text-slate-400">NOISE ≥ 0.45</div>
            <div className={noiseLevel >= 0.45 ? 'mt-0.5 text-emerald-400' : 'mt-0.5 text-red-400'}>
              {noiseLevel >= 0.45 ? 'OK' : 'TOO LOW'}
            </div>
          </div>
          <div className="rounded border border-[#272C36] bg-[#14171D] p-2">
            <div className="text-slate-400">ALICE DECODE</div>
            <div className={lattice.goodRecoverySucceeded ? 'mt-0.5 text-emerald-400' : 'mt-0.5 text-red-400'}>
              {lattice.goodRecoverySucceeded ? 'CLEAN' : 'NOISE TOO HIGH'}
            </div>
          </div>
          <div className="rounded border border-[#272C36] bg-[#14171D] p-2">
            <div className="text-slate-400">ATTACKER ERR</div>
            <div
              className={
                lattice.badRecoveryErrorDistance >= 1.5 ? 'mt-0.5 text-emerald-400' : 'mt-0.5 text-amber-300'
              }
            >
              {lattice.badRecoveryErrorDistance.toFixed(2)} u
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onConfigureLattice(0, 0.1, 'LATTICE_ZONE')}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded border border-[#272C36] bg-[#14171D] py-1.5 font-mono text-[11px] text-slate-300 hover:border-slate-500"
        >
          <RotateCcw className="h-3 w-3" /> RESET TO WEAK LATTICE
        </button>
      </div>

      {mission1Passed && mission2Passed && (
        <div className="rounded border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
          <div className="font-mono text-[11px] font-bold tracking-wider text-emerald-300">
            ALL MISSIONS COMPLETE — PQC VERIFIED
          </div>
          <p className="mt-1 leading-relaxed text-emerald-100/90">
            You proved both halves of Post-Quantum Cryptography: QFT breaks RSA via period-finding,
            while skewed bases + LWE noise keep lattice keys secure even against quantum search.
          </p>
        </div>
      )}
    </div>
  );
};
