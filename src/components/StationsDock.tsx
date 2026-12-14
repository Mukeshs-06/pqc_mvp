import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  Eye,
  EyeOff,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sigma,
} from 'lucide-react';
import {
  BRIEFING_CARDS,
  LAB_PRESETS,
  STATIONS,
  type CameraFocus,
  type StationId,
} from '../data/curriculum';
import {
  SCALING_BENCHMARKS,
  SHOR_PRESETS,
  type ShorSimulationResult,
} from '../engine/shor';
import { computeToyKyberLWE, type LatticeAnalysis } from '../engine/lattice';
import { BreachChallenge } from './BreachChallenge';
import { labAudio } from '../utils/audio';

export type AppMode = 'BRIEFING' | 'LAB' | 'CHALLENGE';

interface StationsDockProps {
  mode: AppMode;
  selectedStation: StationId;
  onSelectStation: (id: StationId) => void;
  briefingStep: number;
  onChangeBriefingStep: (step: number) => void;
  shorN: number;
  shorBase: number;
  shorResult: ShorSimulationResult;
  onChangeShor: (N: number, a: number, focus?: CameraFocus) => void;
  skewness: number;
  noiseLevel: number;
  noiseSeed: number;
  lattice: LatticeAnalysis;
  onChangeLattice: (skewness: number, noiseLevel: number, noiseSeed?: number, focus?: CameraFocus) => void;
  showGoodBasis: boolean;
  showBadBasis: boolean;
  onToggleGoodBasis: () => void;
  onToggleBadBasis: () => void;
  onApplyPreset: (presetId: string) => void;
}

