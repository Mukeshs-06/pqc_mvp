import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  Dices,
  Eye,
  EyeOff,
  Info,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sigma,
  StepForward,
} from 'lucide-react';
import {
  BRIEFING_CARDS,
  LAB_PRESETS,
  STATIONS,
  type AudienceLevel,
  type CameraFocus,
  type StationId,
} from '../data/curriculum';
import {
  SCALING_BENCHMARKS,
  SHOR_PRESETS,
  type ShorBatchResult,
  type ShorShotResult,
  type ShorSimulationResult,
} from '../engine/shor';
import {
  analyzeLattice3D,
  computeToyKyberLWE,
  type LatticeAnalysis,
  type LatticeGridRadius,
  type LatticeMonteCarloResult,
} from '../engine/lattice';
import { BreachChallenge } from './BreachChallenge';
import { labAudio } from '../utils/audio';
import type { GraphicsQuality, InterferenceStage } from './Scene3D';
import type { LatticeInspectMode } from '../data/demoTimeline';

export type AppMode = 'BRIEFING' | 'LAB' | 'CHALLENGE' | 'ARCADE';

export interface SimEventEntry {
  time: string;
  message: string;
  tone: 'info' | 'warn' | 'ok';
}

interface StationsDockProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  audience: AudienceLevel;
  onChangeAudience: (a: AudienceLevel) => void;
  selectedStation: StationId;
  onSelectStation: (id: StationId) => void;
  briefingStep: number;
  onChangeBriefingStep: (step: number) => void;
  shorN: number;
  shorBase: number;
  shorResult: ShorSimulationResult;
  onChangeShor: (N: number, a: number, focus?: CameraFocus) => void;
  interferenceStage: InterferenceStage;
  onChangeInterferenceStage: (stage: InterferenceStage) => void;
  isPlayingInterference: boolean;
  onTogglePlayInterference: () => void;
  lastShot: ShorShotResult | null;
  onSampleShot: () => void;
  batchResult: ShorBatchResult | null;
  onRunBatchShots: () => void;
  skewness: number;
  noiseLevel: number;
  noiseSeed: number;
  gridRadius: LatticeGridRadius;
  onChangeGridRadius: (r: LatticeGridRadius) => void;
  monteCarloResult: LatticeMonteCarloResult | null;
  onRunMonteCarlo: () => void;
  hasCustomDrag: boolean;
  lattice: LatticeAnalysis;
  onChangeLattice: (skewness: number, noiseLevel: number, noiseSeed?: number, focus?: CameraFocus) => void;
  onResetCustomDrag: () => void;
  showGoodBasis: boolean;
  showBadBasis: boolean;
  onToggleGoodBasis: () => void;
  onToggleBadBasis: () => void;
  onApplyPreset: (presetId: string) => void;
  visitedLessons: number[];
  quizAnswers: Record<number, number>;
  onSelectQuizAnswer: (step: number, optionIndex: number) => void;
  onOpenSummary: () => void;
  inspectMode: LatticeInspectMode;
  onChangeInspectMode: (m: LatticeInspectMode) => void;
  graphicsQuality: GraphicsQuality;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  eventLog: SimEventEntry[];
}

const STAGE_LABELS: Record<InterferenceStage, string> = {
  1: '01 · Superposition (64 Uniform States)',
  2: '02 · Periodicity (Modular Cycle)',
  3: '03 · QFT Wave Interference',
  4: '04 · Measurement & Continued Fractions',
};

