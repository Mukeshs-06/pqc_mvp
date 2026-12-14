import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Box,
  Film,
  Grid2X2,
  Maximize2,
  Minimize2,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BRIEFING_CARDS,
  LAB_PRESETS,
  STATIONS,
  type AudienceLevel,
  type CameraFocus,
  type StationId,
} from './data/curriculum';
import {
  getDemoChaptersForDuration,
  type DemoDurationMode,
  type LatticeInspectMode,
} from './data/demoTimeline';
import {
  runShorShotBatch,
  runShorSimulation,
  sampleQftShot,
  type ShorBatchResult,
  type ShorShotResult,
} from './engine/shor';
import {
  analyzeLattice3D,
  norm3,
  runLatticeMonteCarlo,
  type LatticeGridRadius,
  type LatticeMonteCarloResult,
  type Vec3,
} from './engine/lattice';
import type { GraphicsQuality, InterferenceStage } from './components/Scene3D';
import { Schematic2D } from './components/Schematic2D';
import { QuantumArcade } from './components/QuantumArcade';
import { StationsDock, type AppMode, type SimEventEntry } from './components/StationsDock';
import { LabManualModal } from './components/LabManualModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  AutoTourBanner,
  ContextualChapterCard,
  TourSummaryDialog,
} from './components/AutoTourOverlay';
import { labAudio } from './utils/audio';
import { labNarration, type VoiceOption } from './utils/narration';

const LazyScene3D = React.lazy(() => import('./components/Scene3D'));

interface UserSnapshot {
  mode: AppMode;
  viewType: '3D' | '2D';
  selectedStation: StationId;
  cameraFocus: CameraFocus;
  shorN: number;
  shorBase: number;
  interferenceStage: InterferenceStage;
  skewness: number;
  noiseLevel: number;
  inspectMode: LatticeInspectMode;
}

