import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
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
import { runShorSimulation, sampleQftShot, type ShorShotResult } from './engine/shor';
import { analyzeLattice3D, norm3, type Vec3 } from './engine/lattice';
import type { InterferenceStage } from './components/Scene3D';
import { Schematic2D } from './components/Schematic2D';
import { StationsDock, type AppMode } from './components/StationsDock';
import { LabManualModal } from './components/LabManualModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  AutoTourBanner,
  TOUR_BEATS,
  TourSummaryDialog,
} from './components/AutoTourOverlay';
import { labAudio } from './utils/audio';

const LazyScene3D = React.lazy(() => import('./components/Scene3D'));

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

  const [skewness, setSkewness] = useState(100);
  const [noiseLevel, setNoiseLevel] = useState(0.72);
  const [noiseSeed, setNoiseSeed] = useState(0.72);
  const [customTargetOffset, setCustomTargetOffset] = useState<Vec3 | null>(null);
  const [showGoodBasis, setShowGoodBasis] = useState(true);
  const [showBadBasis, setShowBadBasis] = useState(true);

  const [manualOpen, setManualOpen] = useState(false);
  const [audioOn, setAudioOn] = useState(false);

  // Interactive progress + 90-second Cinematic Auto-Tour state
  const [visitedLessons, setVisitedLessons] = useState<number[]>([0]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [tourActive, setTourActive] = useState(false);
  const [tourPaused, setTourPaused] = useState(false);
  const [tourBeat, setTourBeat] = useState(0);
  const [summaryOpen, setSummaryOpen] = useState(false);

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const shorResult = useMemo(() => runShorSimulation(shorN, shorBase, 64), [shorN, shorBase]);
  const lattice = useMemo(
    () => analyzeLattice3D(skewness, noiseLevel, [1, 0, 1], noiseSeed, customTargetOffset),
    [skewness, noiseLevel, noiseSeed, customTargetOffset]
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

  const applyTourBeat = useCallback(
    (beatIdx: number) => {
      setTourBeat(beatIdx);
      setIsPlayingInterference(false);
      switch (beatIdx) {
        case 0:
          setMode('BRIEFING');
          setBriefingStep(0);
          setSelectedStation('GPU-RIG');
          setShorN(21);
          setShorBase(2);
          setInterferenceStage(3);
          flyTo('OVERVIEW');
          break;
        case 1:
          setShorN(21);
          setShorBase(2);
          setSelectedStation('QFT-SPEC');
          setLastShot(null);
          setInterferenceStage(2);
          flyTo('SHOR_ZONE');
          break;
        case 2: {
          setSelectedStation('PERIOD-R');
          setInterferenceStage(3);
          const sim = runShorSimulation(21, 2, 64);
          const peakCum = sim.qftSpectrum.slice(0, 11).reduce((s, p) => s + p.probability, 0);
          setLastShot(sampleQftShot(sim, peakCum + 0.01));
          setInterferenceStage(4);
          flyTo('SHOR_ZONE');
          break;
        }
        case 3:
          setCustomTargetOffset(null);
          setSkewness(0);
          setNoiseLevel(0.25);
          setSelectedStation('BASIS-G');
          flyTo('LATTICE_ZONE');
          break;
        case 4:
          setCustomTargetOffset(null);
          setSkewness(100);
          setNoiseLevel(0.72);
          setSelectedStation('LWE-ERR');
          flyTo('NOISE_CLOSEUP');
          break;
        case 5:
          setSelectedStation('KYBER-KEM');
          flyTo('OVERVIEW');
          break;
      }
    },
    [flyTo]
  );

  const startAutoTour = useCallback(() => {
    setShowOnboarding(false);
    setSummaryOpen(false);
    setViewType('3D');
    setTourPaused(false);
    setTourActive(true);
    applyTourBeat(0);
    labAudio.pulseSuccess();
  }, [applyTourBeat]);

  useEffect(() => {
    if (!tourActive || tourPaused || manualOpen) return;
    const beat = TOUR_BEATS[tourBeat];
    const timer = window.setTimeout(() => {
      if (tourBeat >= TOUR_BEATS.length - 1) {
        setTourActive(false);
        setSummaryOpen(true);
        labAudio.pulseSuccess();
      } else {
        applyTourBeat(tourBeat + 1);
      }
    }, (beat?.durationSec ?? 12) * 1000);
    return () => window.clearTimeout(timer);
  }, [tourActive, tourPaused, tourBeat, manualOpen, applyTourBeat]);

  useEffect(() => {
    if (!isPlayingInterference || manualOpen) return;
    const timer = window.setTimeout(() => {
      if (interferenceStage >= 3) {
        setLastShot(sampleQftShot(shorResult));
        setInterferenceStage(4);
        setIsPlayingInterference(false);
      } else {
        setInterferenceStage((interferenceStage + 1) as InterferenceStage);
      }
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [isPlayingInterference, interferenceStage, shorResult, manualOpen]);

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  function changeMode(next: AppMode) {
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
  }, [shorResult]);

  useEffect(() => {
    if (manualOpen || showOnboarding || mode !== 'BRIEFING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowRight') handleChangeBriefingStep(briefingStep + 1);
      if (e.key === 'ArrowLeft') handleChangeBriefingStep(briefingStep - 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, manualOpen, showOnboarding, briefingStep, handleChangeBriefingStep]);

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
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();

    } else {
      void document.exitFullscreen?.();

    }
  };

  const schematicFallback = (
    <Schematic2D
      shorResult={shorResult}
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
      <main data-mode={mode} aria-label="Simulation" className="viewport relative h-[46vh] shrink-0 overflow-hidden lg:h-full lg:flex-1">
        {viewType === '3D' ? (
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

        {showOnboarding && (
          <dialog ref={node => { if (node && !node.open) node.showModal(); }}
            aria-labelledby="intro-title" onCancel={() => changeMode('BRIEFING')}
            className="intro rounded-lg border border-slate-600 bg-[#14171D] p-6 text-slate-100">
            <p className="font-mono text-xs tracking-widest text-cyan-300">PQC SPATIAL LAB · TRACK 04</p>
            <h1 id="intro-title" className="my-4 text-2xl font-semibold">How could a quantum computer find the factors of 21?</h1>
            <p className="leading-relaxed text-slate-300">Follow five short lessons. Find a repeating pattern, then see how a tiny shift on a grid can change the answer.</p>
            <p className="my-4 text-sm text-slate-300">Use Next or the arrow keys to move through the guide. Open the glossary anytime for unfamiliar terms.</p>
            <div className="flex flex-wrap gap-3">
              <button className="rounded bg-cyan-300 px-4 py-3 font-semibold text-slate-950" onClick={() => changeMode('BRIEFING')}>Start guided tour</button>
              <button className="flex items-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-500/15 px-4 py-3 text-cyan-200 hover:bg-cyan-500/25" onClick={startAutoTour}>
                <Film className="h-4 w-4" /> 90s Auto-Tour
              </button>
              <button className="rounded border border-slate-500 px-4 py-3" onClick={() => changeMode('LAB')}>Explore the lab</button>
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
            {(['BRIEFING', 'LAB', 'CHALLENGE'] as AppMode[]).map((m, idx) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  labAudio.click();
                  changeMode(m);
                }}
                aria-pressed={mode === m}
                className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide transition ${
                  mode === m
                    ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/50'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {['Guide', 'Lab', 'Challenge'][idx]}
              </button>
            ))}
            <span className="h-3 w-[1px] bg-[#272C36]" />
            <button
              type="button"
              onClick={() => (tourActive ? setTourActive(false) : startAutoTour())}
              aria-pressed={tourActive}
              className={`flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide transition ${
                tourActive
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50'
                  : 'text-amber-300 hover:bg-amber-500/10'
              }`}
            >
              <Film className="h-3 w-3" /> {tourActive ? 'Tour On' : 'Auto-Tour'}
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
              aria-pressed={isFullscreen} aria-label="Full screen" title="Fullscreen presentation mode"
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
              aria-pressed={audioOn} aria-label="Lab sound" title="Toggle subtle lab audio"
              className="rounded border border-[#272C36] bg-[#1A1E26] p-1 text-slate-300 hover:border-slate-500"
            >
              {audioOn ? <Volume2 className="h-3 w-3 text-cyan-400" /> : <VolumeX className="h-3 w-3" />}
            </button>
          </div>
        </div>

        {/* Cinematic Auto-Tour Subtitle & Progress Bar */}
        {tourActive && (
          <AutoTourBanner
            beatIndex={tourBeat}
            paused={tourPaused}
            onTogglePause={() => setTourPaused((p) => !p)}
            onNext={() => {
              if (tourBeat >= TOUR_BEATS.length - 1) {
                setTourActive(false);
                setSummaryOpen(true);
              } else {
                applyTourBeat(tourBeat + 1);
              }
            }}
            onStop={() => setTourActive(false)}
          />
        )}

        {/* Bottom-Left Camera Jump Bar + Reset Camera (3D Mode) */}
        {viewType === '3D' && (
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
                key={focus} aria-pressed={cameraFocus === focus}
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
                flyTo('OVERVIEW');
              }}
              title="Reset camera"
              className="ml-0.5 flex items-center gap-1 rounded border border-[#272C36] bg-[#1A1E26] px-2 py-1 font-mono text-[10px] text-slate-300 hover:border-cyan-400/50"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        )}
      </main>

      {/* Right Stations & Telemetry Dock */}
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
          if (focus) flyTo(focus);
        }}
        interferenceStage={interferenceStage}
        onChangeInterferenceStage={stage => {
          setIsPlayingInterference(false);
          if (stage === 4) handleSampleShot();
          else { setLastShot(null); setInterferenceStage(stage); }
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
        skewness={skewness}
        noiseLevel={noiseLevel}
        noiseSeed={noiseSeed}
        hasCustomDrag={customTargetOffset !== null}
        lattice={lattice}
        onChangeLattice={(sk, nl, ns, focus) => {
          setCustomTargetOffset(null);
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
      />

      <LabManualModal open={manualOpen} onClose={() => setManualOpen(false)} />
      <TourSummaryDialog
        open={summaryOpen}
        visitedCount={visitedLessons.length}
        quizCorrectCount={BRIEFING_CARDS.reduce(
          (sum, c) => (quizAnswers[c.step] === c.correctIndex ? sum + 1 : sum),
          0
        )}
        latticeMissDistance={lattice.badRecoveryErrorDistance}
        onClose={() => setSummaryOpen(false)}
        onGoToChallenge={() => {
          setSummaryOpen(false);
          changeMode('CHALLENGE');
        }}
        onGoToLab={() => {
          setSummaryOpen(false);
          changeMode('LAB');
        }}
      />
    </div>
  );
}

export default App;