export const StationsDock: React.FC<StationsDockProps> = ({
  mode,
  selectedStation,
  onSelectStation,
  briefingStep,
  onChangeBriefingStep,
  shorN,
  shorBase,
  shorResult,
  onChangeShor,
  skewness,
  noiseLevel,
  noiseSeed,
  lattice,
  onChangeLattice,
  showGoodBasis,
  showBadBasis,
  onToggleGoodBasis,
  onToggleBadBasis,
  onApplyPreset,
}) => {
  const [showMath, setShowMath] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [showBenchmark, setShowBenchmark] = useState(false);

  const stationMeta = STATIONS.find((s) => s.id === selectedStation) ?? STATIONS[0];
  const currentCard = BRIEFING_CARDS[briefingStep];
  const selectedQuizAnswer = quizAnswers[currentCard.step];
  const kyberDemo = computeToyKyberLWE(noiseLevel);
  const shorPreset = SHOR_PRESETS.find((p) => p.N === shorN) ?? SHOR_PRESETS[0];

  const getStationDots = (id: StationId): string[] => {
    switch (id) {
      case 'RSA-MOD':
        return shorResult.factors ? ['#ef4444', '#ef4444'] : ['#f59e0b', '#10b981'];
      case 'GPU-RIG':
        return ['#f59e0b', '#f59e0b', '#ef4444'];
      case 'QFT-SPEC':
      case 'PERIOD-R':
        return shorResult.truePeriod ? ['#10b981', '#10b981', '#00d4ff'] : ['#f59e0b', '#f59e0b'];
      case 'BASIS-G':
        return lattice.goodRecoverySucceeded ? ['#10b981', '#10b981'] : ['#ef4444', '#f59e0b'];
      case 'BASIS-B':
        return skewness >= 50 ? ['#f59e0b', '#f59e0b', '#10b981'] : ['#ef4444', '#f59e0b'];
      case 'LWE-ERR':
        return noiseLevel >= 0.4 && !lattice.badRecoverySucceeded
          ? ['#10b981', '#10b981', '#10b981']
          : noiseLevel === 0
            ? ['#ef4444', '#ef4444']
            : ['#f59e0b', '#ef4444'];
      case 'KYBER-KEM':
        return !lattice.badRecoverySucceeded && lattice.goodRecoverySucceeded && noiseLevel > 0.2
          ? ['#10b981', '#10b981', '#10b981']
          : ['#f59e0b', '#ef4444'];
    }
  };

  const handleBriefingAction = () => {
    labAudio.pulseSuccess();
    switch (currentCard.step) {
      case 1:
        onChangeShor(21, 2, 'SHOR_ZONE');
        break;
      case 2:
        onChangeShor(15, 7, 'SHOR_ZONE');
        break;
      case 3:
        onChangeLattice(0, 0.2, noiseSeed, 'LATTICE_ZONE');
        break;
      case 4:
        onChangeLattice(100, 0.3, noiseSeed, 'LATTICE_ZONE');
        break;
      case 5:
        onChangeLattice(100, 0.72, noiseSeed, 'NOISE_CLOSEUP');
        break;
    }
  };

  const classicalGroup = STATIONS.filter((s) => s.group === 'CLASSICAL & SHOR QFT');
  const latticeGroup = STATIONS.filter((s) => s.group === '3D SPATIAL LATTICE (PQC)');

  return (
    <aside className="flex min-h-0 w-full flex-1 flex-col border-t border-[#272C36] bg-[#14171D] lg:h-full lg:w-[435px] lg:flex-none lg:border-l lg:border-t-0">
      {/* Top Intrino-style Stations Grid */}
      <div className="border-b border-[#272C36] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-xs font-semibold tracking-wide text-slate-100">Stations</h2>
          <div className="flex items-center gap-2.5 font-mono text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> Skew/Warn
            </span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Secure
            </span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" /> Broken
            </span>
          </div>
        </div>

        {/* Group 1 */}
        <div className="mb-1.5 font-mono text-[9px] tracking-widest text-slate-400">
          QUANTUM SHOR · RSA vs CLOUD GPU
        </div>
        <div className="mb-3 grid grid-cols-4 gap-1.5">
          {classicalGroup.map((st) => {
            const active = selectedStation === st.id;
            const dots = getStationDots(st.id);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  labAudio.click();
                  onSelectStation(st.id);
                }}
                className={`rounded border px-2 py-1.5 text-left transition ${
                  active
                    ? 'border-slate-200 bg-[#1F2530]'
                    : 'border-[#272C36] bg-[#181C24] hover:border-slate-500'
                }`}
              >
                <div className="truncate font-mono text-[10px] font-semibold text-slate-100">
                  {st.shortLabel}
                </div>
                <div className="mt-1.5 flex items-center gap-1">
                  {dots.map((c, idx) => (
                    <span
                      key={idx}
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Group 2 */}
        <div className="mb-1.5 font-mono text-[9px] tracking-widest text-slate-400">
          3D SPATIAL LATTICE · LWE & KYBER
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {latticeGroup.map((st) => {
            const active = selectedStation === st.id;
            const dots = getStationDots(st.id);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  labAudio.click();
                  onSelectStation(st.id);
                }}
                className={`rounded border px-2 py-1.5 text-left transition ${
                  active
                    ? 'border-slate-200 bg-[#1F2530]'
                    : 'border-[#272C36] bg-[#181C24] hover:border-slate-500'
                }`}
              >
                <div className="truncate font-mono text-[10px] font-semibold text-slate-100">
                  {st.shortLabel}
                </div>
                <div className="mt-1.5 flex items-center gap-1">
                  {dots.map((c, idx) => (
                    <span
                      key={idx}
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Station Telemetry Header */}
      <div className="border-b border-[#272C36] bg-[#101319] px-3.5 py-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-semibold text-cyan-400">
            INSPECTOR · {stationMeta.id}
          </span>
          <span className="font-mono text-[10px] text-slate-400">{stationMeta.name}</span>
        </div>
        <p className="mt-1 text-[11px] leading-snug text-slate-300">{stationMeta.plainSummary}</p>
        {stationMeta.formula && (
          <div className="mt-1.5 rounded border border-[#272C36] bg-[#14171D] px-2 py-1 font-mono text-[10px] text-slate-200">
            {stationMeta.formula}
          </div>
        )}
      </div>

      {/* Scrollable Context Dock */}
      <div className="flex-1 overflow-y-auto p-3.5">
        {mode === 'BRIEFING' && (
          <div className="space-y-3">
            {/* Guided Learning Card */}
            <div className="rounded border border-[#272C36] bg-[#0E1116] p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold tracking-widest text-cyan-400">
                  {currentCard.code}
                </span>
                <span className="font-mono text-[10px] text-slate-400">Use ← / → keys</span>
              </div>

              <h3 className="mt-1.5 text-sm font-semibold text-white">{currentCard.title}</h3>
              <div className="mt-0.5 text-[11px] font-medium text-amber-300">
                {currentCard.subtitle}
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-200">
                {currentCard.plainText}
              </p>

              <div className="mt-2.5 rounded border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] leading-relaxed text-amber-100">
                <span className="font-mono text-[10px] font-bold tracking-wider text-amber-300">
                  GPU vs. QUANTUM REALITY:{' '}
                </span>
                {currentCard.whyGpuFails}
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={handleBriefingAction}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-500/15 px-3 py-2 font-mono text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/25"
                >
                  <Play className="h-3.5 w-3.5" /> {currentCard.actionLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setShowMath((v) => !v)}
                  className="flex items-center gap-1 rounded border border-[#272C36] bg-[#181C24] px-2.5 py-2 font-mono text-[10px] text-slate-300 hover:border-slate-500"
                >
                  <Sigma className="h-3 w-3" /> {showMath ? 'HIDE MATH' : 'MATH'}
                </button>
              </div>

              {showMath && (
                <div className="mt-2.5 rounded border border-[#272C36] bg-[#14171D] p-2.5 font-mono text-[11px] leading-relaxed text-slate-300">
                  {currentCard.mathDetail}
                </div>
              )}
            </div>

            {/* Interactive Prediction Check inside Card */}
            <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
              <div className="font-mono text-[10px] tracking-widest text-emerald-400">
                QUICK CONCEPT CHECK
              </div>
              <p className="mt-1 text-xs font-medium text-slate-100">
                {currentCard.quizQuestion}
              </p>
              <div className="mt-2 space-y-1.5">
                {currentCard.quizOptions.map((opt, idx) => {
                  const chosen = selectedQuizAnswer === idx;
                  const answered = selectedQuizAnswer !== undefined;
                  const isCorrect = idx === currentCard.correctIndex;
                  let cls = 'border-[#272C36] bg-[#14171D] text-slate-300 hover:border-slate-500';
                  if (answered && isCorrect) {
                    cls = 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200';
                  } else if (chosen && !isCorrect) {
                    cls = 'border-red-500/60 bg-red-500/15 text-red-200';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (idx === currentCard.correctIndex) labAudio.pulseSuccess();
                        else labAudio.alertBreach();
                        setQuizAnswers((prev) => ({ ...prev, [currentCard.step]: idx }));
                      }}
                      className={`w-full rounded border px-2.5 py-1.5 text-left text-[11px] transition ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {selectedQuizAnswer !== undefined && (
                <p className="mt-2 border-t border-[#272C36] pt-2 text-[11px] text-slate-300">
                  {currentCard.quizExplanation}
                </p>
              )}
            </div>

            {/* Slide Stepper */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={briefingStep === 0}
                onClick={() => onChangeBriefingStep(briefingStep - 1)}
                className="flex items-center gap-1 rounded border border-[#272C36] bg-[#181C24] px-3 py-1.5 font-mono text-xs text-slate-200 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> PREV
              </button>
              <div className="flex gap-1.5">
                {BRIEFING_CARDS.map((c, idx) => (
                  <button
                    key={c.step}
                    type="button"
                    onClick={() => onChangeBriefingStep(idx)}
                    className={`h-2 w-6 rounded-sm transition ${
                      idx === briefingStep ? 'bg-cyan-400' : 'bg-[#272C36] hover:bg-slate-600'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                disabled={briefingStep === BRIEFING_CARDS.length - 1}
                onClick={() => onChangeBriefingStep(briefingStep + 1)}
                className="flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 font-mono text-xs text-cyan-300 disabled:opacity-40"
              >
                NEXT <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {mode === 'LAB' && (
          <div className="space-y-3.5">
            {/* Presets Strip */}
            <div>
              <div className="mb-1.5 font-mono text-[10px] tracking-widest text-slate-400">
                SCENARIO PRESETS
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {LAB_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      labAudio.click();
                      onApplyPreset(preset.id);
                    }}
                    className="rounded border border-[#272C36] bg-[#0E1116] px-2.5 py-1.5 text-left transition hover:border-cyan-400/60"
                  >
                    <div className="font-mono text-[10px] font-semibold text-slate-100">
                      {preset.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Section 1: Shor's QFT Controls */}
            <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold tracking-wider text-cyan-400">
                  ZONE A · SHOR’S QFT PERIOD FINDER
                </span>
                <button
                  type="button"
                  onClick={() => setShowBenchmark((v) => !v)}
                  className="flex items-center gap-1 font-mono text-[10px] text-amber-300 hover:underline"
                >
                  <Cpu className="h-3 w-3" /> {showBenchmark ? 'HIDE GPU DATA' : 'GPU BENCHMARK'}
                </button>
              </div>

              <div className="grid grid-cols-5 gap-1">
                {SHOR_PRESETS.map((p) => (
                  <button
                    key={p.N}
                    type="button"
                    onClick={() => {
                      labAudio.click();
                      onChangeShor(p.N, p.defaultBase, 'SHOR_ZONE');
                    }}
                    className={`rounded border py-1 font-mono text-[11px] transition ${
                      shorN === p.N
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-[#272C36] bg-[#14171D] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    N={p.N}
                  </button>
                ))}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] text-slate-400">BASE a:</span>
                {shorPreset.validBases.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      labAudio.click();
                      onChangeShor(shorN, a, 'SHOR_ZONE');
                    }}
                    className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                      shorBase === a
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-[#272C36] bg-[#14171D] text-slate-300'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-xs">
                <div className="rounded border border-[#272C36] bg-[#14171D] p-2">
                  <div className="text-[9px] text-slate-400">QFT PERIOD r</div>
                  <div className="text-sm font-bold text-cyan-400">
                    {shorResult.truePeriod ?? '—'}
                  </div>
                </div>
                <div className="rounded border border-[#272C36] bg-[#14171D] p-2">
                  <div className="text-[9px] text-slate-400">RSA FACTORS</div>
                  <div className="text-sm font-bold text-emerald-400">
                    {shorResult.factors
                      ? `${shorResult.factors[0]} × ${shorResult.factors[1]}`
                      : 'Odd / Trivial'}
                  </div>
                </div>
              </div>

              {showBenchmark && (
                <div className="mt-2.5 space-y-1.5 border-t border-[#272C36] pt-2.5">
                  <div className="font-mono text-[10px] text-slate-400">
                    CLOUD GPU CLUSTER vs. QUANTUM SCALING
                  </div>
                  {SCALING_BENCHMARKS.map((row) => (
                    <div
                      key={row.label}
                      className="rounded border border-[#272C36] bg-[#14171D] p-2 font-mono text-[10px]"
                    >
                      <div className="flex justify-between text-slate-200">
                        <span>{row.label}</span>
                        <span className="text-amber-300">GPU: {row.gpuTime}</span>
                      </div>
                      <div className="mt-0.5 flex justify-between text-slate-400">
                        <span>{row.status}</span>
                        <span className="text-cyan-300">QPU: {row.quantumTime}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Section 2: 3D Lattice & LWE Controls */}
            <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold tracking-wider text-emerald-400">
                  ZONE B · 3D LATTICE & LWE NOISE
                </span>
                {lattice.badRecoverySucceeded ? (
                  <span className="flex items-center gap-1 font-mono text-[10px] text-red-400">
                    <ShieldAlert className="h-3.5 w-3.5" /> EXPOSED
                  </span>
                ) : (
                  <span className="flex items-center gap-1 font-mono text-[10px] text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" /> QUANTUM-SAFE
                  </span>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <div className="mb-1 flex justify-between font-mono text-[11px]">
                    <span className="text-amber-300">PUBLIC BASIS SKEWNESS</span>
                    <span className="text-slate-100">{skewness}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={skewness}
                    onChange={(e) =>
                      onChangeLattice(Number(e.target.value), noiseLevel, noiseSeed, 'LATTICE_ZONE')
                    }
                    className="lab-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between font-mono text-[11px]">
                    <span className="text-cyan-300">LWE ERROR NOISE (||e||)</span>
                    <span className="text-slate-100">{noiseLevel.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.1}
                    step={0.05}
                    value={noiseLevel}
                    onChange={(e) =>
                      onChangeLattice(skewness, Number(e.target.value), noiseSeed, 'NOISE_CLOSEUP')
                    }
                    className="lab-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between font-mono text-[11px]">
                    <span className="text-slate-300">ERROR VECTOR ANGLE</span>
                    <span className="text-slate-100">{Math.round(noiseSeed * 360)}°</span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.95}
                    step={0.03}
                    value={noiseSeed}
                    onChange={(e) =>
                      onChangeLattice(skewness, noiseLevel, Number(e.target.value), 'NOISE_CLOSEUP')
                    }
                    className="lab-slider w-full"
                  />
                </div>
              </div>

              {/* Basis Layer Toggles */}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleGoodBasis}
                  className={`flex items-center justify-center gap-1.5 rounded border py-1.5 font-mono text-[10px] ${
                    showGoodBasis
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-[#272C36] bg-[#14171D] text-slate-400'
                  }`}
                >
                  {showGoodBasis ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  GOOD BASIS (PRIVATE)
                </button>
                <button
                  type="button"
                  onClick={onToggleBadBasis}
                  className={`flex items-center justify-center gap-1.5 rounded border py-1.5 font-mono text-[10px] ${
                    showBadBasis
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                      : 'border-[#272C36] bg-[#14171D] text-slate-400'
                  }`}
                >
                  {showBadBasis ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  BAD BASIS (PUBLIC)
                </button>
              </div>

              {/* Orthogonality Defect & Toy Kyber LWE Equation */}
              <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[11px]">
                <div className="rounded border border-[#272C36] bg-[#14171D] p-2">
                  <div className="text-[9px] text-slate-400">GOOD DEFECT δ(B)</div>
                  <div className="font-bold text-emerald-400">
                    {lattice.orthogonalityDefectGood.toFixed(2)}
                  </div>
                </div>
                <div className="rounded border border-[#272C36] bg-[#14171D] p-2">
                  <div className="text-[9px] text-slate-400">SKEW DEFECT δ(B′)</div>
                  <div className="font-bold text-amber-300">
                    {lattice.orthogonalityDefectBad.toFixed(1)}×
                  </div>
                </div>
              </div>

              <div className="mt-2.5 rounded border border-[#272C36] bg-[#14171D] p-2.5 font-mono text-[10px]">
                <div className="text-slate-400">ML-KEM / KYBER ALGEBRAIC VIEW (mod {kyberDemo.q})</div>
                <div className="mt-1 text-slate-200">
                  b = A·s + e = [{kyberDemo.publicB[0]}, {kyberDemo.publicB[1]}] (noise e = [
                  {kyberDemo.errorE[0]}, {kyberDemo.errorE[1]}])
                </div>
                <div className="mt-1 text-slate-400">
                  Attacker distance from secret:{' '}
                  <span
                    className={
                      lattice.badRecoverySucceeded ? 'text-red-400' : 'text-emerald-400'
                    }
                  >
                    {lattice.badRecoveryErrorDistance.toFixed(2)} units
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {mode === 'CHALLENGE' && (
          <BreachChallenge
            shorN={shorN}
            shorBase={shorBase}
            shorResult={shorResult}
            skewness={skewness}
            noiseLevel={noiseLevel}
            lattice={lattice}
            onConfigureShor={(N, a, focus) => onChangeShor(N, a, focus)}
            onConfigureLattice={(sk, nl, focus) => onChangeLattice(sk, nl, noiseSeed, focus)}
          />
        )}
      </div>
    </aside>
  );
};