export function App() {
  const [mode, setMode] = useState<AppMode>('BRIEFING');
  const [audience, setAudience] = useState<AudienceLevel>('BEGINNER');
  const [viewType, setViewType] = useState<'3D' | '2D'>('3D');
  const [selectedStation, setSelectedStation] = useState<StationId>('GPU-RIG');
  const [cameraFocus, setCameraFocus] = useState<CameraFocus>('OVERVIEW');
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [briefingStep, setBriefingStep] = useState(0);
  const [shorN, setShorN] = useState(21);
  const [shorBase, setShorBase] = useState(2);
  const [interferenceStage, setInterferenceStage] = useState<InterferenceStage>(3);
  const [isPlayingInterference, setIsPlayingInterference] = useState(false);
  const [lastShot, setLastShot] = useState<ShorShotResult | null>(null);
  const [batchResult, setBatchResult] = useState<ShorBatchResult | null>(null);

  const [skewness, setSkewness] = useState(100);
  const [noiseLevel, setNoiseLevel] = useState(0.72);
  const [noiseSeed, setNoiseSeed] = useState(0.72);
  const [gridRadius, setGridRadius] = useState<LatticeGridRadius>(2);
  const [monteCarloResult, setMonteCarloResult] = useState<LatticeMonteCarloResult | null>(null);
  const [customTargetOffset, setCustomTargetOffset] = useState<Vec3 | null>(null);
  const [showGoodBasis, setShowGoodBasis] = useState(true);
  const [showBadBasis, setShowBadBasis] = useState(true);

  const [inspectMode, setInspectMode] = useState<LatticeInspectMode>('NORMAL');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>('HIGH');
  const [manualOpen, setManualOpen] = useState(false);
  const [audioOn, setAudioOn] = useState(false);

  // Progress & Telemetry Log
  const [visitedLessons, setVisitedLessons] = useState<number[]>([0]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [eventLog, setEventLog] = useState<SimEventEntry[]>([
    { time: '00:00', message: 'Digital Twin initialized (Simulated mode)', tone: 'info' },
  ]);

  // Auto Demo 2.0 State Machine
  const [tourActive, setTourActive] = useState(false);
  const [tourPaused, setTourPaused] = useState(false);
  const [tourBeat, setTourBeat] = useState(0);
  const [chapterElapsed, setChapterElapsed] = useState(0);
  const [demoDurationMode, setDemoDurationMode] = useState<DemoDurationMode>('STANDARD');
  const [demoSpeed, setDemoSpeed] = useState(1);
  const [demoLoop, setDemoLoop] = useState(false);
  const [presentationFullscreen, setPresentationFullscreen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);

  // Voice & Music Controls
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceVolume, setVoiceVolume] = useState(0.9);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [musicVolume, setMusicVolume] = useState(0.35);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string | null>(null);

  const savedSnapshotRef = useRef<UserSnapshot | null>(null);

  const pushEvent = useCallback((message: string, tone: SimEventEntry['tone'] = 'info') => {
    const now = new Date();
    const hhmmss = now.toTimeString().slice(0, 8);
    setEventLog((prev) => [{ time: hhmmss, message, tone }, ...prev.slice(0, 19)]);
  }, []);

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const shorResult = useMemo(() => runShorSimulation(shorN, shorBase), [shorN, shorBase]);
  const lattice = useMemo(
    () =>
      analyzeLattice3D(
        skewness,
        noiseLevel,
        [1, 0, 1],
        noiseSeed,
        customTargetOffset,
        gridRadius
      ),
    [skewness, noiseLevel, noiseSeed, customTargetOffset, gridRadius]
  );

  // Discover Web Speech API voices
  useEffect(() => {
    const updateVoices = () => setVoices(labNarration.getVoices());
    updateVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', updateVoices);
      return () => window.speechSynthesis.removeEventListener?.('voiceschanged', updateVoices);
    }
  }, []);

  const demoChapters = useMemo(
    () => getDemoChaptersForDuration(demoDurationMode),
    [demoDurationMode]
  );

  const flyTo = useCallback((focus: CameraFocus) => {
    setCameraFocus(focus);
    setFocusTrigger((n) => n + 1);
  }, []);

  const handleSelectStation = useCallback(
    (id: StationId) => {
      setSelectedStation(id);
      const st = STATIONS.find((s) => s.id === id);
      if (st) flyTo(st.focus);
    },
    [flyTo]
  );

  const handleChangeBriefingStep = useCallback(
    (nextStep: number) => {
      const clamped = Math.max(0, Math.min(BRIEFING_CARDS.length - 1, nextStep));
      setIsPlayingInterference(false);
      setLastShot(null);
      if (clamped < 2) {
        setShorN(21);
        setShorBase(2);
        setInterferenceStage(clamped === 0 ? 3 : 1);
      } else {
        setCustomTargetOffset(null);
        setNoiseSeed(0.72);
        setSkewness(clamped === 2 ? 0 : 100);
        setNoiseLevel(clamped === 4 ? 0.3 : 0.2);
        setShowGoodBasis(true);
        setShowBadBasis(true);
      }
      setBriefingStep(clamped);
      setVisitedLessons((prev) => (prev.includes(clamped) ? prev : [...prev, clamped]));
      const card = BRIEFING_CARDS[clamped];
      setSelectedStation(card.station);
      flyTo(card.focus);
      labAudio.click();
    },
    [flyTo]
  );

  const getNarrationForChapter = useCallback(
    (ch: (typeof demoChapters)[number]) => {
      if (demoDurationMode === 'QUICK') return ch.narrationQuick;
      if (demoDurationMode === 'DETAILED') return ch.narrationDetailed;
      return ch.narrationStandard;
    },
    [demoDurationMode]
  );

  const applyTourBeat = useCallback(
    (beatIdx: number, chapters = demoChapters) => {
      const ch = chapters[beatIdx] ?? chapters[0];
      if (!ch) return;
      setTourBeat(beatIdx);
      setChapterElapsed(0);
      setIsPlayingInterference(false);

      const cfg = ch.simConfig;
      setShorN(cfg.shorN);
      setShorBase(cfg.shorBase);
      setInterferenceStage(cfg.interferenceStage);
      setCustomTargetOffset(null);
      setSkewness(cfg.skewness);
      setNoiseLevel(cfg.noiseLevel);
      setInspectMode(cfg.inspectMode);
      setShowGoodBasis(true);
      setShowBadBasis(true);

      if (cfg.sampleShot) {
        const sim = runShorSimulation(cfg.shorN, cfg.shorBase, 64);
        const peakCum = sim.qftSpectrum.slice(0, 11).reduce((s, p) => s + p.probability, 0);
        setLastShot(sampleQftShot(sim, peakCum + 0.01));
      } else {
        setLastShot(null);
      }

      setSelectedStation(ch.stationId);
      flyTo(ch.cameraFocus);
      labAudio.transitionWhoosh();
      pushEvent(`Demo: ${ch.chapterCode}`, ch.statusTone === 'red' ? 'warn' : 'info');

      if (voiceEnabled) {
        labNarration.enabled = true;
        labNarration.volume = voiceVolume;
        labNarration.rate = Math.min(1.4, Math.max(0.8, demoSpeed));
        labNarration.selectedVoiceURI = selectedVoiceURI;
        labNarration.speak(getNarrationForChapter(ch), {
          onStart: () => labAudio.setDucking(true),
          onEnd: () => labAudio.setDucking(false),
        });
      }
    },
    [
      demoChapters,
      demoSpeed,
      flyTo,
      getNarrationForChapter,
      pushEvent,
      selectedVoiceURI,
      voiceEnabled,
      voiceVolume,
    ]
  );

  const restoreUserSnapshot = useCallback(() => {
    const snap = savedSnapshotRef.current;
    if (!snap) return;
    setMode(snap.mode);
    setViewType(snap.viewType);
    setSelectedStation(snap.selectedStation);
    setShorN(snap.shorN);
    setShorBase(snap.shorBase);
    setInterferenceStage(snap.interferenceStage);
    setSkewness(snap.skewness);
    setNoiseLevel(snap.noiseLevel);
    setInspectMode(snap.inspectMode);
    flyTo(snap.cameraFocus);
    savedSnapshotRef.current = null;
  }, [flyTo]);

  const stopAutoTour = useCallback(
    (restore = true) => {
      setTourActive(false);
      setTourPaused(false);
      setPresentationFullscreen(false);
      labNarration.stop();
      labAudio.setDucking(false);
      labAudio.stopAmbientMusic();
      if (restore) restoreUserSnapshot();
    },
    [restoreUserSnapshot]
  );

  const startAutoTour = useCallback(
    (durationOverride?: DemoDurationMode) => {
      const targetDuration = durationOverride ?? demoDurationMode;
      const chapters = getDemoChaptersForDuration(targetDuration);

      if (!savedSnapshotRef.current) {
        savedSnapshotRef.current = {
          mode,
          viewType,
          selectedStation,
          cameraFocus,
          shorN,
          shorBase,
          interferenceStage,
          skewness,
          noiseLevel,
          inspectMode,
        };
      }

      setShowOnboarding(false);
      setSummaryOpen(false);
      setViewType('3D');
      setTourPaused(false);
      setTourActive(true);
      setChapterElapsed(0);

      labAudio.enabled = true;
      setAudioOn(true);
      labAudio.setMusicEnabled(musicEnabled);
      labAudio.setMusicVolume(musicVolume);
      if (musicEnabled) labAudio.startAmbientMusic();

      applyTourBeat(0, chapters);
    },
    [
      applyTourBeat,
      cameraFocus,
      demoDurationMode,
      inspectMode,
      interferenceStage,
      mode,
      musicEnabled,
      musicVolume,
      noiseLevel,
      selectedStation,
      shorBase,
      shorN,
      skewness,
      viewType,
    ]
  );

  // StrictMode-safe Demo 2.0 Timeline Tick (pure state increment + side-effect watcher)
  useEffect(() => {
    if (!tourActive || tourPaused || manualOpen) return;
    const interval = window.setInterval(() => {
      setChapterElapsed((prev) => prev + 0.5);
    }, 500);
    return () => window.clearInterval(interval);
  }, [tourActive, tourPaused, manualOpen]);

  useEffect(() => {
    if (!tourActive || tourPaused || manualOpen) return;
    const currentChapter = demoChapters[tourBeat];
    if (!currentChapter) return;
    const chapterDur = currentChapter.baseDurationSec[demoDurationMode] / demoSpeed;
    if (chapterElapsed < chapterDur) return;

    if (tourBeat >= demoChapters.length - 1) {
      if (demoLoop) {
        applyTourBeat(0, demoChapters);
      } else {
        setTourActive(false);
        setPresentationFullscreen(false);
        labNarration.stop();
        labAudio.setDucking(false);
        labAudio.stopAmbientMusic();
        setSummaryOpen(true);
        labAudio.pulseSuccess();
      }
    } else {
      applyTourBeat(tourBeat + 1, demoChapters);
    }
  }, [
    applyTourBeat,
    chapterElapsed,
    demoChapters,
    demoDurationMode,
    demoLoop,
    demoSpeed,
    manualOpen,
    tourActive,
    tourBeat,
    tourPaused,
  ]);

  // Auto-play 4-Stage QFT Interference inside Lab/Guide
  useEffect(() => {
    if (!isPlayingInterference || manualOpen || tourActive) return;
    const timer = window.setTimeout(() => {
      if (interferenceStage >= 3) {
        const shot = sampleQftShot(shorResult);
        setLastShot(shot);
        setInterferenceStage(4);
        setIsPlayingInterference(false);
        pushEvent(shot.explanation, shot.status === 'SUCCESS' ? 'ok' : 'warn');
      } else {
        setInterferenceStage((interferenceStage + 1) as InterferenceStage);
      }
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [isPlayingInterference, interferenceStage, shorResult, manualOpen, tourActive, pushEvent]);

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  // Enter fullscreen automatically on the user's very first click (browser-compliant; Esc still exits cleanly)
  useEffect(() => {
    const enterOnceOnFirstClick = () => {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => {
          // Ignore silently if blocked by embedded preview or browser policy
        });
      }
    };
    window.addEventListener('pointerdown', enterOnceOnFirstClick, { once: true });
    return () => window.removeEventListener('pointerdown', enterOnceOnFirstClick);
  }, []);

  function changeMode(next: AppMode) {
    if (tourActive) stopAutoTour(false);
    setIsPlayingInterference(false);
    setMode(next);
    setShowOnboarding(false);
    if (next === 'BRIEFING') handleChangeBriefingStep(briefingStep);
    if (next === 'LAB' && mode !== 'LAB') handleSelectStation('QFT-SPEC');
    requestAnimationFrame(() => document.getElementById('lesson')?.focus());
  }

  const handleSampleShot = useCallback(() => {
    setIsPlayingInterference(false);
    const shot = sampleQftShot(shorResult);
    setLastShot(shot);
    setInterferenceStage(4);
    pushEvent(shot.explanation, shot.status === 'SUCCESS' ? 'ok' : 'warn');
  }, [pushEvent, shorResult]);

  // Keyboard shortcuts for Briefing AND Auto Demo 2.0 Presentation Mode
  useEffect(() => {
    if (manualOpen || showOnboarding) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (tourActive) {
        if (e.code === 'Space') {
          e.preventDefault();
          setTourPaused((p) => {
            if (!p) labNarration.stop();
            return !p;
          });
        } else if (e.key === 'ArrowRight') {
          if (tourBeat < demoChapters.length - 1) applyTourBeat(tourBeat + 1);
        } else if (e.key === 'ArrowLeft') {
          if (tourBeat > 0) applyTourBeat(tourBeat - 1);
        } else if (e.key.toLowerCase() === 'm') {
          const next = !musicEnabled;
          setMusicEnabled(next);
          labAudio.setMusicEnabled(next);
          if (next) labAudio.startAmbientMusic();
        } else if (e.key.toLowerCase() === 'v') {
          const next = !voiceEnabled;
          setVoiceEnabled(next);
          labNarration.enabled = next;
          if (!next) labNarration.stop();
        } else if (e.key.toLowerCase() === 'f') {
          setPresentationFullscreen((p) => !p);
        } else if (e.key === 'Escape') {
          stopAutoTour(true);
        }
        return;
      }

      if (mode === 'BRIEFING') {
        if (e.key === 'ArrowRight') handleChangeBriefingStep(briefingStep + 1);
        if (e.key === 'ArrowLeft') handleChangeBriefingStep(briefingStep - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    applyTourBeat,
    briefingStep,
    demoChapters.length,
    handleChangeBriefingStep,
    manualOpen,
    mode,
    musicEnabled,
    showOnboarding,
    stopAutoTour,
    tourActive,
    tourBeat,
    voiceEnabled,
  ]);

  const handleApplyPreset = (presetId: string) => {
    const preset = LAB_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setIsPlayingInterference(false);
    setSelectedStation(preset.focus === 'SHOR_ZONE' ? 'QFT-SPEC' : 'LWE-ERR');
    setShorN(preset.shorN);
    setShorBase(preset.shorBase);
    setLastShot(null);
    setInterferenceStage(3);
    setCustomTargetOffset(null);
    setSkewness(preset.skewness);
    setNoiseLevel(preset.noiseLevel);
    flyTo(preset.focus);
    pushEvent(`Preset loaded: ${preset.label}`, 'info');
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  // Compute remaining seconds & progress for Auto Demo 2.0
  const totalDemoSec = demoChapters.reduce(
    (sum, c) => sum + c.baseDurationSec[demoDurationMode] / demoSpeed,
    0
  );
  const completedPreviousSec = demoChapters
    .slice(0, tourBeat)
    .reduce((sum, c) => sum + c.baseDurationSec[demoDurationMode] / demoSpeed, 0);
  const remainingDemoSec = Math.max(0, totalDemoSec - completedPreviousSec - chapterElapsed);
  const currentDemoChapter = demoChapters[tourBeat] ?? demoChapters[0];
  const liveTelemetryString =
    currentDemoChapter?.cameraFocus === 'SHOR_ZONE' || currentDemoChapter?.index === 0
      ? `N=${shorN} · Period r=${shorResult.truePeriod ?? '—'} · Factors=${
          shorResult.factors ? `${shorResult.factors[0]}×${shorResult.factors[1]}` : 'Pending'
        }`
      : `Skew=${skewness}% · Noise=${noiseLevel.toFixed(2)} · Public Err=${lattice.badRecoveryErrorDistance.toFixed(2)} u`;

  const schematicFallback = (
    <Schematic2D
      shorResult={shorResult}
      batchResult={batchResult}
      interferenceStage={interferenceStage}
      measuredK={lastShot?.measuredK ?? null}
      lattice={lattice}
      showGoodBasis={showGoodBasis}
      showBadBasis={showBadBasis}
      noiseLevel={customTargetOffset ? norm3(customTargetOffset) : noiseLevel}
      onDragTargetOffset={(offset) => {
        setCustomTargetOffset(offset);
        setNoiseLevel(Number(Math.min(1.1, norm3(offset)).toFixed(2)));
      }}
    />
  );

  return (
    <div className="lab-shell flex h-screen w-screen flex-col overflow-hidden bg-[#0E1116] text-slate-100 lg:flex-row">
      {/* Main Spatial Viewport */}
      <main
        data-mode={mode}
        aria-label="Simulation"
        className={`viewport relative shrink-0 overflow-hidden ${
          presentationFullscreen || mode === 'ARCADE' ? 'h-full w-full flex-1' : 'h-[46vh] lg:h-full lg:flex-1'
        }`}
      >
        {mode === 'ARCADE' ? (
          <QuantumArcade onJumpToLab={() => changeMode('LAB')} />
        ) : viewType === '3D' ? (
          <ErrorBoundary fallback={schematicFallback}>
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center bg-[#cfd5df] font-mono text-xs text-slate-700">
                  LOADING 3D OPTICAL FACILITY...
                </div>
              }
            >
              <LazyScene3D
                shorResult={shorResult}
                interferenceStage={interferenceStage}
                measuredK={lastShot?.measuredK ?? null}
                lattice={lattice}
                cameraFocus={cameraFocus}
                focusTrigger={focusTrigger}
                selectedStation={selectedStation}
                onSelectStation={handleSelectStation}
                showGoodBasis={showGoodBasis}
                showBadBasis={showBadBasis}
                noiseLevel={customTargetOffset ? norm3(customTargetOffset) : noiseLevel}
                hideHtmlOverlays={manualOpen || showOnboarding || summaryOpen}
                reducedMotion={reducedMotion}
                inspectMode={inspectMode}
                graphicsQuality={graphicsQuality}
                autoOrbitDemo={tourActive && !tourPaused}
                onDragTargetOffset={(offset) => {
                  setCustomTargetOffset(offset);
                  setNoiseLevel(Number(Math.min(1.1, norm3(offset)).toFixed(2)));
                }}
              />
            </Suspense>
          </ErrorBoundary>
        ) : (
          schematicFallback
        )}

        {/* CAD viewport corner alignment brackets */}
        <span aria-hidden="true" className="pointer-events-none absolute left-2 top-2 z-10 h-2.5 w-2.5 border-l border-t border-slate-500/40" />
        <span aria-hidden="true" className="pointer-events-none absolute right-2 top-2 z-10 h-2.5 w-2.5 border-r border-t border-slate-500/40" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-2 left-2 z-10 h-2.5 w-2.5 border-b border-l border-slate-500/40" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-2 right-2 z-10 h-2.5 w-2.5 border-b border-r border-slate-500/40" />

        {/* Intro Onboarding Dialog */}
        {showOnboarding && (
          <dialog
            ref={(node) => {
              if (node && !node.open) node.showModal();
            }}
            aria-labelledby="intro-title"
            onCancel={() => changeMode('BRIEFING')}
            className="intro rounded-lg border border-slate-600 bg-[#14171D] p-6 text-slate-100"
          >
            <p className="font-mono text-xs tracking-widest text-cyan-300">
              PQC SPATIAL LAB · TRACK 04 DIGITAL TWIN
            </p>
            <h1 id="intro-title" className="my-4 text-2xl font-semibold">
              How could a quantum computer find the factors of 21?
            </h1>
            <p className="leading-relaxed text-slate-300">
              Watch our intelligent Auto Demo with voice & ambient sound, follow five short lessons,
              or drag and test the 3D lattice yourself.
            </p>
            <p className="my-4 text-sm text-slate-300">
              Choose a guided demo length or jump straight into interactive exploration.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                className="flex items-center gap-1.5 rounded bg-cyan-300 px-4 py-3 font-semibold text-slate-950 hover:bg-cyan-200"
                onClick={() => startAutoTour('STANDARD')}
              >
                <Film className="h-4 w-4" /> Start Auto Demo
              </button>
              <button
                className="rounded border border-cyan-500/50 bg-cyan-500/15 px-4 py-3 font-medium text-cyan-200 hover:bg-cyan-500/25"
                onClick={() => changeMode('BRIEFING')}
              >
                Guided lessons
              </button>
              <button
                className="rounded border border-slate-500 px-4 py-3 hover:border-slate-300"
                onClick={() => changeMode('LAB')}
              >
                Explore the lab
              </button>
            </div>
          </dialog>
        )}

        {/* Top-Left & Top-Right Floating Status Bars */}
        <div className="toolbar pointer-events-none absolute left-3 right-3 top-3 z-20 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded border border-[#272C36] bg-[#14171D]/95 px-2.5 py-1.5 shadow-lg">
            <span className="mr-1 font-mono text-[11px] font-bold tracking-wider text-white">
              PQC LAB
            </span>
            <span className="h-3 w-[1px] bg-[#272C36]" />
            {(['BRIEFING', 'LAB', 'CHALLENGE', 'ARCADE'] as AppMode[]).map((m, idx) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  labAudio.click();
                  changeMode(m);
                }}
                aria-pressed={mode === m}
                className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide transition ${
                  mode === m && !tourActive
                    ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/50'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {['Guide', 'Lab', 'Challenge', 'Game'][idx]}
              </button>
            ))}
            <span className="h-3 w-[1px] bg-[#272C36]" />
            <button
              type="button"
              onClick={() => (tourActive ? stopAutoTour(true) : startAutoTour())}
              aria-pressed={tourActive}
              className={`flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide transition ${
                tourActive
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50'
                  : 'text-amber-300 hover:bg-amber-500/10'
              }`}
            >
              <Film className="h-3 w-3 shrink-0" /> {tourActive ? 'Exit Demo' : 'Auto Demo'}
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 rounded border border-[#272C36] bg-[#14171D]/95 px-2 py-1 shadow-lg">
            <button
              type="button"
              onClick={() => {
                labAudio.click();
                setViewType((v) => (v === '3D' ? '2D' : '3D'));
              }}
              className="flex items-center gap-1 rounded border border-[#272C36] bg-[#1A1E26] px-2 py-0.5 font-mono text-[10px] text-slate-200 hover:border-cyan-400/50"
            >
              {viewType === '3D' ? (
                <>
                  <Grid2X2 className="h-3 w-3 text-cyan-400" /> 2D CAD
                </>
              ) : (
                <>
                  <Box className="h-3 w-3 text-cyan-400" /> 3D TWIN
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="flex items-center gap-1 rounded border border-[#272C36] bg-[#1A1E26] px-2 py-0.5 font-mono text-[10px] text-slate-200 hover:border-slate-500"
            >
              <BookOpen className="h-3 w-3 text-amber-300" /> Glossary
            </button>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-pressed={isFullscreen}
              aria-label="Full screen"
              title="Fullscreen presentation mode"
              className="rounded border border-[#272C36] bg-[#1A1E26] p-1 text-slate-300 hover:border-slate-500"
            >
              {isFullscreen ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !audioOn;
                labAudio.enabled = next;
                setAudioOn(next);
                if (next) labAudio.click();
              }}
              aria-pressed={audioOn}
              aria-label="Lab sound"
              title="Toggle subtle lab audio"
              className="rounded border border-[#272C36] bg-[#1A1E26] p-1 text-slate-300 hover:border-slate-500"
            >
              {audioOn ? (
                <Volume2 className="h-3 w-3 text-cyan-400" />
              ) : (
                <VolumeX className="h-3 w-3" />
              )}
            </button>
          </div>
        </div>

        {/* Dynamic Contextual Chapter Card during Auto Demo 2.0 */}
        {tourActive && currentDemoChapter && (
          <ContextualChapterCard
            chapter={currentDemoChapter}
            totalChapters={demoChapters.length}
            progressPct={totalDemoSec > 0 ? ((totalDemoSec - remainingDemoSec) / totalDemoSec) * 100 : 0}
            liveTelemetry={liveTelemetryString}
          />
        )}

        {/* Cinematic Auto Demo 2.0 Bottom Controls & Subtitles */}
        {tourActive && currentDemoChapter && (
          <AutoTourBanner
            chapter={currentDemoChapter}
            chapters={demoChapters}
            paused={tourPaused}
            speed={demoSpeed}
            loop={demoLoop}
            durationMode={demoDurationMode}
            remainingSec={remainingDemoSec}
            totalSec={totalDemoSec}
            voiceEnabled={voiceEnabled}
            voiceVolume={voiceVolume}
            musicEnabled={musicEnabled}
            musicVolume={musicVolume}
            voices={voices}
            selectedVoiceURI={selectedVoiceURI}
            presentationFullscreen={presentationFullscreen}
            subtitlesText={getNarrationForChapter(currentDemoChapter)}
            onTogglePause={() =>
              setTourPaused((p) => {
                if (!p) {
                  labNarration.stop();
                  labAudio.setDucking(false);
                }
                return !p;
              })
            }
            onPrev={() => {
              if (tourBeat > 0) applyTourBeat(tourBeat - 1);
            }}
            onNext={() => {
              if (tourBeat >= demoChapters.length - 1) {
                if (demoLoop) applyTourBeat(0);
                else {
                  setTourActive(false);
                  setPresentationFullscreen(false);
                  labNarration.stop();
                  labAudio.stopAmbientMusic();
                  setSummaryOpen(true);
                }
              } else {
                applyTourBeat(tourBeat + 1);
              }
            }}
            onRestart={() => applyTourBeat(0)}
            onStop={() => stopAutoTour(true)}
            onChangeSpeed={(s) => {
              setDemoSpeed(s);
              labNarration.rate = Math.min(1.4, Math.max(0.8, s));
            }}
            onToggleLoop={() => setDemoLoop((l) => !l)}
            onChangeDurationMode={(d) => {
              setDemoDurationMode(d);
              const chs = getDemoChaptersForDuration(d);
              applyTourBeat(0, chs);
            }}
            onToggleVoice={() => {
              const next = !voiceEnabled;
              setVoiceEnabled(next);
              labNarration.enabled = next;
              if (!next) {
                labNarration.stop();
                labAudio.setDucking(false);
              } else if (currentDemoChapter) {
                labNarration.speak(getNarrationForChapter(currentDemoChapter), {
                  onStart: () => labAudio.setDucking(true),
                  onEnd: () => labAudio.setDucking(false),
                });
              }
            }}
            onChangeVoiceVolume={(v) => {
              setVoiceVolume(v);
              labNarration.volume = v;
            }}
            onSelectVoice={(uri) => {
              const val = uri || null;
              setSelectedVoiceURI(val);
              labNarration.selectedVoiceURI = val;
            }}
            onToggleMusic={() => {
              const next = !musicEnabled;
              setMusicEnabled(next);
              labAudio.setMusicEnabled(next);
              if (next) labAudio.startAmbientMusic();
            }}
            onChangeMusicVolume={(v) => {
              setMusicVolume(v);
              labAudio.setMusicVolume(v);
            }}
            onTogglePresentationFullscreen={() => setPresentationFullscreen((f) => !f)}
          />
        )}

        {/* Bottom-Left Camera Jump Bar + Reset Camera (3D Mode) */}
        {viewType === '3D' && mode !== 'ARCADE' && (
          <div className="camera-nav absolute bottom-3 left-3 z-20 flex items-center gap-1 rounded border border-[#272C36] bg-[#14171D]/90 p-1 shadow-lg">
            {(
              [
                ['OVERVIEW', 'Overview'],
                ['SHOR_ZONE', 'Shor'],
                ['LATTICE_ZONE', 'Lattice'],
                ['NOISE_CLOSEUP', 'Noise'],
              ] as Array<[CameraFocus, string]>
            ).map(([focus, label]) => (
              <button
                key={focus}
                aria-pressed={cameraFocus === focus}
                type="button"
                onClick={() => {
                  labAudio.click();
                  flyTo(focus);
                }}
                className={`rounded px-2 py-1 font-mono text-[10px] transition ${
                  cameraFocus === focus
                    ? 'bg-[#262C36] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                labAudio.click();
                setInspectMode('NORMAL');
                flyTo('OVERVIEW');
              }}
              title="Reset camera & view"
              className="ml-0.5 flex items-center gap-1 rounded border border-[#272C36] bg-[#1A1E26] px-2 py-1 font-mono text-[10px] text-slate-300 hover:border-cyan-400/50"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        )}
      </main>

      {/* Right Stations & Telemetry Dock (or Mobile Auto Demo Drawer on < 1024px) */}
      {tourActive && currentDemoChapter && !presentationFullscreen && (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto border-t border-[#272C36] bg-[#14171D] p-3 lg:hidden">
          <ContextualChapterCard
            inline
            chapter={currentDemoChapter}
            totalChapters={demoChapters.length}
            progressPct={totalDemoSec > 0 ? ((totalDemoSec - remainingDemoSec) / totalDemoSec) * 100 : 0}
            liveTelemetry={liveTelemetryString}
          />
          <AutoTourBanner
            inline
            chapter={currentDemoChapter}
            chapters={demoChapters}
            paused={tourPaused}
            speed={demoSpeed}
            loop={demoLoop}
            durationMode={demoDurationMode}
            remainingSec={remainingDemoSec}
            totalSec={totalDemoSec}
            voiceEnabled={voiceEnabled}
            voiceVolume={voiceVolume}
            musicEnabled={musicEnabled}
            musicVolume={musicVolume}
            voices={voices}
            selectedVoiceURI={selectedVoiceURI}
            presentationFullscreen={presentationFullscreen}
            subtitlesText={getNarrationForChapter(currentDemoChapter)}
            onTogglePause={() =>
              setTourPaused((p) => {
                if (!p) {
                  labNarration.stop();
                  labAudio.setDucking(false);
                }
                return !p;
              })
            }
            onPrev={() => {
              if (tourBeat > 0) applyTourBeat(tourBeat - 1);
            }}
            onNext={() => {
              if (tourBeat >= demoChapters.length - 1) {
                if (demoLoop) applyTourBeat(0);
                else {
                  setTourActive(false);
                  setPresentationFullscreen(false);
                  labNarration.stop();
                  labAudio.stopAmbientMusic();
                  setSummaryOpen(true);
                }
              } else {
                applyTourBeat(tourBeat + 1);
              }
            }}
            onRestart={() => applyTourBeat(0)}
            onStop={() => stopAutoTour(true)}
            onChangeSpeed={(s) => {
              setDemoSpeed(s);
              labNarration.rate = Math.min(1.4, Math.max(0.8, s));
            }}
            onToggleLoop={() => setDemoLoop((l) => !l)}
            onChangeDurationMode={(d) => {
              setDemoDurationMode(d);
              const chs = getDemoChaptersForDuration(d);
              applyTourBeat(0, chs);
            }}
            onToggleVoice={() => {
              const next = !voiceEnabled;
              setVoiceEnabled(next);
              labNarration.enabled = next;
              if (!next) {
                labNarration.stop();
                labAudio.setDucking(false);
              } else if (currentDemoChapter) {
                labNarration.speak(getNarrationForChapter(currentDemoChapter), {
                  onStart: () => labAudio.setDucking(true),
                  onEnd: () => labAudio.setDucking(false),
                });
              }
            }}
            onChangeVoiceVolume={(v) => {
              setVoiceVolume(v);
              labNarration.volume = v;
            }}
            onSelectVoice={(uri) => {
              const val = uri || null;
              setSelectedVoiceURI(val);
              labNarration.selectedVoiceURI = val;
            }}
            onToggleMusic={() => {
              const next = !musicEnabled;
              setMusicEnabled(next);
              labAudio.setMusicEnabled(next);
              if (next) labAudio.startAmbientMusic();
            }}
            onChangeMusicVolume={(v) => {
              setMusicVolume(v);
              labAudio.setMusicVolume(v);
            }}
            onTogglePresentationFullscreen={() => setPresentationFullscreen((f) => !f)}
          />
        </div>
      )}

      {!presentationFullscreen && mode !== 'ARCADE' && (
        <div className={tourActive ? 'hidden lg:flex lg:h-full' : 'flex min-h-0 flex-1 lg:h-full lg:flex-none'}>
        <StationsDock
          onModeChange={changeMode}
          mode={mode}
          audience={audience}
          onChangeAudience={setAudience}
          selectedStation={selectedStation}
          onSelectStation={handleSelectStation}
          briefingStep={briefingStep}
          onChangeBriefingStep={handleChangeBriefingStep}
          shorN={shorN}
          shorBase={shorBase}
          shorResult={shorResult}
          onChangeShor={(N, a, focus) => {
            setIsPlayingInterference(false);
            setInterferenceStage(3);
            setShorN(N);
            setShorBase(a);
            setLastShot(null);
            setBatchResult(null);
            if (focus) flyTo(focus);
            pushEvent(`Shor updated: N=${N}, base a=${a}`, 'info');
          }}
          interferenceStage={interferenceStage}
          onChangeInterferenceStage={(stage) => {
            setIsPlayingInterference(false);
            if (stage === 4) handleSampleShot();
            else {
              setLastShot(null);
              setInterferenceStage(stage);
            }
          }}
          isPlayingInterference={isPlayingInterference}
          onTogglePlayInterference={() => {
            if (!isPlayingInterference && interferenceStage >= 3) {
              setInterferenceStage(1);
              setLastShot(null);
            }
            setIsPlayingInterference(!isPlayingInterference);
          }}
          lastShot={lastShot}
          onSampleShot={handleSampleShot}
          batchResult={batchResult}
          onRunBatchShots={() => {
            const res = runShorShotBatch(shorResult, 1000);
            setBatchResult(res);
            setInterferenceStage(4);
            pushEvent(
              `1,000-shot QFT batch (${shorResult.Q} states): ${res.successCount}/1000 factored in ${res.durationMs.toFixed(1)} ms`,
              'ok'
            );
          }}
          skewness={skewness}
          noiseLevel={noiseLevel}
          noiseSeed={noiseSeed}
          gridRadius={gridRadius}
          onChangeGridRadius={(r) => {
            setGridRadius(r);
            const count = (2 * r + 1) ** 3;
            pushEvent(`3D Lattice scaled to ${count} nodes`, 'info');
          }}
          monteCarloResult={monteCarloResult}
          onRunMonteCarlo={() => {
            const mc = runLatticeMonteCarlo(skewness, noiseLevel, 500);
            setMonteCarloResult(mc);
            pushEvent(
              `500-trial LWE Monte Carlo: Private ${(mc.goodSuccessRate * 100).toFixed(0)}%, Public ${(mc.badSuccessRate * 100).toFixed(1)}% (${mc.durationMs.toFixed(1)} ms)`,
              mc.badSuccessRate < 0.4 ? 'ok' : 'warn'
            );
          }}
          hasCustomDrag={customTargetOffset !== null}
          lattice={lattice}
          onChangeLattice={(sk, nl, ns, focus) => {
            setCustomTargetOffset(null);
            setMonteCarloResult(null);
            setSkewness(sk);
            setNoiseLevel(nl);
            if (ns !== undefined) setNoiseSeed(ns);
            if (focus) flyTo(focus);
          }}
          onResetCustomDrag={() => setCustomTargetOffset(null)}
          showGoodBasis={showGoodBasis}
          showBadBasis={showBadBasis}
          onToggleGoodBasis={() => setShowGoodBasis((v) => !v)}
          onToggleBadBasis={() => setShowBadBasis((v) => !v)}
          onApplyPreset={handleApplyPreset}
          visitedLessons={visitedLessons}
          quizAnswers={quizAnswers}
          onSelectQuizAnswer={(step, optIdx) =>
            setQuizAnswers((prev) => ({ ...prev, [step]: optIdx }))
          }
          onOpenSummary={() => setSummaryOpen(true)}
          inspectMode={inspectMode}
          onChangeInspectMode={(m) => {
            setInspectMode(m);
            pushEvent(`3D inspection mode: ${m}`, 'info');
          }}
          graphicsQuality={graphicsQuality}
          onChangeGraphicsQuality={setGraphicsQuality}
          eventLog={eventLog}
        />
        </div>
      )}

      <LabManualModal open={manualOpen} onClose={() => setManualOpen(false)} />
      <TourSummaryDialog
        open={summaryOpen}
        visitedCount={visitedLessons.length}
        quizCorrectCount={BRIEFING_CARDS.reduce(
          (sum, c) => (quizAnswers[c.step] === c.correctIndex ? sum + 1 : sum),
          0
        )}
        latticeMissDistance={lattice.badRecoveryErrorDistance}
        onClose={() => {
          setSummaryOpen(false);
          restoreUserSnapshot();
        }}
        onGoToChallenge={() => {
          setSummaryOpen(false);
          savedSnapshotRef.current = null;
          changeMode('CHALLENGE');
        }}
        onGoToLab={() => {
          setSummaryOpen(false);
          savedSnapshotRef.current = null;
          changeMode('LAB');
        }}
      />
    </div>
  );
}

export default App;
