import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, Lock, RotateCcw, ShieldAlert, ShieldCheck, Target } from 'lucide-react';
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
  // Explicit unsolved mission progression state (prevents auto-completion)
  const [mission1Started, setMission1Started] = useState(false);
  const [mission1Submitted, setMission1Submitted] = useState(false);
  const [mission1Passed, setMission1Passed] = useState(false);
  const [mission1Feedback, setMission1Feedback] = useState<string | null>(null);
  const [showHint1, setShowHint1] = useState(false);

  const [mission2Unlocked, setMission2Unlocked] = useState(false);
  const [mission2Submitted, setMission2Submitted] = useState(false);
  const [mission2Passed, setMission2Passed] = useState(false);
  const [mission2Feedback, setMission2Feedback] = useState<string | null>(null);
  const [showHint2, setShowHint2] = useState(false);

  // Include intentional failure traps (a=11 odd period r=3, a=34 trivial factor) alongside valid bases
  const candidateBases = [4, 6, 9, 11, 13, 34];

  const handleStartMission1 = () => {
    setMission1Started(true);
    setMission1Submitted(false);
    setMission1Passed(false);
    setMission1Feedback('Mission active: pick a base below and click Verify Shor Run.');
    onConfigureShor(35, 11, 'SHOR_ZONE');
  };

  const handleVerifyMission1 = () => {
    setMission1Submitted(true);
    if (shorN !== 35) {
      setMission1Passed(false);
      setMission1Feedback('Load N = 35 first before verifying.');
      return;
    }
    const ok =
      shorResult.factors !== null &&
      shorResult.truePeriod !== null &&
      shorResult.truePeriod % 2 === 0;

    if (ok) {
      setMission1Passed(true);
      setMission1Feedback(
        `Verified! QFT recovered period r = ${shorResult.truePeriod}, factoring 35 = ${shorResult.factors?.[0]} × ${shorResult.factors?.[1]}. Mission 02 unlocked!`
      );
      if (!mission2Unlocked) {
        setMission2Unlocked(true);
        // Reset Mission 2 into an intentionally weak/exposed baseline so user must solve it
        onConfigureLattice(0, 0.05, 'LATTICE_ZONE');
        setMission2Submitted(false);
        setMission2Passed(false);
        setMission2Feedback('Weak lattice loaded (0% skew, 0.05 noise). Tune parameters and verify!');
      }
    } else {
      setMission1Passed(false);
      setMission1Feedback(
        shorResult.failureReason ??
          `Base a = ${shorBase} did not produce a valid even-period factorization. Try another base!`
      );
    }
  };

  const handleVerifyMission2 = () => {
    setMission2Submitted(true);
    if (noiseLevel < 0.45) {
      setMission2Passed(false);
      setMission2Feedback(
        `Noise ||e|| = ${noiseLevel.toFixed(2)} is too low (< 0.45). Low noise allows linear or close-neighbor solving—increase LWE error!`
      );
      return;
    }
    if (!lattice.goodRecoverySucceeded) {
      setMission2Passed(false);
      setMission2Feedback(
        'Noise is too high—even Alice’s private good basis failed to decode! Lower noise slightly or keep within decoding radius.'
      );
      return;
    }
    if (lattice.badRecoverySucceeded || lattice.badRecoveryErrorDistance < 1.5) {
      setMission2Passed(false);
      setMission2Feedback(
        `Public basis attacker error is only ${lattice.badRecoveryErrorDistance.toFixed(2)} u (needs ≥ 1.50 u). Increase Public Basis Skewness!`
      );
      return;
    }
    setMission2Passed(true);
    setMission2Feedback(
      `Defense verified! Alice decoded cleanly while the skewed public basis missed by ${lattice.badRecoveryErrorDistance.toFixed(2)} units.`
    );
  };

  return (
    <div className="space-y-4">
      {/* Mission 01 */}
      <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 shrink-0 text-cyan-400" />
            <span className="font-mono text-xs font-semibold tracking-wider text-slate-100">
              MISSION 01 · BREAK RSA (N = 35)
            </span>
          </div>
          {mission1Passed ? (
            <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> PASSED
            </span>
          ) : (
            <span className="shrink-0 font-mono text-[10px] text-amber-400">
              {mission1Started ? 'ACTIVE' : 'NOT STARTED'}
            </span>
          )}
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          Choose a candidate base <span className="font-mono text-cyan-300">a</span> for{' '}
          <span className="font-mono text-white">N = 35</span> that yields an{' '}
          <strong>even QFT period r</strong> with non-trivial factors, then click Verify.
        </p>

        {!mission1Started ? (
          <button
            type="button"
            onClick={handleStartMission1}
            className="mt-2.5 w-full rounded border border-cyan-500/50 bg-cyan-500/15 py-1.5 font-mono text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/25"
          >
            START MISSION 01
          </button>
        ) : (
          <>
            <div className="mt-2.5 grid grid-cols-6 gap-1.5">
              {candidateBases.map((a) => {
                const active = shorN === 35 && shorBase === a;
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      setMission1Submitted(false);
                      onConfigureShor(35, a, 'SHOR_ZONE');
                    }}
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

            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={handleVerifyMission1}
                className="flex-1 rounded border border-emerald-500/50 bg-emerald-500/15 py-1.5 font-mono text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
              >
                VERIFY SHOR RUN (a = {shorBase})
              </button>
              <button
                type="button"
                aria-expanded={showHint1}
                onClick={() => setShowHint1((v) => !v)}
                className="flex items-center gap-1 rounded border border-[#272C36] bg-[#14171D] px-2.5 py-1.5 font-mono text-[10px] text-amber-300 hover:border-amber-400/50"
              >
                <HelpCircle className="h-3.5 w-3.5" /> Hint
              </button>
            </div>

            {showHint1 && (
              <div className="mt-2 rounded border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-100">
                Shor’s needs an <strong>even period r</strong> where <span className="font-mono">a^(r/2) ≢ -1 (mod 35)</span>.
                Skip <span className="font-mono">a=11</span> (odd r=3) and <span className="font-mono">a=34</span> (trivial -1). Try <span className="font-mono text-cyan-300">a=6</span> or <span className="font-mono text-cyan-300">a=4</span>!
              </div>
            )}

            {mission1Feedback && (
              <div
                className={`mt-2 rounded border p-2 font-mono text-[11px] ${
                  mission1Submitted && mission1Passed
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : mission1Submitted
                      ? 'border-red-500/40 bg-red-500/10 text-red-300'
                      : 'border-[#272C36] bg-[#14171D] text-slate-300'
                }`}
              >
                <span role="status">{mission1Feedback}</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Mission 02 (Locked until Mission 01 passes) */}
      <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {!mission2Unlocked ? (
              <Lock className="h-4 w-4 shrink-0 text-slate-500" />
            ) : mission2Passed ? (
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
            )}
            <span className="font-mono text-xs font-semibold tracking-wider text-slate-100">
              MISSION 02 · DEFEND THE 3D LATTICE
            </span>
          </div>
          {!mission2Unlocked ? (
            <span className="shrink-0 font-mono text-[10px] text-slate-500">LOCKED</span>
          ) : mission2Passed ? (
            <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> PASSED
            </span>
          ) : (
            <span className="shrink-0 font-mono text-[10px] text-amber-400">TUNE PARAMS</span>
          )}
        </div>

        {!mission2Unlocked ? (
          <p className="mt-2 text-xs text-slate-400">
            Complete Mission 01 first to unlock the 3D Lattice defense challenge.
          </p>
        ) : (
          <>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Tune <strong>Public Basis Skewness</strong> and <strong>LWE Noise (≥ 0.45)</strong> so
              Alice decodes cleanly while the public-basis attacker misses by{' '}
              <span className="font-mono text-red-400">≥ 1.50 units</span>.
            </p>

            <div className="mt-3 space-y-2.5">
              <div>
                <div className="mb-1 flex justify-between font-mono text-[11px]">
                  <span className="text-amber-300">PUBLIC BASIS SKEWNESS</span>
                  <span className="text-slate-200">{skewness}%</span>
                </div>
                <input
                  aria-label="Basis skewness in percent" type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={skewness}
                  onChange={(e) => {
                    setMission2Submitted(false);
                    onConfigureLattice(Number(e.target.value), noiseLevel, 'LATTICE_ZONE');
                  }}
                  className="lab-slider w-full"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between font-mono text-[11px]">
                  <span className="text-cyan-300">LWE ERROR NOISE (||e||)</span>
                  <span className="text-slate-200">{noiseLevel.toFixed(2)}</span>
                </div>
                <input
                  aria-label="Noise magnitude" type="range"
                  min={0}
                  max={1.1}
                  step={0.05}
                  value={noiseLevel}
                  onChange={(e) => {
                    setMission2Submitted(false);
                    onConfigureLattice(skewness, Number(e.target.value), 'NOISE_CLOSEUP');
                  }}
                  className="lab-slider w-full"
                />
              </div>
            </div>

            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={handleVerifyMission2}
                className="flex-1 rounded border border-emerald-500/50 bg-emerald-500/15 py-1.5 font-mono text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
              >
                VERIFY LATTICE DEFENSE
              </button>
              <button
                type="button"
                aria-expanded={showHint2}
                onClick={() => setShowHint2((v) => !v)}
                className="flex items-center gap-1 rounded border border-[#272C36] bg-[#14171D] px-2.5 py-1.5 font-mono text-[10px] text-amber-300 hover:border-amber-400/50"
              >
                <HelpCircle className="h-3.5 w-3.5" /> Hint
              </button>
              <button
                type="button"
                onClick={() => {
                  setMission2Submitted(false);
                  setMission2Passed(false);
                  onConfigureLattice(0, 0.05, 'LATTICE_ZONE');
                }}
                title="Reset Mission 02"
                aria-label="Reset Mission 02"
                className="rounded border border-[#272C36] bg-[#14171D] px-2.5 py-1.5 text-slate-300 hover:border-slate-500"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            {showHint2 && (
              <div className="mt-2 rounded border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-100">
                Try setting <strong>Skewness to 80–100%</strong> and <strong>LWE Noise between 0.55 and 0.85</strong>. That keeps Alice inside her clean cube while throwing the skewed public basis off!
              </div>
            )}

            {mission2Feedback && (
              <div
                className={`mt-2 rounded border p-2 font-mono text-[11px] ${
                  mission2Submitted && mission2Passed
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : mission2Submitted
                      ? 'border-red-500/40 bg-red-500/10 text-red-300'
                      : 'border-[#272C36] bg-[#14171D] text-slate-300'
                }`}
              >
                <span role="status">{mission2Feedback}</span>
              </div>
            )}
          </>
        )}
      </div>

      {mission1Passed && mission2Passed && (
        <div className="rounded border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
          <div className="font-mono text-[11px] font-bold tracking-wider text-emerald-300">
            COMPLETION SUMMARY · PQC SECURITY PROVEN
          </div>
          <p className="mt-1 leading-relaxed text-emerald-100/90">
            1) Shor’s QFT found period r = {shorResult.truePeriod} to crack RSA-35. 2) Skewed public
            bases + LWE error noise pushed attacker rounding off by{' '}
            {lattice.badRecoveryErrorDistance.toFixed(2)} units while Alice’s private basis decoded
            cleanly.
          </p>
        </div>
      )}
    </div>
  );
};
