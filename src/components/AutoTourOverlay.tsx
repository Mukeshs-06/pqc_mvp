import React from 'react';
import { Award, CheckCircle2, Pause, Play, SkipForward, Square, Target } from 'lucide-react';

export interface TourBeat {
  id: number;
  title: string;
  caption: string;
  durationSec: number;
}

export const TOUR_BEATS: TourBeat[] = [
  {
    id: 0,
    title: '01 / 06 · Why Classical GPUs Hit a Wall',
    caption:
      'Factoring 2048-bit RSA grows sub-exponentially. Even large GPU clusters stall—yet quantum period-finding turns division into wave interference.',
    durationSec: 13,
  },
  {
    id: 1,
    title: '02 / 06 · Superposition & Modular Periodicity',
    caption:
      'Zone 01 prepares all 64 states equally, then evaluates f(x) = 2^x mod 21—creating a hidden cycle that repeats every r = 6 steps.',
    durationSec: 14,
  },
  {
    id: 2,
    title: '03 / 06 · Wave Cancellation & Shot Recovery',
    caption:
      'The Quantum Fourier Transform cancels wrong frequencies to zero and amplifies true harmonics (11, 21, 32, 43, 53). Measuring one peak + continued fractions cracks 21 = 3 × 7.',
    durationSec: 16,
  },
  {
    id: 3,
    title: '04 / 06 · Enter 3D Lattices (No Period to Exploit)',
    caption:
      'Moving to Zone 02: a 3D lattice grid has no neat periodic cycle for QFT. With clean orthogonal steps (0% skew), finding the nearest grid point is easy.',
    durationSec: 14,
  },
  {
    id: 4,
    title: '05 / 06 · Skewed Basis + LWE Noise Trap',
    caption:
      'Skewing the public amber basis (100%) and adding LWE noise (0.72) keeps Alice’s green private recovery clean while the red public-basis guess jumps to the wrong neighbor.',
    durationSec: 16,
  },
  {
    id: 5,
    title: '06 / 06 · From Intuition to NIST ML-KEM-768',
    caption:
      'Scaling this geometric trap up to 768 dimensions gives NIST ML-KEM (Kyber), stopping both classical GPUs and fault-tolerant quantum computers.',
    durationSec: 11,
  },
];

export const AutoTourBanner: React.FC<{
  beatIndex: number;
  paused: boolean;
  onTogglePause: () => void;
  onNext: () => void;
  onStop: () => void;
}> = ({ beatIndex, paused, onTogglePause, onNext, onStop }) => {
  const beat = TOUR_BEATS[beatIndex] ?? TOUR_BEATS[0];
  const pct = ((beatIndex + 1) / TOUR_BEATS.length) * 100;

  return (
    <div
      role="region"
      aria-label="Cinematic Auto-Tour"
      className="pointer-events-auto absolute bottom-14 left-3 right-3 z-30 mx-auto max-w-2xl rounded border border-cyan-500/40 bg-[#14171D]/95 p-3 shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold tracking-wider text-cyan-300">
          {beat.title}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? 'Resume auto-tour' : 'Pause auto-tour'}
            className="flex items-center gap-1 rounded border border-[#272C36] bg-[#1A1E26] px-2 py-0.5 font-mono text-[10px] text-slate-200 hover:border-cyan-400"
          >
            {paused ? <Play className="h-3 w-3 text-cyan-300" /> : <Pause className="h-3 w-3 text-amber-300" />}
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next tour step"
            className="flex items-center gap-1 rounded border border-[#272C36] bg-[#1A1E26] px-2 py-0.5 font-mono text-[10px] text-slate-200 hover:border-cyan-400"
          >
            <SkipForward className="h-3 w-3" /> Next
          </button>
          <button
            type="button"
            onClick={onStop}
            aria-label="Exit auto-tour"
            className="flex items-center gap-1 rounded border border-red-500/40 bg-red-500/10 px-2 py-0.5 font-mono text-[10px] text-red-300 hover:bg-red-500/20"
          >
            <Square className="h-2.5 w-2.5" /> Exit
          </button>
        </div>
      </div>

      <p className="mt-1.5 text-xs leading-relaxed text-slate-100">{beat.caption}</p>

      <div className="mt-2 h-1 w-full overflow-hidden rounded bg-[#272C36]">
        <div
          className="h-full bg-cyan-400 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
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
        <Award className="h-4 w-4" /> TOUR & LEARNING SUMMARY
      </div>
      <h2 id="summary-title" className="mt-2 text-xl font-semibold text-white">
        What You Just Explored in PQC Spatial Lab
      </h2>

      <div className="mt-4 space-y-2 text-xs text-slate-200">
        <div className="flex items-start gap-2 rounded border border-[#272C36] bg-[#0E1116] p-2.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
          <div>
            <strong>Shor’s QFT Solved RSA-21:</strong> 64-state interference isolated period{' '}
            <span className="font-mono text-cyan-300">r = 6</span>, factoring{' '}
            <span className="font-mono text-emerald-300">21 = 3 × 7</span> where classical GPUs scale poorly at 2048 bits.
          </div>
        </div>
        <div className="flex items-start gap-2 rounded border border-[#272C36] bg-[#0E1116] p-2.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div>
            <strong>LWE Noise Protected the 3D Lattice:</strong> Skewed public rounding missed the secret by{' '}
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
          Close
        </button>
      </div>
    </dialog>
  );
};
