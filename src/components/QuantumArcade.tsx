import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Cpu,
  HelpCircle,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Waves,
  X,
} from 'lucide-react';
import { labAudio } from '../utils/audio';

type ArcadeStage = 1 | 2;

export const QuantumArcade: React.FC<{
  onJumpToLab: () => void;
}> = ({ onJumpToLab }) => {
  const [stage, setStage] = useState<ArcadeStage>(1);
  const [showHowToPlay, setShowHowToPlay] = useState(true);

  // Stage 1: Wave Lock (zero math — sync the wave tuner until vault cracks!)
  const [tuner, setTuner] = useState(28);
  const [targetFreq, setTargetFreq] = useState(64);
  const [stage1Cleared, setStage1Cleared] = useState(false);
  const [gpuProgress, setGpuProgress] = useState(0.4);
  const [lockHoldMs, setLockHoldMs] = useState(0);

  // Stage 2: Signal Hideout (drag green core off dot + slant grid to trick sweeping drone!)
  const [gridSlant, setGridSlant] = useState(0);
  const [coreOffset, setCoreOffset] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [packetsDelivered, setPacketsDelivered] = useState(0);
  const [stage2Status, setStage2Status] = useState<string>(
    'Slant the grid and drag the green core slightly off the dot (stay inside the green ring!)'
  );
  const [stage2Won, setStage2Won] = useState(false);

  const canvas1Ref = useRef<HTMLCanvasElement | null>(null);
  const canvas2Ref = useRef<HTMLCanvasElement | null>(null);
  const draggingCoreRef = useRef(false);

  const freqDiff = Math.abs(tuner - targetFreq);
  const resonancePct = Math.max(0, Math.round(100 - freqDiff * 2.5));

  // Stage 1: Slow Classical GPU crawl + Resonance Lock timer
  useEffect(() => {
    if (stage !== 1 || stage1Cleared) return;
    const id = window.setInterval(() => {
      setGpuProgress((p) => (p < 4.2 ? Number((p + 0.05).toFixed(2)) : p));
      if (Math.abs(tuner - targetFreq) <= 4) {
        setLockHoldMs((prev) => {
          const next = prev + 100;
          if (next >= 900) {
            setStage1Cleared(true);
            labAudio.pulseSuccess();
          }
          return next;
        });
      } else {
        setLockHoldMs(0);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [stage, stage1Cleared, tuner, targetFreq]);

  // Stage 1: 60 FPS Animated Wave Lock Canvas
  useEffect(() => {
    if (stage !== 1) return;
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const canvas = canvas1Ref.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const t = (now - start) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Background grid
      ctx.fillStyle = '#0E1116';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1b2230';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Target Vault Pulse Wave (Amber)
      const fTarget = 0.018 + (targetFreq / 100) * 0.055;
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const y = h * 0.52 + Math.sin(x * fTarget - t * 3.2) * 42;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Player Quantum Tuner Wave (Cyan)
      const fPlayer = 0.018 + (tuner / 100) * 0.055;
      const isSynced = Math.abs(tuner - targetFreq) <= 4;
      ctx.strokeStyle = stage1Cleared ? '#10B981' : isSynced ? '#00D4FF' : '#38BDF8';
      ctx.lineWidth = isSynced ? 3 : 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const y = h * 0.52 + Math.sin(x * fPlayer - t * 3.2) * 42;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Constructive Interference Bars along center
      const syncFactor = Math.max(0, 1 - Math.abs(tuner - targetFreq) / 28);
      for (let i = 0; i < 24; i++) {
        const bx = 30 + i * ((w - 60) / 23);
        const rawPulse = Math.abs(Math.cos(i * 0.65 - t * 2));
        const barH = 8 + syncFactor * syncFactor * rawPulse * 78;
        ctx.fillStyle = stage1Cleared
          ? '#10B981'
          : isSynced
            ? '#00D4FF'
            : 'rgba(100, 116, 139, 0.55)';
        ctx.fillRect(bx - 5, h - 18 - barH, 10, barH);
      }

      // Animated Vault Ring on Right Side
      const vx = w - 85;
      const vy = 72;
      ctx.save();
      ctx.translate(vx, vy);
      ctx.rotate(stage1Cleared ? t * 2.4 : t * 0.5);
      ctx.strokeStyle = stage1Cleared ? '#10B981' : isSynced ? '#00D4FF' : '#EF4444';
      ctx.lineWidth = 4;
      ctx.setLineDash(stage1Cleared ? [10, 12] : [26, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = stage1Cleared ? '#10B981' : '#F1F5F9';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(stage1Cleared ? 'UNLOCKED!' : 'RSA VAULT', vx, vy + 4);

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [stage, tuner, targetFreq, stage1Cleared]);

  // Stage 2: Compute visual decoy hit vs safe zone (purely geometric game logic)
  const distFromDot = Math.hypot(coreOffset.dx, coreOffset.dy);
  const insideBobSafeBubble = distFromDot <= 42;
  const offDotEnough = distFromDot >= 16;
  const gridSkewedEnough = gridSlant >= 60;
  const isShielded = insideBobSafeBubble && offDotEnough && gridSkewedEnough;

  // Stage 2: Packet delivery progress ticker when shielded
  useEffect(() => {
    if (stage !== 2 || stage2Won) return;
    if (!insideBobSafeBubble) {
      setStage2Status('Too far from the center! Pull the green core back inside the green circle.');
      return;
    }
    if (!offDotEnough) {
      setStage2Status('Sitting right on the dot! Drag the green core slightly off the center dot.');
      return;
    }
    if (!gridSkewedEnough) {
      setStage2Status('Grid is still straight! Pull the Slant Grid slider past 60% to confuse the scanner.');
      return;
    }

    setStage2Status('Shield active! Scanner locks onto red decoy dots while your packets beam safely!');
    const id = window.setInterval(() => {
      setPacketsDelivered((p) => {
        const next = p + 1;
        labAudio.pulseSuccess();
        if (next >= 3) {
          setStage2Won(true);
          setStage2Status('Victory! 3/3 secret packets delivered safely while the scanner missed!');
        }
        return Math.min(3, next);
      });
    }, 1100);
    return () => window.clearInterval(id);
  }, [stage, stage2Won, insideBobSafeBubble, offDotEnough, gridSkewedEnough]);

  // Stage 2: 60 FPS Animated Signal Hideout Canvas
  useEffect(() => {
    if (stage !== 2) return;
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const canvas = canvas2Ref.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const t = (now - start) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#0E1116';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const spacing = 74;
      const slantFactor = (gridSlant / 100) * 0.9;

      // Draw slanted vs straight radar grid lines
      ctx.strokeStyle = gridSlant > 50 ? 'rgba(245, 158, 11, 0.25)' : 'rgba(100, 116, 139, 0.28)';
      ctx.lineWidth = 1.2;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(cx - 260, cy + i * spacing);
        ctx.lineTo(cx + 260, cy + i * spacing);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx + i * spacing - 220 * slantFactor, cy - 220);
        ctx.lineTo(cx + i * spacing + 220 * slantFactor, cy + 220);
        ctx.stroke();
      }

      // Draw grid dots
      for (let gx = -2; gx <= 2; gx++) {
        for (let gy = -2; gy <= 2; gy++) {
          const px = cx + gx * spacing + gy * spacing * slantFactor * 0.35;
          const py = cy + gy * spacing;
          ctx.fillStyle = gx === 0 && gy === 0 ? '#F1F5F9' : '#475569';
          ctx.beginPath();
          ctx.arc(px, py, gx === 0 && gy === 0 ? 5 : 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Bob's safe decoding bubble around center dot
      ctx.strokeStyle = insideBobSafeBubble ? 'rgba(16, 185, 129, 0.6)' : 'rgba(239, 68, 68, 0.7)';
      ctx.fillStyle = insideBobSafeBubble ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // Core position
      const coreX = cx + coreOffset.dx;
      const coreY = cy + coreOffset.dy;

      // Sweeping Quantum Scanner Drone
      const droneX = cx + Math.cos(t * 1.4) * 185;
      const droneY = 34;
      const decoyX = isShielded ? cx + spacing * 1.35 : coreX;
      const decoyY = isShielded ? cy - spacing : coreY;

      // Drone laser beam
      ctx.strokeStyle = isShielded ? 'rgba(239, 68, 68, 0.8)' : 'rgba(245, 158, 11, 0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(droneX, droneY + 10);
      ctx.lineTo(decoyX, decoyY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Drone body
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(droneX, droneY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FCA5A5';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SCANNER DRONE', droneX, droneY - 12);

      // Decoy hit marker if shielded
      if (isShielded) {
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(decoyX, decoyY, 11 + Math.sin(t * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#EF4444';
        ctx.fillText('WRONG DOT!', decoyX, decoyY - 16);
      }

      // Secret Green Core
      ctx.fillStyle = insideBobSafeBubble ? '#10B981' : '#EF4444';
      ctx.beginPath();
      ctx.arc(coreX, coreY, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#00D4FF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('SECRET (DRAG)', coreX, coreY + 24);

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [stage, gridSlant, coreOffset, insideBobSafeBubble, isShielded]);

  const handleCanvas2Move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingCoreRef.current || !canvas2Ref.current) return;
    const rect = canvas2Ref.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * canvas2Ref.current.width;
    const py = ((e.clientY - rect.top) / rect.height) * canvas2Ref.current.height;
    const dx = Math.max(-95, Math.min(95, px - canvas2Ref.current.width / 2));
    const dy = Math.max(-95, Math.min(95, py - canvas2Ref.current.height / 2));
    setCoreOffset({ dx, dy });
  };

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-[#0E1116] px-5 pb-6 pt-16">
      {/* How to Play, Outcome & What We Learn Dialog */}
      {showHowToPlay && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onCancel={() => setShowHowToPlay(false)}
          aria-labelledby="arcade-guide-title"
          className="intro w-full max-w-lg rounded-lg border border-cyan-500/45 bg-[#14171D] p-6 text-slate-100 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-widest text-cyan-400">
                <Sparkles className="h-3.5 w-3.5" /> WAVE LOCK & SIGNAL HIDEOUT
              </div>
              <h2 id="arcade-guide-title" className="mt-1 text-xl font-semibold text-white">
                How to Play & What You Will Learn
              </h2>
            </div>
            <button
              type="button"
              aria-label="Close game guide"
              onClick={() => setShowHowToPlay(false)}
              className="rounded border border-[#272C36] p-1 text-slate-400 hover:border-slate-500 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-200">
            <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
              <div className="font-mono text-[10px] font-bold tracking-wider text-cyan-300">
                HOW TO PLAY (2 QUICK STAGES)
              </div>
              <ul className="mt-1.5 space-y-1.5 text-slate-300">
                <li>
                  <strong className="text-white">Stage 1 · Wave Lock:</strong> Slide the{' '}
                  <em>Quantum Wave Tuner</em> until the blue wave overlaps the orange wave (≥ 90%
                  sync) and hold steady to unlock the RSA Vault.
                </li>
                <li>
                  <strong className="text-white">Stage 2 · Signal Hideout:</strong> Drag the green{' '}
                  <em>Secret</em> circle slightly off-center (stay inside the green dashed ring) and
                  pull <em>Slant the Radar Grid</em> past 60%.
                </li>
              </ul>
            </div>

            <div className="rounded border border-emerald-500/30 bg-emerald-500/10 p-3">
              <div className="font-mono text-[10px] font-bold tracking-wider text-emerald-300">
                GAME OUTCOME
              </div>
              <p className="mt-1 text-emerald-100/90">
                Break the classical RSA Vault in Stage 1, then safely deliver{' '}
                <strong>3 / 3 secret packets</strong> in Stage 2 while deflecting the sweeping
                Quantum Scanner Drone onto wrong decoy dots.
              </p>
            </div>

            <div className="rounded border border-amber-500/30 bg-amber-500/10 p-3">
              <div className="font-mono text-[10px] font-bold tracking-wider text-amber-300">
                WHAT WE LEARN (ZERO MATH)
              </div>
              <p className="mt-1 text-amber-100/90">
                <strong>1)</strong> Quantum computers beat normal GPUs by tuning into hidden wave
                rhythms (Shor’s QFT) instead of guessing keys one by one.{' '}
                <strong>2)</strong> Slanting the grid + nudging secrets with controlled noise
                (Lattice LWE) traps quantum scanners while keeping your real receiver safe.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                labAudio.pulseSuccess();
                setShowHowToPlay(false);
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded bg-cyan-300 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-200"
            >
              <Play className="h-4 w-4" /> Start Playing Stage 1
            </button>
          </div>
        </dialog>
      )}

      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#272C36] bg-[#14171D] p-3.5">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-widest text-cyan-400">
              <Sparkles className="h-3.5 w-3.5" /> ZERO-MATH VISUAL ARCADE · LEARN BY PLAYING
            </div>
            <h2 className="mt-0.5 text-base font-semibold text-white">
              Wave Lock & Signal Hideout
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHowToPlay(true)}
              className="flex items-center gap-1 rounded border border-[#272C36] bg-[#0E1116] px-2.5 py-1.5 font-mono text-xs text-amber-300 hover:border-amber-400/50"
            >
              <HelpCircle className="h-3.5 w-3.5" /> How to Play
            </button>
            <button
              type="button"
              onClick={() => {
                labAudio.click();
                setStage(1);
              }}
              className={`rounded border px-3 py-1.5 font-mono text-xs transition ${
                stage === 1
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-[#272C36] bg-[#0E1116] text-slate-400'
              }`}
            >
              1 · Wave Lock
            </button>
            <button
              type="button"
              onClick={() => {
                labAudio.click();
                setStage(2);
              }}
              className={`rounded border px-3 py-1.5 font-mono text-xs transition ${
                stage === 2
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-[#272C36] bg-[#0E1116] text-slate-400'
              }`}
            >
              2 · Signal Hideout
            </button>
          </div>
        </div>

        {/* Stage 1: Wave Lock */}
        {stage === 1 && (
          <div className="rounded border border-[#272C36] bg-[#14171D] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Waves className="h-4 w-4 text-cyan-400" />
                <span className="text-sm font-semibold text-slate-100">
                  Match the Vault’s Hidden Rhythm to Crack RSA
                </span>
              </div>
              <span className="rounded border border-[#272C36] bg-[#0E1116] px-2 py-0.5 font-mono text-xs text-cyan-300">
                Wave Sync: {resonancePct}%
              </span>
            </div>

            <canvas
              ref={canvas1Ref}
              width={720}
              height={240}
              className="w-full rounded border border-[#272C36]"
            />

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
                <div className="mb-1.5 flex justify-between font-mono text-xs">
                  <span className="text-cyan-300">QUANTUM WAVE TUNER</span>
                  <span className="text-slate-200">
                    {stage1Cleared ? 'LOCKED & CRACKED!' : `Hold steady (${Math.round((lockHoldMs / 900) * 100)}%)`}
                  </span>
                </div>
                <input
                  aria-label="Quantum wave tuner"
                  type="range"
                  min={10}
                  max={90}
                  value={tuner}
                  onChange={(e) => setTuner(Number(e.target.value))}
                  className="lab-slider w-full"
                />
                <p className="mt-2 text-xs text-slate-300">
                  Slide until the blue wave overlaps the orange wave. When they match, tall peaks pop
                  up and unlock the vault!
                </p>
              </div>

              <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="flex items-center gap-1 text-amber-300">
                    <Cpu className="h-3.5 w-3.5" /> NORMAL GPU LOCKPICK
                  </span>
                  <span className="text-slate-300">{gpuProgress.toFixed(1)}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded bg-[#1A1E26]">
                  <div className="h-full bg-amber-400" style={{ width: `${gpuProgress}%` }} />
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Normal GPUs guess one key at a time and crawl forever—while tuning the rhythm finds
                  the lock instantly.
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setStage1Cleared(false);
                  setLockHoldMs(0);
                  setGpuProgress(0.3);
                  setTargetFreq(25 + Math.floor(Math.random() * 55));
                }}
                className="flex items-center gap-1.5 rounded border border-[#272C36] bg-[#0E1116] px-3 py-1.5 font-mono text-xs text-slate-300 hover:border-slate-500"
              >
                <RotateCcw className="h-3.5 w-3.5" /> New Rhythm
              </button>

              {stage1Cleared && (
                <button
                  type="button"
                  onClick={() => setStage(2)}
                  className="flex items-center gap-1.5 rounded bg-emerald-400 px-4 py-1.5 font-mono text-xs font-bold text-slate-950 hover:bg-emerald-300"
                >
                  <Play className="h-3.5 w-3.5" /> Next: Hide From the Quantum Scanner →
                </button>
              )}
            </div>
          </div>
        )}

        {/* Stage 2: Signal Hideout */}
        {stage === 2 && (
          <div className="rounded border border-[#272C36] bg-[#14171D] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span className="text-sm font-semibold text-slate-100">
                  Trick the Quantum Scanner Using a Slanted Grid + Noise
                </span>
              </div>
              <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-xs text-emerald-300">
                Packets Safe: {packetsDelivered} / 3
              </span>
            </div>

            <canvas
              ref={canvas2Ref}
              width={720}
              height={280}
              onPointerDown={() => {
                draggingCoreRef.current = true;
              }}
              onPointerMove={handleCanvas2Move}
              onPointerUp={() => {
                draggingCoreRef.current = false;
              }}
              onPointerLeave={() => {
                draggingCoreRef.current = false;
              }}
              className="w-full cursor-grab rounded border border-[#272C36]"
            />

            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded border border-[#272C36] bg-[#0E1116] p-3">
                <div className="mb-1.5 flex justify-between font-mono text-xs">
                  <span className="text-amber-300">SLANT THE RADAR GRID</span>
                  <span className="text-slate-200">{gridSlant}%</span>
                </div>
                <input
                  aria-label="Slant the radar grid"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={gridSlant}
                  onChange={(e) => setGridSlant(Number(e.target.value))}
                  className="lab-slider w-full"
                />
                <p className="mt-2 text-xs text-slate-300">
                  Drag the green <strong>SECRET</strong> dot slightly off-center (inside the green
                  dashed ring), and slant the grid past 60%!
                </p>
              </div>

              <div className="flex flex-col justify-between rounded border border-[#272C36] bg-[#0E1116] p-3">
                <div
                  className={`font-mono text-xs ${
                    stage2Won
                      ? 'text-emerald-300'
                      : isShielded
                        ? 'text-cyan-300'
                        : 'text-amber-300'
                  }`}
                >
                  {stage2Status}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setGridSlant(0);
                      setCoreOffset({ dx: 0, dy: 0 });
                      setPacketsDelivered(0);
                      setStage2Won(false);
                    }}
                    className="flex items-center gap-1 rounded border border-[#272C36] bg-[#14171D] px-2.5 py-1 font-mono text-[11px] text-slate-300"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                  {stage2Won && (
                    <button
                      type="button"
                      onClick={onJumpToLab}
                      className="flex items-center gap-1 rounded bg-cyan-300 px-3 py-1 font-mono text-[11px] font-bold text-slate-950"
                    >
                      <Award className="h-3.5 w-3.5" /> Explore Full 3D Lab
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