export const StationsDock: React.FC<StationsDockProps> = ({
  mode,
  onModeChange,
  audience,
  onChangeAudience,
  selectedStation,
  onSelectStation,
  briefingStep,
  onChangeBriefingStep,
  shorN,
  shorBase,
  shorResult,
  onChangeShor,
  interferenceStage,
  onChangeInterferenceStage,
  isPlayingInterference,
  onTogglePlayInterference,
  lastShot,
  onSampleShot,
  batchResult,
  onRunBatchShots,
  skewness,
  noiseLevel,
  noiseSeed,
  gridRadius,
  onChangeGridRadius,
  monteCarloResult,
  onRunMonteCarlo,
  hasCustomDrag,
  lattice,
  onChangeLattice,
  onResetCustomDrag,
  showGoodBasis,
  showBadBasis,
  onToggleGoodBasis,
  onToggleBadBasis,
  onApplyPreset,
  visitedLessons,
  quizAnswers,
  onSelectQuizAnswer,
  onOpenSummary,
  inspectMode,
  onChangeInspectMode,
  graphicsQuality,
  onChangeGraphicsQuality,
  eventLog,
}) => {
  const panel = useRef<HTMLDivElement>(null);
  const [stationsOpen, setStationsOpen] = useState(false);
  const [showMath, setShowMath] = useState(false);
  const [showBenchmark, setShowBenchmark] = useState(false);
  const [handshakeMsg, setHandshakeMsg] = useState('VIT-PQC-2026');
  const [handshakeMode, setHandshakeMode] = useState<'RSA' | 'MLKEM'>('MLKEM');

  const quizCorrectCount = BRIEFING_CARDS.reduce(
    (sum, c) => (quizAnswers[c.step] === c.correctIndex ? sum + 1 : sum),
    0
  );
  const latticeZeroNoise = analyzeLattice3D(skewness, 0, [1, 0, 1], noiseSeed);

  const stationMeta = STATIONS.find((s) => s.id === selectedStation) ?? STATIONS[0];
  const isShor = stationMeta.focus === 'SHOR_ZONE';
  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
    setStationsOpen(false);
  }, [mode, briefingStep, selectedStation]);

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
        onChangeInterferenceStage(3);
        onSelectStation('QFT-SPEC');
        break;
      case 2:
        onChangeShor(21, 2, 'SHOR_ZONE');
        onChangeInterferenceStage(1);
        onTogglePlayInterference();
        break;
      case 3:
        onChangeLattice(0, 0.4, noiseSeed, 'LATTICE_ZONE');
        break;
      case 4:
        onChangeLattice(100, 0.4, noiseSeed, 'LATTICE_ZONE');
        break;
      case 5:
        onChangeLattice(100, 0.72, noiseSeed, 'NOISE_CLOSEUP');
        break;
    }
  };

  const classicalGroup = STATIONS.filter((s) => s.group === 'CLASSICAL & SHOR QFT');
  const latticeGroup = STATIONS.filter((s) => s.group === '3D SPATIAL LATTICE (PQC)');

  return (
    <aside aria-label="Learning controls" className="dock flex min-h-0 w-full flex-1 flex-col border-t border-[#272C36] bg-[#14171D] lg:h-full lg:w-[440px] lg:flex-none lg:border-l lg:border-t-0">
      {/* Top Intrino-style Stations Grid */}
      <div className="shrink-0 border-b border-[#272C36] px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <button aria-expanded={stationsOpen} onClick={() => setStationsOpen(!stationsOpen)}
            className="rounded px-2 text-sm font-semibold text-cyan-300">{stationsOpen ? 'Hide stations' : 'Stations +'}</button>
          <div className="flex items-center gap-1 rounded border border-[#272C36] bg-[#0E1116] p-0.5 font-mono text-[9px]">
            {(['BEGINNER', 'ENGINEER'] as AudienceLevel[]).map((lvl) => (
              <button
                key={lvl} aria-pressed={audience === lvl}
                type="button"
                onClick={() => onChangeAudience(lvl)}
                className={`rounded px-1.5 py-0.5 transition ${
                  audience === lvl ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Scrollable Context Dock */}
      {mode === 'BRIEFING' && (
        <div className="border-b border-[#272C36]">
          <div className="flex items-center justify-between px-3 pt-2 font-mono text-[10px] text-slate-400">
            <span>Progress: {visitedLessons.length}/5 lessons · Quiz: {quizCorrectCount}/5</span>
            <button
              type="button"
              onClick={onOpenSummary}
              className="text-cyan-300 hover:underline"
            >
              Summary
            </button>
          </div>
            <div className="steps flex items-center justify-between gap-1 px-3 py-2">
              <button
                type="button"
                disabled={briefingStep === 0}
                onClick={() => onChangeBriefingStep(briefingStep - 1)}
                className="flex items-center gap-1 rounded border border-[#272C36] bg-[#181C24] px-3 py-1.5 font-mono text-xs text-slate-200 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Back
              </button>
              <div className="flex gap-1.5">
                {BRIEFING_CARDS.map((c, idx) => {
                  const visited = visitedLessons.includes(idx);
                  return (
                    <button
                      key={c.step}
                      aria-label={`Lesson ${idx + 1}: ${c.title}`}
                      aria-current={idx === briefingStep ? 'step' : undefined}
                      type="button"
                      onClick={() => onChangeBriefingStep(idx)}
                      className={`relative h-7 w-6 rounded-sm font-mono text-xs transition ${
                        idx === briefingStep
                          ? 'bg-cyan-400 font-bold text-black'
                          : visited
                            ? 'border border-emerald-500/40 bg-[#1B2A24] text-emerald-200'
                            : 'bg-[#272C36] text-slate-300 hover:bg-slate-600'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"

                onClick={() => briefingStep === BRIEFING_CARDS.length - 1 ? onModeChange('LAB') : onChangeBriefingStep(briefingStep + 1)}
                className="flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 font-mono text-xs text-cyan-300 disabled:opacity-40"
              >
                {briefingStep === BRIEFING_CARDS.length - 1 ? 'Lab' : 'Next'} <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
        </div>
      )}
      {mode === 'LAB' && (
        <div className="flex gap-2 p-2">
          <button className="zone" aria-pressed={isShor} onClick={() => onSelectStation('QFT-SPEC')}>1 · Find factors</button>
          <button className="zone" aria-pressed={!isShor} onClick={() => onSelectStation('LWE-ERR')}>2 · Explore noise</button>
        </div>
      )}
      <div id="lesson" tabIndex={-1} ref={panel} className="flex-1 overflow-y-auto p-3.5">
        {stationsOpen && <div className="mb-4">
        {mode === 'BRIEFING' && <p className="mb-2 text-sm">Choose a station to open its lab controls.</p>}
        <div className="mb-1.5 font-mono text-[9px] tracking-widest text-slate-400">
          QUANTUM SHOR · RSA vs CLOUD GPU
        </div>
        <div className="mb-3 grid grid-cols-4 gap-1.5">
          {classicalGroup.map((st) => {
            const active = selectedStation === st.id;
            const dots = getStationDots(st.id);
            return (
              <button
                key={st.id} aria-pressed={active} aria-label={st.name}
                type="button"
                onClick={() => {
                  labAudio.click();
                  setStationsOpen(false);
                  if (mode === 'BRIEFING') onModeChange('LAB');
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

        <div className="mb-1.5 font-mono text-[9px] tracking-widest text-slate-400">
          3D SPATIAL LATTICE · LWE & KYBER
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {latticeGroup.map((st) => {
            const active = selectedStation === st.id;
            const dots = getStationDots(st.id);
            return (
              <button
                key={st.id} aria-pressed={active} aria-label={st.name}
                type="button"
                onClick={() => {
                  labAudio.click();
                  setStationsOpen(false);
                  if (mode === 'BRIEFING') onModeChange('LAB');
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
        </div>}
        {mode === 'LAB' && <div className="mb-3">
      {/* Selected Station Telemetry Header */}
      <div className="border-b border-[#272C36] bg-[#101319] px-3.5 py-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-semibold text-cyan-400">
            INSPECTOR · {stationMeta.id}
          </span>
          <span className="font-mono text-[10px] text-slate-400">{stationMeta.name}</span>
        </div>
        <p className="mt-1 text-[11px] leading-snug text-slate-300">
          {audience === 'BEGINNER' ? stationMeta.beginnerSummary : stationMeta.engineerSummary}
        </p>
        {audience === 'ENGINEER' && stationMeta.formula && (
          <div className="mt-1.5 rounded border border-[#272C36] bg-[#14171D] px-2 py-1 font-mono text-[10px] text-slate-200">
            {stationMeta.formula}
          </div>
        )}

        {/* Simulated Digital Twin KPIs & 3D Inspection Modes */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5 font-mono text-[9px]">
          <div className="rounded border border-[#272C36] bg-[#14171D] p-1.5">
            <div className="text-slate-400">SIM QFT PERIOD</div>
            <div className="mt-0.5 text-[11px] font-bold text-cyan-300">
              r = {shorResult.truePeriod ?? '—'}
            </div>
          </div>
          <div className="rounded border border-[#272C36] bg-[#14171D] p-1.5">
            <div className="text-slate-400">SKEW DEFECT</div>
            <div className="mt-0.5 text-[11px] font-bold text-amber-300">
              {lattice.orthogonalityDefectBad.toFixed(1)}×
            </div>
          </div>
          <div className="rounded border border-[#272C36] bg-[#14171D] p-1.5">
            <div className="text-slate-400">PUBLIC ERR</div>
            <div
              className={`mt-0.5 text-[11px] font-bold ${
                lattice.badRecoverySucceeded ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {lattice.badRecoveryErrorDistance.toFixed(2)} u
            </div>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-1 font-mono text-[9px]">
          <div className="flex gap-1">
            {(
              [
                ['NORMAL', 'Standard'],
                ['EXPLODED', 'Exploded'],
                ['CROSS_SECTION', 'Slice'],
                ['ISOLATED', 'Isolate'],
              ] as Array<[LatticeInspectMode, string]>
            ).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                aria-pressed={inspectMode === m}
                onClick={() => {
                  labAudio.click();
                  onChangeInspectMode(m);
                }}
                className={`rounded border px-1.5 py-0.5 ${
                  inspectMode === m
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-[#272C36] bg-[#14171D] text-slate-400 hover:text-slate-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <select
            aria-label="Graphics quality"
            value={graphicsQuality}
            onChange={(e) => onChangeGraphicsQuality(e.target.value as GraphicsQuality)}
            className="rounded border border-[#272C36] bg-[#14171D] px-1.5 py-0.5 text-[9px] text-slate-300"
          >
            <option value="LOW">3D: Low</option>
            <option value="MEDIUM">3D: Med</option>
            <option value="HIGH">3D: High</option>
            <option value="ULTRA">3D: Ultra</option>
          </select>
        </div>
      </div>

        </div>}
        {mode === 'BRIEFING' && (
          <div className="space-y-3">
            {/* Guided Learning Card */}
            <div className="rounded border border-[#272C36] bg-[#0E1116] p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold tracking-widest text-cyan-400">
                  {currentCard.code}
                </span>
                <span className="font-mono text-[10px] text-slate-400">Left / right arrows</span>
              </div>

              <h3 aria-live="polite" className="mt-1.5 text-xl font-semibold text-white">{currentCard.title}</h3>
              <div className="mt-0.5 text-[11px] font-medium text-amber-300">
                {currentCard.subtitle}
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-200">
                {audience === 'BEGINNER' ? currentCard.beginnerText : currentCard.engineerText}
              </p>

              <p role="status" className="mt-3 text-sm text-cyan-200">
                {currentCard.step === 1 && 'Look for the tall bars in the chart.'}
                {currentCard.step === 2 && (isPlayingInterference ? STAGE_LABELS[interferenceStage] :
                  lastShot?.explanation ?? 'Play the four stages to sample one result.')}
                {currentCard.step >= 3 && `Original point recovered? Straight basis: ${lattice.goodRecoverySucceeded ? 'yes' : 'no'}. Skewed basis: ${lattice.badRecoverySucceeded ? 'yes' : 'no'}.`}
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={currentCard.step === 2 && isPlayingInterference} onClick={handleBriefingAction}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-500/15 px-3 py-2 font-mono text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/25"
                >
                  <Play className="h-3.5 w-3.5" /> {currentCard.actionLabel}
                </button>
                <button
                  type="button"
                  aria-expanded={showMath} onClick={() => setShowMath((v) => !v)}
                  className="flex items-center gap-1 rounded border border-[#272C36] bg-[#181C24] px-2.5 py-2 font-mono text-[10px] text-slate-300 hover:border-slate-500"
                >
                  <Sigma className="h-3 w-3" /> {showMath ? 'HIDE' : 'MATH'}
                </button>
              </div>

              <div className="mt-2.5 rounded border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] leading-relaxed text-amber-100">
                <span className="font-mono text-[10px] font-bold tracking-wider text-amber-300">
                  Why it matters{' '}
                </span>
                {currentCard.whyGpuFails}
              </div>

              {showMath && (
                <div className="mt-2.5 rounded border border-[#272C36] bg-[#14171D] p-2.5 font-mono text-[11px] leading-relaxed text-slate-300">
                  {currentCard.mathDetail}
                </div>
              )}
            </div>

            {/* Concept Check */}
            <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
              <div className="font-mono text-[10px] tracking-widest text-emerald-400">
                QUICK CONCEPT CHECK
              </div>
              <p className="mt-1 text-xs font-medium text-slate-100">{currentCard.quizQuestion}</p>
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
                        onSelectQuizAnswer(currentCard.step, idx);
                      }}
                      className={`w-full rounded border px-2.5 py-1.5 text-left text-[11px] transition ${cls}`}
                    >
                      {answered && isCorrect ? 'Correct answer · ' : chosen ? 'Your answer · ' : ''}{opt}
                    </button>
                  );
                })}
              </div>
              {selectedQuizAnswer !== undefined && (
                <p className="mt-2 border-t border-[#272C36] pt-2 text-[11px] text-slate-300">
                  <span role="status">{selectedQuizAnswer === currentCard.correctIndex ? 'Correct. ' : 'Try again. '}{currentCard.quizExplanation}</span>
                </p>
              )}
            </div>

          </div>
        )}

        {mode === 'LAB' && (
          <div className="space-y-3.5">
            {/* Presets Strip */}
            <details><summary className="cursor-pointer text-sm text-slate-300">Try a preset scenario</summary>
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
            </details>

            {isShor && <>
            {/* Section 1: Shor's QFT + 4-Stage Interference + Measurement Shot */}
            <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold tracking-wider text-cyan-400">
                  ZONE A · SHOR’S QFT & SHOT SAMPLER
                </span>
                <button
                  type="button"
                  onClick={() => setShowBenchmark((v) => !v)}
                  className="flex items-center gap-1 font-mono text-[10px] text-amber-300 hover:underline"
                >
                  <Cpu className="h-3 w-3" /> {showBenchmark ? 'HIDE BENCHMARK' : 'GPU BENCHMARK'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1">
                {SHOR_PRESETS.map((p) => (
                  <button
                    key={p.N}
                    type="button"
                    onClick={() => {
                      labAudio.click();
                      onChangeShor(p.N, p.defaultBase, 'SHOR_ZONE');
                    }}
                    className={`rounded border py-1 font-mono text-[10px] transition ${
                      shorN === p.N
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-[#272C36] bg-[#14171D] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    N={p.N} ({p.recommendedQ}Q)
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

              {/* 4-Stage Quantum Interference Playback */}
              <div className="mt-3 rounded border border-[#272C36] bg-[#14171D] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-cyan-300">
                    {STAGE_LABELS[interferenceStage]}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={onTogglePlayInterference}
                      title="Play / Pause 4-Stage Interference"
                      className="rounded border border-[#272C36] bg-[#0E1116] p-1 text-slate-200 hover:border-cyan-400"
                    >
                      {isPlayingInterference ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeInterferenceStage(((interferenceStage % 4) + 1) as InterferenceStage)
                      }
                      title="Next Stage"
                      className="rounded border border-[#272C36] bg-[#0E1116] p-1 text-slate-200 hover:border-cyan-400"
                    >
                      <StepForward className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeInterferenceStage(1)}
                      title="Replay from Stage 1"
                      className="rounded border border-[#272C36] bg-[#0E1116] p-1 text-slate-200 hover:border-cyan-400"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1">
                  {([1, 2, 3, 4] as InterferenceStage[]).map((st) => (
                    <button
                      key={st} aria-pressed={interferenceStage === st}
                      type="button"
                      onClick={() => onChangeInterferenceStage(st)}
                      className={`rounded py-0.5 font-mono text-[9px] transition ${
                        interferenceStage === st
                          ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                          : 'bg-[#0E1116] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {['Start', 'Repeat', 'Peaks', 'Measure'][st - 1]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sample Quantum Shot & 1000-Shot Batch Stress Tester */}
              <div className="mt-2.5 space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      labAudio.pulseSuccess();
                      onSampleShot();
                    }}
                    className="flex items-center justify-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/15 py-1.5 font-mono text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/25"
                  >
                    <Dices className="h-3.5 w-3.5" /> Measure once
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      labAudio.pulseSuccess();
                      onRunBatchShots();
                    }}
                    className="flex items-center justify-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 py-1.5 font-mono text-[10px] font-semibold text-amber-300 hover:bg-amber-500/25"
                  >
                    Run 1,000 Shots
                  </button>
                </div>
                {lastShot && (
                  <div className="rounded border border-[#272C36] bg-[#14171D] p-2 font-mono text-[10px] leading-relaxed text-slate-200">
                    <span role="status">{lastShot.explanation}</span>
                  </div>
                )}
                {batchResult && (
                  <div className="rounded border border-amber-500/30 bg-[#14171D] p-2 font-mono text-[10px] text-slate-200">
                    <div className="flex justify-between text-amber-300">
                      <span>1,000-SHOT BATCH ({shorResult.Q}-STATE FFT)</span>
                      <span>{batchResult.durationMs.toFixed(1)} ms</span>
                    </div>
                    <div className="mt-1 text-slate-300">
                      Factored: <strong className="text-emerald-300">{batchResult.successCount}/1000</strong> (
                      {((batchResult.successCount / batchResult.shots) * 100).toFixed(1)}%) · DC k=0:{' '}
                      {batchResult.zeroCount} · Retry: {batchResult.retryCount}
                    </div>
                  </div>
                )}
              </div>

              {showBenchmark && (
                <div className="mt-2.5 space-y-1.5 border-t border-[#272C36] pt-2.5">
                  <div className="font-mono text-[10px] text-slate-400">
                    VERIFIED COMPLEXITY & PUBLISHED PROJECTIONS
                  </div>
                  {SCALING_BENCHMARKS.map((row) => (
                    <div
                      key={row.scheme}
                      className="rounded border border-[#272C36] bg-[#14171D] p-2 font-mono text-[10px]"
                    >
                      <div className="flex justify-between text-slate-100">
                        <span className="font-semibold">{row.scheme}</span>
                        <span className="text-amber-300">{row.parameterNote}</span>
                      </div>
                      <div className="mt-1 text-slate-300">{row.publishedProjection}</div>
                      <div className="mt-1 flex justify-between text-[9px] text-slate-400">
                        <span>{row.classicalComplexity}</span>
                        <span>{row.sourceNote}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            </>}
            {!isShor && <>
            {/* Section 2: 3D Lattice & LWE Controls */}
            <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold tracking-wider text-emerald-400">
                  ZONE B · 3D LATTICE & LWE NOISE
                </span>
                {lattice.badRecoverySucceeded ? (
                  <span className="flex items-center gap-1 font-mono text-[10px] text-red-400">
                    <ShieldAlert className="h-3.5 w-3.5" /> PUBLIC RECOVERED
                  </span>
                ) : (
                  <span className="flex items-center gap-1 font-mono text-[10px] text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" /> PUBLIC MISLED
                  </span>
                )}
              </div>

              <div className="mb-2.5 flex items-start gap-1.5 rounded border border-[#272C36] bg-[#14171D] p-2 text-[10px] leading-snug text-slate-300">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                <span>
                  Drag the cyan point or use the sliders with arrow keys. Set skew to 100% and raise noise from zero. Watch which basis misses the point. This is a geometric analogy for ML-KEM.
                </span>
              </div>

              {hasCustomDrag && (
                <button
                  type="button"
                  onClick={onResetCustomDrag}
                  className="mb-2.5 flex w-full items-center justify-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 py-1 font-mono text-[10px] text-cyan-300"
                >
                  <RotateCcw className="h-3 w-3" /> SNAP TARGET BACK TO SLIDER VECTOR
                </button>
              )}

              <div className="space-y-3">
                <div>
                  <div className="mb-1 flex justify-between font-mono text-[11px]">
                    <span className="text-amber-300">PUBLIC BASIS SKEWNESS</span>
                    <span className="text-slate-100">{skewness}%</span>
                  </div>
                  <input
                    aria-label="Basis skewness in percent" type="range"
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
                    aria-label="Noise magnitude" type="range"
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
                    aria-label="Noise direction" type="range"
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

              {/* Before-and-After LWE Noise Comparison */}
              <div className="mt-2.5 rounded border border-[#272C36] bg-[#14171D] p-2.5 font-mono text-[10px]">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-slate-300">BEFORE vs. AFTER NOISE (SKEW {skewness}%)</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeLattice(skewness, noiseLevel > 0.05 ? 0 : 0.72, noiseSeed, 'NOISE_CLOSEUP')
                    }
                    className="rounded border border-cyan-500/40 bg-cyan-500/10 px-1.5 py-0.5 text-[9px] text-cyan-300 hover:bg-cyan-500/20"
                  >
                    {noiseLevel > 0.05 ? 'Test Zero Noise' : 'Restore 0.72 Noise'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="rounded border border-[#272C36] bg-[#0E1116] p-1.5">
                    <div className="text-[9px] text-slate-400">BEFORE (e = 0.00)</div>
                    <div className="mt-0.5 text-red-400">
                      Public err: {latticeZeroNoise.badRecoveryErrorDistance.toFixed(2)} u
                    </div>
                  </div>
                  <div className="rounded border border-[#272C36] bg-[#0E1116] p-1.5">
                    <div className="text-[9px] text-slate-400">AFTER (e = {noiseLevel.toFixed(2)})</div>
                    <div
                      className={`mt-0.5 ${
                        lattice.badRecoverySucceeded ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      Public err: {lattice.badRecoveryErrorDistance.toFixed(2)} u
                    </div>
                  </div>
                </div>
              </div>

              {/* Large Dataset Grid Size & 500-Trial Monte Carlo Stress Test */}
              <div className="mt-2.5 rounded border border-[#272C36] bg-[#14171D] p-2.5 font-mono text-[10px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-300">3D GRID SIZE</span>
                  <div className="flex gap-1">
                    {([
                      [2, '125 pts'],
                      [3, '343 pts'],
                      [4, '729 pts'],
                    ] as Array<[LatticeGridRadius, string]>).map(([rad, lbl]) => (
                      <button
                        key={rad}
                        type="button"
                        onClick={() => {
                          labAudio.click();
                          onChangeGridRadius(rad);
                        }}
                        className={`rounded border px-1.5 py-0.5 text-[9px] ${
                          gridRadius === rad
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                            : 'border-[#272C36] bg-[#0E1116] text-slate-400'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    labAudio.pulseSuccess();
                    onRunMonteCarlo();
                  }}
                  className="mt-2 w-full rounded border border-emerald-500/40 bg-emerald-500/15 py-1 font-mono text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
                >
                  RUN 500-TRIAL MONTE CARLO STRESS TEST
                </button>
                {monteCarloResult && (
                  <div className="mt-1.5 text-[10px] text-slate-300">
                    Private OK: <strong className="text-emerald-300">{(monteCarloResult.goodSuccessRate * 100).toFixed(0)}%</strong> · Public OK:{' '}
                    <strong className="text-amber-300">{(monteCarloResult.badSuccessRate * 100).toFixed(1)}%</strong> · Mean Err:{' '}
                    {monteCarloResult.meanBadError.toFixed(2)} u ({monteCarloResult.durationMs.toFixed(1)} ms)
                  </div>
                )}
              </div>

              {/* Live Fractional-to-Rounded Coordinate Table */}
              <div className="mt-2.5 rounded border border-[#272C36] bg-[#14171D] p-2.5 font-mono text-[10px]">
                <div className="text-slate-400">LIVE COORDINATE ROUNDING (DRAG TARGET TO WATCH)</div>
                <div className="mt-1.5 space-y-1 text-[9.5px]">
                  <div className="flex justify-between text-cyan-200">
                    <span>Target t</span>
                    <span>
                      [{lattice.targetPoint.map((v) => v.toFixed(2)).join(', ')}]
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span>Alice (Private)</span>
                    <span>
                      [{lattice.goodFractionalCoords.map((v) => v.toFixed(2)).join(', ')}] → [
                      {lattice.goodRoundedCoords.join(', ')}]
                    </span>
                  </div>
                  <div
                    className={`flex justify-between ${
                      lattice.badRecoverySucceeded ? 'text-red-400' : 'text-amber-300'
                    }`}
                  >
                    <span>Attacker (Skew)</span>
                    <span>
                      [{lattice.badFractionalCoords.map((v) => v.toFixed(2)).join(', ')}] → [
                      {lattice.badRoundedCoords.join(', ')}]
                    </span>
                  </div>
                </div>
              </div>

              {/* Interactive Quantum-Safe Handshake Message Demo */}
              <div className="mt-2.5 rounded border border-[#272C36] bg-[#14171D] p-2.5 font-mono text-[10px]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 text-slate-300">
                    <Lock className="h-3 w-3 text-cyan-400" /> LIVE ENCRYPTED MESSAGE TEST
                  </span>
                  <div className="flex gap-1 text-[9px]">
                    <button
                      type="button"
                      onClick={() => setHandshakeMode('RSA')}
                      className={`rounded border px-1.5 py-0.5 ${
                        handshakeMode === 'RSA'
                          ? 'border-red-400 bg-red-500/20 text-red-300'
                          : 'border-[#272C36] bg-[#0E1116] text-slate-400'
                      }`}
                    >
                      RSA
                    </button>
                    <button
                      type="button"
                      onClick={() => setHandshakeMode('MLKEM')}
                      className={`rounded border px-1.5 py-0.5 ${
                        handshakeMode === 'MLKEM'
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                          : 'border-[#272C36] bg-[#0E1116] text-slate-400'
                      }`}
                    >
                      ML-KEM
                    </button>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <Send className="h-3 w-3 shrink-0 text-slate-400" />
                  <input
                    aria-label="Test secret message"
                    type="text"
                    maxLength={18}
                    value={handshakeMsg}
                    onChange={(e) => setHandshakeMsg(e.target.value)}
                    className="w-full rounded border border-[#272C36] bg-[#0E1116] px-2 py-1 text-[10px] text-slate-100 outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="mt-2 space-y-1 rounded border border-[#272C36] bg-[#0E1116] p-2 text-[9.5px]">
                  {handshakeMode === 'RSA' ? (
                    <>
                      <div className="text-red-400">
                        Shor QFT cracked N={shorN} (r={shorResult.truePeriod ?? '?'}) → Key Leaked!
                      </div>
                      <div className="text-slate-300">
                        Attacker reads: <strong className="text-red-300">"{handshakeMsg || 'EMPTY'}"</strong>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-emerald-300">
                        Bob (Private Basis):{' '}
                        {lattice.goodRecoverySucceeded
                          ? `Decrypted "${handshakeMsg || 'EMPTY'}"`
                          : 'Noise exceeded decoding cell!'}
                      </div>
                      <div
                        className={
                          lattice.badRecoverySucceeded ? 'text-red-400' : 'text-amber-300'
                        }
                      >
                        Quantum Attacker (Skew):{' '}
                        {lattice.badRecoverySucceeded
                          ? `WARN: Key recovered → "${handshakeMsg || 'EMPTY'}"`
                          : `Garbled (${Array.from(handshakeMsg || 'MSG')
                              .map((ch, i) => String.fromCharCode(65 + ((ch.charCodeAt(0) + i * 7 + 13) % 26)))
                              .join('')})`}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-2.5 rounded border border-[#272C36] bg-[#14171D] p-2.5 font-mono text-[10px]">
                <div className="text-slate-400">TOY LWE ANALOGY (mod {kyberDemo.q})</div>
                <div className="mt-1 text-slate-200">
                  b = A·s + e = [{kyberDemo.publicB[0]}, {kyberDemo.publicB[1]}] (e = [
                  {kyberDemo.errorE[0]}, {kyberDemo.errorE[1]}])
                </div>
                <div className="mt-1 text-slate-400">
                  Public-basis miss distance:{' '}
                  <span className={lattice.badRecoverySucceeded ? 'text-red-400' : 'text-emerald-400'}>
                    {lattice.badRecoveryErrorDistance.toFixed(2)} units
                  </span>
                </div>
              </div>
            </div>
            </>}
            <button className="zone w-full" onClick={() => isShor ? onSelectStation('LWE-ERR') : onModeChange('CHALLENGE')}>
              {isShor ? 'Next · Explore noise' : 'Try the challenge'}
            </button>

            <details className="rounded border border-[#272C36] bg-[#0E1116] p-2">
              <summary className="cursor-pointer font-mono text-[10px] text-slate-400">
                SIMULATED EVENT TIMELINE ({eventLog.length})
              </summary>
              <div className="mt-2 max-h-28 space-y-1 overflow-y-auto font-mono text-[9px]">
                {eventLog.map((ev, i) => (
                  <div key={i} className="flex gap-1.5 text-slate-300">
                    <span className="shrink-0 text-slate-500">{ev.time}</span>
                    <span
                      className={
                        ev.tone === 'warn'
                          ? 'text-amber-300'
                          : ev.tone === 'ok'
                            ? 'text-emerald-300'
                            : 'text-cyan-200'
                      }
                    >
                      {ev.message}
                    </span>
                  </div>
                ))}
              </div>
            </details>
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
