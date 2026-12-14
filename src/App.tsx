import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Box, Grid2X2, Volume2, VolumeX } from 'lucide-react';
import {
  BRIEFING_CARDS,
  LAB_PRESETS,
  STATIONS,
  type CameraFocus,
  type StationId,
} from './data/curriculum';
import { runShorSimulation } from './engine/shor';
import { analyzeLattice3D } from './engine/lattice';
import { Scene3D } from './components/Scene3D';
import { Schematic2D } from './components/Schematic2D';
import { StationsDock, type AppMode } from './components/StationsDock';
import { LabManualModal } from './components/LabManualModal';
import { labAudio } from './utils/audio';

export function App() {
  const [mode, setMode] = useState<AppMode>('BRIEFING');
  const [viewType, setViewType] = useState<'3D' | '2D'>('3D');
  const [selectedStation, setSelectedStation] = useState<StationId>('GPU-RIG');
  const [cameraFocus, setCameraFocus] = useState<CameraFocus>('OVERVIEW');
  const [focusTrigger, setFocusTrigger] = useState(0);

  const [briefingStep, setBriefingStep] = useState(0);
  const [shorN, setShorN] = useState(21);
  const [shorBase, setShorBase] = useState(2);

  const [skewness, setSkewness] = useState(100);
  const [noiseLevel, setNoiseLevel] = useState(0.72);
  const [noiseSeed, setNoiseSeed] = useState(0.72);
  const [showGoodBasis, setShowGoodBasis] = useState(true);
  const [showBadBasis, setShowBadBasis] = useState(true);

  const [manualOpen, setManualOpen] = useState(false);
  const [audioOn, setAudioOn] = useState(false);

  const shorResult = useMemo(() => runShorSimulation(shorN, shorBase, 64), [shorN, shorBase]);
  const lattice = useMemo(
    () => analyzeLattice3D(skewness, noiseLevel, [1, 0, 1], noiseSeed),
    [skewness, noiseLevel, noiseSeed]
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
      setBriefingStep(clamped);
      const card = BRIEFING_CARDS[clamped];
      setSelectedStation(card.station);
      flyTo(card.focus);
      labAudio.click();
    },
    [flyTo]
  );

  // Keyboard arrow navigation during live Briefing / Presentation
  useEffect(() => {
    if (mode !== 'BRIEFING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleChangeBriefingStep(briefingStep + 1);
      if (e.key === 'ArrowLeft') handleChangeBriefingStep(briefingStep - 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, briefingStep, handleChangeBriefingStep]);

  const handleApplyPreset = (presetId: string) => {
    const preset = LAB_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setShorN(preset.shorN);
    setShorBase(preset.shorBase);
    setSkewness(preset.skewness);
    setNoiseLevel(preset.noiseLevel);
    flyTo(preset.focus);
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0E1116] text-slate-100 lg:flex-row">
      {/* Main Spatial Viewport */}
      <main className="relative h-[46vh] min-h-[280px] shrink-0 overflow-hidden lg:h-full lg:flex-1">
        {viewType === '3D' ? (
          <Scene3D
            shorResult={shorResult}
            lattice={lattice}
            cameraFocus={cameraFocus}
            focusTrigger={focusTrigger}
            selectedStation={selectedStation}
            onSelectStation={handleSelectStation}
            showGoodBasis={showGoodBasis}
            showBadBasis={showBadBasis}
            noiseLevel={noiseLevel}
            hideHtmlOverlays={manualOpen}
          />
        ) : (
          <Schematic2D
            shorResult={shorResult}
            lattice={lattice}
            showGoodBasis={showGoodBasis}
            showBadBasis={showBadBasis}
            noiseLevel={noiseLevel}
          />
        )}

        {/* Top-Left Intrino-style Floating Status & Navigation Pill */}
        <div className="pointer-events-none absolute left-3 top-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded border border-[#272C36] bg-[#14171D]/95 px-2.5 py-1.5 shadow-lg">
            <span className="mr-1 font-mono text-[11px] font-bold tracking-wider text-white">
              PQC·TWIN
            </span>
            <span className="h-3 w-[1px] bg-[#272C36]" />
            {(['BRIEFING', 'LAB', 'CHALLENGE'] as AppMode[]).map((m, idx) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  labAudio.click();
                  setMode(m);
                  if (m === 'BRIEFING') {
                    const card = BRIEFING_CARDS[briefingStep];
                    setSelectedStation(card.station);
                    flyTo(card.focus);
                  }
                }}
                className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide transition ${
                  mode === m
                    ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/50'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                0{idx + 1} · {m}
              </button>
            ))}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 rounded border border-[#272C36] bg-[#14171D]/95 px-2 py-1 shadow-lg">
            <span className="hidden items-center gap-1.5 px-1.5 font-mono text-[10px] text-slate-300 sm:flex">
              <span className="h-2 w-2 rounded-full bg-red-500" /> RSA Broken
              <span className="ml-1 h-2 w-2 rounded-full bg-amber-400" /> GPU Stall
              <span
                className={`ml-1 h-2 w-2 rounded-full ${
                  lattice.badRecoverySucceeded ? 'bg-red-500' : 'bg-emerald-400'
                }`}
              />{' '}
              {lattice.badRecoverySucceeded ? 'Lattice Exposed' : 'PQC Safe'}
            </span>
            <span className="hidden h-3 w-[1px] bg-[#272C36] sm:block" />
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
              <BookOpen className="h-3 w-3 text-amber-300" /> MANUAL
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !audioOn;
                labAudio.enabled = next;
                setAudioOn(next);
                if (next) labAudio.click();
              }}
              title="Toggle subtle lab audio"
              className="rounded border border-[#272C36] bg-[#1A1E26] p-1 text-slate-300 hover:border-slate-500"
            >
              {audioOn ? <Volume2 className="h-3 w-3 text-cyan-400" /> : <VolumeX className="h-3 w-3" />}
            </button>
          </div>
        </div>

        {/* Bottom-Left Camera Jump Bar (3D Mode) */}
        {viewType === '3D' && (
          <div className="absolute bottom-3 left-3 z-20 flex items-center gap-1 rounded border border-[#272C36] bg-[#14171D]/90 p-1 shadow-lg">
            {(
              [
                ['OVERVIEW', 'FULL BENCH'],
                ['SHOR_ZONE', 'ZONE A · SHOR QFT'],
                ['LATTICE_ZONE', 'ZONE B · 3D LATTICE'],
                ['NOISE_CLOSEUP', 'LWE NOISE'],
              ] as Array<[CameraFocus, string]>
            ).map(([focus, label]) => (
              <button
                key={focus}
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
          </div>
        )}
      </main>

      {/* Right Stations & Telemetry Dock */}
      <StationsDock
        mode={mode}
        selectedStation={selectedStation}
        onSelectStation={handleSelectStation}
        briefingStep={briefingStep}
        onChangeBriefingStep={handleChangeBriefingStep}
        shorN={shorN}
        shorBase={shorBase}
        shorResult={shorResult}
        onChangeShor={(N, a, focus) => {
          setShorN(N);
          setShorBase(a);
          if (focus) flyTo(focus);
        }}
        skewness={skewness}
        noiseLevel={noiseLevel}
        noiseSeed={noiseSeed}
        lattice={lattice}
        onChangeLattice={(sk, nl, ns, focus) => {
          setSkewness(sk);
          setNoiseLevel(nl);
          if (ns !== undefined) setNoiseSeed(ns);
          if (focus) flyTo(focus);
        }}
        showGoodBasis={showGoodBasis}
        showBadBasis={showBadBasis}
        onToggleGoodBasis={() => setShowGoodBasis((v) => !v)}
        onToggleBadBasis={() => setShowBadBasis((v) => !v)}
        onApplyPreset={handleApplyPreset}
      />

      <LabManualModal open={manualOpen} onClose={() => setManualOpen(false)} />
    </div>
  );
}

export default App;
