import React, { useState } from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Grid3X3,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  Target,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import {
  DEMO_DURATION_LABELS,
  type DemoChapter,
  type DemoDurationMode,
} from '../data/demoTimeline';
import type { VoiceOption } from '../utils/narration';

function formatTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getStationIcon(stationId: string) {
  switch (stationId) {
    case 'GPU-RIG':
    case 'RSA-MOD':
      return <Cpu className="h-4 w-4 text-amber-300" />;
    case 'QFT-SPEC':
    case 'PERIOD-R':
      return <Waves className="h-4 w-4 text-cyan-300" />;
    case 'BASIS-G':
    case 'BASIS-B':
      return <Grid3X3 className="h-4 w-4 text-emerald-300" />;
    default:
      return <ShieldCheck className="h-4 w-4 text-emerald-300" />;
  }
}

export const ContextualChapterCard: React.FC<{
  chapter: DemoChapter;
  totalChapters: number;
  progressPct: number;
  liveTelemetry: string;
  inline?: boolean;
}> = ({ chapter, totalChapters, progressPct, liveTelemetry, inline }) => {
  const toneColors = {
    cyan: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
    amber: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    red: 'border-red-500/40 bg-red-500/15 text-red-300',
    emerald: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  }[chapter.statusTone];

  return (
    <div
      className={
        inline
          ? 'w-full rounded border border-cyan-500/35 bg-[#0E1116] p-3'
          : 'pointer-events-auto hidden w-[330px] rounded border border-cyan-500/35 bg-[#14171D]/90 p-3.5 shadow-2xl backdrop-blur-sm transition-all duration-300 lg:absolute lg:left-3 lg:top-14 lg:z-20 lg:block'
      }
      aria-live="polite"
    >
      {/* Animated subtle connector pointer */}
      {!inline && (
        <svg
          className="pointer-events-none absolute -bottom-5 left-10 hidden h-5 w-16 sm:block"
          viewBox="0 0 64 20"
        >
          <path
            d={chapter.connectorSide === 'left' ? 'M 8 0 L 8 12 L 32 18' : 'M 56 0 L 56 12 L 32 18'}
            fill="none"
            stroke="#00d4ff"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
          <circle cx="32" cy="18" r="2.5" fill="#00d4ff" />
        </svg>
      )}

      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[9px] font-bold tracking-widest text-cyan-400">
          {chapter.chapterCode}
        </span>
        <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] ${toneColors}`}>
          {chapter.statusLabel}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <div className="rounded border border-[#272C36] bg-[#0E1116] p-1.5">
          {getStationIcon(chapter.stationId)}
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-xs font-semibold text-white">{chapter.sectionTitle}</h3>
          <div className="truncate font-mono text-[10px] text-slate-400">
            Explaining: {chapter.componentName}
          </div>
        </div>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-slate-200">{chapter.shortExplanation}</p>

      <div className="mt-2 rounded border border-[#272C36] bg-[#0E1116] px-2.5 py-1.5 font-mono text-[10px]">
        <div className="flex items-center justify-between text-slate-400">
          <span className="flex items-center gap-1">
            <Activity className="h-3 w-3 text-cyan-400" /> SIMULATED TELEMETRY
          </span>
          <span>
            {chapter.index + 1}/{totalChapters} ({Math.round(progressPct)}%)
          </span>
        </div>
        <div className="mt-0.5 truncate text-cyan-200">{liveTelemetry}</div>
      </div>

      <div className="mt-1.5 font-mono text-[9px] text-slate-400">{chapter.technicalNote}</div>
    </div>
  );
};

export const AutoTourBanner: React.FC<{
  chapter: DemoChapter;
  chapters: DemoChapter[];
  paused: boolean;
  speed: number;
  loop: boolean;
  durationMode: DemoDurationMode;
  remainingSec: number;
  totalSec: number;
  voiceEnabled: boolean;
  voiceVolume: number;
  musicEnabled: boolean;
  musicVolume: number;
  voices: VoiceOption[];
  selectedVoiceURI: string | null;
  presentationFullscreen: boolean;
  subtitlesText: string;
  onTogglePause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRestart: () => void;
  onStop: () => void;
  onChangeSpeed: (s: number) => void;
  onToggleLoop: () => void;
  onChangeDurationMode: (d: DemoDurationMode) => void;
  onToggleVoice: () => void;
  onChangeVoiceVolume: (v: number) => void;
  onSelectVoice: (uri: string) => void;
  onToggleMusic: () => void;
  onChangeMusicVolume: (v: number) => void;
  onTogglePresentationFullscreen: () => void;
  inline?: boolean;
}> = ({
  chapter,
  chapters,
  paused,
  speed,
  loop,
  durationMode,
  remainingSec,
  totalSec,
  voiceEnabled,
  voiceVolume,
  musicEnabled,
  musicVolume,
  voices,
  selectedVoiceURI,
  presentationFullscreen,
  subtitlesText,
  onTogglePause,
  onPrev,
  onNext,
  onRestart,
  onStop,
  onChangeSpeed,
  onToggleLoop,
  onChangeDurationMode,
  onToggleVoice,
  onChangeVoiceVolume,
  onSelectVoice,
  onToggleMusic,
  onChangeMusicVolume,
  onTogglePresentationFullscreen,
  inline,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const progressPct = totalSec > 0 ? ((totalSec - remainingSec) / totalSec) * 100 : 0;

  return (
    <div
      role="region"
      aria-label="Cinematic Auto Demo Controls"
      className={
        inline
          ? 'w-full rounded border border-cyan-500/45 bg-[#0E1116] p-3'
          : 'pointer-events-auto hidden max-w-3xl rounded border border-cyan-500/45 bg-[#14171D]/95 p-3 shadow-2xl backdrop-blur-sm lg:absolute lg:bottom-12 lg:left-3 lg:right-3 lg:z-30 lg:mx-auto lg:block'
      }
    >
      {/* Synchronized Subtitles Strip */}
      <div className="mb-2 rounded border border-[#272C36] bg-[#0E1116] px-3 py-1.5 text-center text-xs leading-snug text-slate-100">
        {subtitlesText}
      </div>

      {/* Main Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPrev}
            disabled={chapter.index === 0}
            aria-label="Previous chapter"
            className="rounded border border-[#272C36] bg-[#1A1E26] p-1.5 text-slate-200 hover:border-cyan-400 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? 'Resume demo' : 'Pause demo'}
            className="flex items-center gap-1 rounded border border-cyan-500/50 bg-cyan-500/20 px-2.5 py-1 font-mono text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/30"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next chapter"
            className="rounded border border-[#272C36] bg-[#1A1E26] p-1.5 text-slate-200 hover:border-cyan-400"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRestart}
            title="Restart demo"
            aria-label="Restart demo"
            className="rounded border border-[#272C36] bg-[#1A1E26] p-1.5 text-slate-300 hover:border-cyan-400"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Remaining time & Speed & Media */}
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
          <span className="rounded border border-[#272C36] bg-[#0E1116] px-2 py-1 text-slate-300">
            REM {formatTime(remainingSec)}
          </span>

          <select
            aria-label="Playback speed"
            value={speed}
            onChange={(e) => onChangeSpeed(Number(e.target.value))}
            className="rounded border border-[#272C36] bg-[#1A1E26] px-1.5 py-1 text-slate-200"
          >
            {[0.75, 1, 1.25, 1.5].map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleVoice}
            aria-pressed={voiceEnabled}
            title="Toggle voice narration (V)"
            className={`flex items-center gap-1 rounded border px-2 py-1 ${
              voiceEnabled
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                : 'border-[#272C36] bg-[#1A1E26] text-slate-400'
            }`}
          >
            {voiceEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
            Voice
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            aria-pressed={musicEnabled}
            title="Toggle ambient music (M)"
            className={`flex items-center gap-1 rounded border px-2 py-1 ${
              musicEnabled
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-[#272C36] bg-[#1A1E26] text-slate-400'
            }`}
          >
            <Music className="h-3 w-3" /> Music
          </button>

          <button
            type="button"
            onClick={onToggleLoop}
            aria-pressed={loop}
            title="Loop demo"
            className={`rounded border p-1 ${
              loop
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                : 'border-[#272C36] bg-[#1A1E26] text-slate-400'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onTogglePresentationFullscreen}
            aria-pressed={presentationFullscreen}
            title="Exhibition fullscreen presentation mode (F)"
            className={`rounded border p-1 ${
              presentationFullscreen
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                : 'border-[#272C36] bg-[#1A1E26] text-slate-300'
            }`}
          >
            {presentationFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen((v) => !v)}
            aria-expanded={settingsOpen}
            title="Demo duration, voice & volume settings"
            className="rounded border border-[#272C36] bg-[#1A1E26] p-1 text-slate-300 hover:border-cyan-400"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onStop}
            className="flex items-center gap-1 rounded border border-red-500/40 bg-red-500/15 px-2 py-1 text-red-300 hover:bg-red-500/25"
          >
            <Square className="h-2.5 w-2.5" /> Exit
          </button>
        </div>
      </div>

      {/* Expandable Audio / Duration Settings */}
      {settingsOpen && (
        <div className="mt-2.5 grid grid-cols-1 gap-2 border-t border-[#272C36] pt-2.5 font-mono text-[10px] sm:grid-cols-3">
          <div>
            <div className="mb-1 flex items-center gap-1 text-slate-400">
              <Settings2 className="h-3 w-3" /> DEMO LENGTH
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['QUICK', 'STANDARD', 'DETAILED'] as DemoDurationMode[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChangeDurationMode(d)}
                  className={`rounded border py-1 text-[9px] ${
                    durationMode === d
                      ? 'border-cyan-400 bg-cyan-500/20 text-white'
                      : 'border-[#272C36] bg-[#0E1116] text-slate-400'
                  }`}
                >
                  {DEMO_DURATION_LABELS[d].approx}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 flex justify-between text-slate-400">
              <span>VOICE VOLUME</span>
              <span>{Math.round(voiceVolume * 100)}%</span>
            </div>
            <input
              aria-label="Voice narration volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={voiceVolume}
              onChange={(e) => onChangeVoiceVolume(Number(e.target.value))}
              className="lab-slider w-full"
            />
            {voices.length > 0 && (
              <select
                aria-label="Select voice"
                value={selectedVoiceURI ?? ''}
                onChange={(e) => onSelectVoice(e.target.value)}
                className="mt-1.5 w-full rounded border border-[#272C36] bg-[#0E1116] px-1.5 py-0.5 text-[9px] text-slate-200"
              >
                <option value="">Default System Voice</option>
                {voices.slice(0, 12).map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <div className="mb-1 flex justify-between text-slate-400">
              <span>MUSIC VOLUME (AUTO-DUCKS)</span>
              <span>{Math.round(musicVolume * 100)}%</span>
            </div>
            <input
              aria-label="Background music volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={musicVolume}
              onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
              className="lab-slider w-full"
            />
            <div className="mt-1.5 text-[9px] text-slate-500">
              Shortcuts: Space Pause · ←/→ Step · M Music · V Voice · F Fullscreen
            </div>
          </div>
        </div>
      )}

      {/* Chapter Progress Bar */}
      <div className="mt-2 flex items-center gap-1.5">
        <div className="flex flex-1 gap-1">
          {chapters.map((c, idx) => (
            <div
              key={c.chapterCode}
              className={`h-1 flex-1 rounded-sm transition-all ${
                idx < chapter.index
                  ? 'bg-emerald-400'
                  : idx === chapter.index
                    ? 'bg-cyan-400'
                    : 'bg-[#272C36]'
              }`}
            />
          ))}
        </div>
        <span className="font-mono text-[9px] text-slate-400">
          {Math.min(100, Math.max(0, Math.round(progressPct)))}%
        </span>
      </div>
    </div>
  );
};

export const TourSummaryDialog: React.FC<{
  open: boolean;
  visitedCount: number;
  quizCorrectCount: number;
  latticeMissDistance: number;
  onClose: () => void;
  onGoToChallenge: () => void;
  onGoToLab: () => void;
}> = ({
  open,
  visitedCount,
  quizCorrectCount,
  latticeMissDistance,
  onClose,
  onGoToChallenge,
  onGoToLab,
}) => {
  if (!open) return null;

  return (
    <dialog
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      onCancel={onClose}
      aria-labelledby="summary-title"
      className="intro rounded-lg border border-cyan-500/40 bg-[#14171D] p-6 text-slate-100 shadow-2xl"
    >
      <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-emerald-400">
        <Award className="h-4 w-4" /> AUTO DEMO COMPLETE · LEARNING SUMMARY
      </div>
      <h2 id="summary-title" className="mt-2 text-xl font-semibold text-white">
        What You Just Explored in PQC Spatial Lab
      </h2>

      <div className="mt-4 space-y-2 text-xs text-slate-200">
        <div className="flex items-start gap-2 rounded border border-[#272C36] bg-[#0E1116] p-2.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
          <div>
            <strong>Shor’s QFT Solved RSA-21:</strong> 64-state wave interference isolated period{' '}
            <span className="font-mono text-cyan-300">r = 6</span>, factoring{' '}
            <span className="font-mono text-emerald-300">21 = 3 × 7</span> via continued fractions.
          </div>
        </div>
        <div className="flex items-start gap-2 rounded border border-[#272C36] bg-[#0E1116] p-2.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div>
            <strong>LWE Noise Protected the 3D Lattice:</strong> Skewed public rounding missed by{' '}
            <span className="font-mono text-amber-300">{latticeMissDistance.toFixed(2)} units</span>,
            illustrating the intuition behind NIST <strong>ML-KEM-768</strong>.
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
          <div className="rounded border border-[#272C36] bg-[#0E1116] p-2">
            <div className="text-[9px] text-slate-400">LESSONS EXPLORED</div>
            <div className="mt-0.5 font-bold text-white">{visitedCount} / 5</div>
          </div>
          <div className="rounded border border-[#272C36] bg-[#0E1116] p-2">
            <div className="text-[9px] text-slate-400">CONCEPT QUIZ SCORE</div>
            <div className="mt-0.5 font-bold text-emerald-400">{quizCorrectCount} / 5</div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={onGoToChallenge}
          className="flex flex-1 items-center justify-center gap-1.5 rounded bg-cyan-300 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-200"
        >
          <Target className="h-4 w-4" /> Try the 2-Stage Challenge
        </button>
        <button
          type="button"
          onClick={onGoToLab}
          className="rounded border border-slate-500 px-4 py-2.5 text-xs text-slate-200 hover:border-slate-300"
        >
          Open Free Lab
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-[#272C36] px-3 py-2.5 text-xs text-slate-400 hover:text-white"
        >
          Restore Previous State
        </button>
      </div>
    </dialog>
  );
};
