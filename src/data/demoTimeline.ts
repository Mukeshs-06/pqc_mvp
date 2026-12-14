import type { CameraFocus, StationId } from './curriculum';
import type { InterferenceStage } from '../components/Scene3D';

export type DemoDurationMode = 'QUICK' | 'STANDARD' | 'DETAILED';
export type LatticeInspectMode = 'NORMAL' | 'EXPLODED' | 'CROSS_SECTION' | 'ISOLATED';

export interface DemoChapter {
  index: number;
  chapterCode: string;
  sectionTitle: string;
  componentName: string;
  stationId: StationId;
  cameraFocus: CameraFocus;
  statusLabel: string;
  statusTone: 'cyan' | 'amber' | 'red' | 'emerald';
  connectorSide: 'left' | 'right';
  shortExplanation: string;
  technicalNote: string;
  narrationQuick: string;
  narrationStandard: string;
  narrationDetailed: string;
  baseDurationSec: Record<DemoDurationMode, number>;
  simConfig: {
    shorN: number;
    shorBase: number;
    interferenceStage: InterferenceStage;
    sampleShot?: boolean;
    skewness: number;
    noiseLevel: number;
    inspectMode: LatticeInspectMode;
  };
}

export const DEMO_DURATION_LABELS: Record<DemoDurationMode, { label: string; approx: string }> = {
  QUICK: { label: 'Quick Demo', approx: '~60s' },
  STANDARD: { label: 'Standard Demo', approx: '~3m' },
  DETAILED: { label: 'Technical Demo', approx: '~5m' },
};

export const DEMO_CHAPTERS: DemoChapter[] = [
  {
    index: 0,
    chapterCode: 'CHAPTER 01 — DIGITAL TWIN OVERVIEW',
    sectionTitle: 'The Quantum Threat to Classical Security',
    componentName: 'Full Quantum & Lattice Facility',
    stationId: 'GPU-RIG',
    cameraFocus: 'OVERVIEW',
    statusLabel: 'System Ready · Simulated',
    statusTone: 'cyan',
    connectorSide: 'left',
    shortExplanation:
      'Welcome to PQC Spatial Lab. On the left, classical GPUs and Shor’s quantum algorithm battle RSA encryption. On the right, 3D lattice geometry builds quantum-resistant protection.',
    technicalNote: 'Track 04 · RSA Factoring vs. NIST ML-KEM-768 Spatial Analogy',
    narrationQuick:
      'Welcome to PQC Spatial Lab. On the left, Shor’s quantum algorithm threatens classical RSA encryption. On the right, three dimensional lattices protect future communications.',
    narrationStandard:
      'Welcome to PQC Spatial Lab, an interactive digital twin for Post-Quantum Cryptography. On the left bay, we compare classical cloud GPUs against Shor’s quantum algorithm. On the right bay, we explore why three dimensional lattice geometry and noise resist quantum attacks.',
    narrationDetailed:
      'Welcome to PQC Spatial Lab, a digital twin built for Track Four Post-Quantum Cryptography. Modern internet security relies on RSA integer factorization. While classical cloud GPUs stall on large keys, fault tolerant quantum computers are projected to break RSA using period finding. Our right bay visualizes how lattice cryptography replaces periodicity with geometric noise hardness.',
    baseDurationSec: { QUICK: 10, STANDARD: 24, DETAILED: 36 },
    simConfig: {
      shorN: 21,
      shorBase: 2,
      interferenceStage: 3,
      skewness: 100,
      noiseLevel: 0.72,
      inspectMode: 'NORMAL',
    },
  },
  {
    index: 1,
    chapterCode: 'CHAPTER 02 — CLASSICAL BOTTLENECK',
    sectionTitle: 'Why Cloud GPUs Fail at RSA Factoring',
    componentName: 'Cloud GPU Cluster & RSA Modulus Ring',
    stationId: 'GPU-RIG',
    cameraFocus: 'SHOR_ZONE',
    statusLabel: 'Fault · Exponential Wall',
    statusTone: 'amber',
    connectorSide: 'left',
    shortExplanation:
      'Even massive parallel GPU rigs must search sub-exponentially as key bits grow. For RSA-2048, classical factoring remains infeasible for decades on supercomputers.',
    technicalNote: 'GNFS complexity: exp(O(n^(1/3) (ln n)^(2/3)))',
    narrationQuick:
      'Normal GPUs test factors sequentially and hit an exponential wall as RSA key sizes grow to 2048 bits.',
    narrationStandard:
      'Look closely at Station Zero One. Classical GPUs excel at parallel arithmetic, yet finding the prime factors of a 2048 bit RSA modulus scales sub-exponentially. Simply adding more GPUs cannot overcome that mathematical bottleneck.',
    narrationDetailed:
      'Here at the Cloud GPU rig, normal processors attempt classical factorization via the General Number Field Sieve. As RSA scales to 2048 bits, classical complexity grows sub-exponentially, making brute force infeasible. Notice the thermal stall indicators on the rack representing that classical ceiling.',
    baseDurationSec: { QUICK: 9, STANDARD: 24, DETAILED: 38 },
    simConfig: {
      shorN: 21,
      shorBase: 2,
      interferenceStage: 1,
      skewness: 100,
      noiseLevel: 0.72,
      inspectMode: 'NORMAL',
    },
  },
  {
    index: 2,
    chapterCode: 'CHAPTER 03 — QUANTUM PERIODICITY',
    sectionTitle: 'Superposition & Modular Period Finding',
    componentName: 'Modular Arithmetic Ring (a^x mod N)',
    stationId: 'RSA-MOD',
    cameraFocus: 'SHOR_ZONE',
    statusLabel: 'Active · Superposition',
    statusTone: 'cyan',
    connectorSide: 'left',
    shortExplanation:
      'Shor’s algorithm puts 64 states into superposition and computes f(x) = 2^x mod 21, exposing a repeating modular cycle every r = 6 steps.',
    technicalNote: 'Sequence: 1, 2, 4, 8, 16, 11, 1... (Period r = 6)',
    narrationQuick:
      'Quantum superposition evaluates modular powers across 64 states at once, creating a repeating cycle every six steps.',
    narrationStandard:
      'Instead of guessing factors directly, Shor’s algorithm evaluates modular exponentiation in superposition. For N equals 21 and base 2, the outputs repeat every six steps. That hidden rhythm is all the quantum processor needs.',
    narrationDetailed:
      'Watch the modular ring feed values into the analyzer. When we evaluate two to the x modulo 21 across all 64 register states, collapsing the output register leaves a periodic comb spaced by r equals 6. Next, the Quantum Fourier Transform will turn that time period into measurable frequency spikes.',
    baseDurationSec: { QUICK: 10, STANDARD: 26, DETAILED: 38 },
    simConfig: {
      shorN: 21,
      shorBase: 2,
      interferenceStage: 2,
      skewness: 100,
      noiseLevel: 0.72,
      inspectMode: 'NORMAL',
    },
  },
  {
    index: 3,
    chapterCode: 'CHAPTER 04 — WAVE INTERFERENCE & SHOT',
    sectionTitle: 'QFT Interference & Continued Fractions',
    componentName: '64-State QFT Spectrum Analyzer',
    stationId: 'QFT-SPEC',
    cameraFocus: 'SHOR_ZONE',
    statusLabel: 'Breached · RSA Cracked (3 × 7)',
    statusTone: 'red',
    connectorSide: 'left',
    shortExplanation:
      'Wrong frequencies cancel destructively while harmonic peaks (11, 21, 32, 43, 53) shoot upward. Measuring one peak + continued fractions extracts r = 6 and cracks 21 = 3 × 7.',
    technicalNote: 'Sampled peak k → k/64 ≈ s/6 → gcd(2^3 ± 1, 21) = 3, 7',
    narrationQuick:
      'Wave interference cancels wrong answers and amplifies five sharp peaks. Sampling one peak and applying continued fractions factors 21 into 3 times 7.',
    narrationStandard:
      'Now watch all 64 bars interfere. Wrong guesses cancel to zero while five bright cyan harmonics amplify. Sampling one peak and running continued fractions recovers period six, cracking 21 into three times seven.',
    narrationDetailed:
      'In stage three and four, the Discrete Quantum Fourier Transform produces constructive interference at multiples of 64 divided by r. Our simulator samples an actual quantum measurement shot, applies continued fractions to recover candidate denominator r equals 6, and verifies factors 3 and 7 via greatest common divisor.',
    baseDurationSec: { QUICK: 11, STANDARD: 28, DETAILED: 42 },
    simConfig: {
      shorN: 21,
      shorBase: 2,
      interferenceStage: 4,
      sampleShot: true,
      skewness: 100,
      noiseLevel: 0.72,
      inspectMode: 'NORMAL',
    },
  },
  {
    index: 4,
    chapterCode: 'CHAPTER 05 — 3D SPATIAL LATTICES',
    sectionTitle: 'Switching to Geometry With No Period',
    componentName: '3D Lattice Point Cloud & Private Basis',
    stationId: 'BASIS-G',
    cameraFocus: 'LATTICE_ZONE',
    statusLabel: 'Active · Clean Grid (Exploded)',
    statusTone: 'emerald',
    connectorSide: 'right',
    shortExplanation:
      'To stop Shor’s algorithm, Post-Quantum Cryptography uses 3D grids of points called lattices. Notice in exploded inspection view how clean perpendicular green basis arrows navigate easily.',
    technicalNote: 'Unimodular basis equivalence: det(U) = ±1 preserves every lattice point',
    narrationQuick:
      'Moving to Bay Two: a 3D lattice grid has no repeating period for Shor’s algorithm. With perpendicular green arrows, navigation is simple.',
    narrationStandard:
      'Now we fly over to Station Zero Two, our 3D spatial lattice. Unlike RSA, lattices have no repeating period for QFT to amplify. With Alice’s short, perpendicular green basis arrows, snapping any noisy point back to the grid is effortless.',
    narrationDetailed:
      'Look at the exploded inspection view of our 125 point 3D lattice. Alice’s private key is an orthogonal green basis with an orthogonality defect of exactly one. Both classical and quantum algorithms struggle when we replace this clean basis with an equivalent skewed public basis.',
    baseDurationSec: { QUICK: 10, STANDARD: 26, DETAILED: 40 },
    simConfig: {
      shorN: 21,
      shorBase: 2,
      interferenceStage: 4,
      skewness: 0,
      noiseLevel: 0.25,
      inspectMode: 'EXPLODED',
    },
  },
  {
    index: 5,
    chapterCode: 'CHAPTER 06 — THE LWE NOISE TRAP',
    sectionTitle: 'Skewed Public Basis + Error Noise',
    componentName: 'LWE Noise Cloud & Public Rounding',
    stationId: 'LWE-ERR',
    cameraFocus: 'NOISE_CLOSEUP',
    statusLabel: 'Protected · Public Basis Misled',
    statusTone: 'emerald',
    connectorSide: 'right',
    shortExplanation:
      'We skew the public amber basis to 100% and inject LWE error noise (0.72). Alice’s private basis still decodes cleanly, while the red public-basis guess jumps 4.47 units to the wrong neighbor.',
    technicalNote: 'Educational 3D intuition; NIST ML-KEM-768 scales to 768 dimensions',
    narrationQuick:
      'Adding controlled LWE noise while skewing the public arrows causes attackers to miss by over four units, while Alice’s private basis recovers cleanly.',
    narrationStandard:
      'Watch what happens when we skew the public amber basis to 100 percent and add Learning With Errors noise. The red dashed line proves the public rounding attacker misses by over four units, while Alice’s private green basis decodes the secret cleanly.',
    narrationDetailed:
      'At close range around the cyan ciphertext point, controlled error perturbation pushes the vector outside the skewed public parallelepiped. Notice the red error jump of 4.47 units. While 3D grids teach geometric intuition, standardized NIST ML-KEM 768 expands this exact noise trap into 768 dimensions.',
    baseDurationSec: { QUICK: 10, STANDARD: 30, DETAILED: 46 },
    simConfig: {
      shorN: 21,
      shorBase: 2,
      interferenceStage: 4,
      skewness: 100,
      noiseLevel: 0.72,
      inspectMode: 'NORMAL',
    },
  },
  {
    index: 6,
    chapterCode: 'CHAPTER 07 — REAL-WORLD DEPLOYMENT',
    sectionTitle: 'NIST ML-KEM-768 & System Summary',
    componentName: 'Complete PQC Spatial Digital Twin',
    stationId: 'KYBER-KEM',
    cameraFocus: 'OVERVIEW',
    statusLabel: 'Quantum-Resistant Standard',
    statusTone: 'emerald',
    connectorSide: 'right',
    shortExplanation:
      'PQC Spatial Lab connects theory to practice: Shor’s QFT explains why RSA-2048 must be replaced, and high-dimensional LWE lattices secure next-generation encrypted communications.',
    technicalNote: 'NIST FIPS 203 (ML-KEM-768) · Ready for Interactive Exploration',
    narrationQuick:
      'This completes the tour. Try dragging the lattice target yourself or test your understanding in the two stage challenge.',
    narrationStandard:
      'Together, these two bays tell the complete story: why classical GPUs and Shor’s algorithm force a transition away from RSA, and how noisy lattices protect future networks under NIST ML-KEM. You can now explore the lab or attempt the two stage challenge.',
    narrationDetailed:
      'We return to the full facility overview. You have seen real modular order finding, 64 state QFT wave cancellation, continued fraction factor recovery, and the three dimensional LWE noise trap. Feel free to drag the lattice point yourself, inspect the 2D CAD view, or complete the verification challenge.',
    baseDurationSec: { QUICK: 10, STANDARD: 22, DETAILED: 36 },
    simConfig: {
      shorN: 21,
      shorBase: 2,
      interferenceStage: 4,
      skewness: 100,
      noiseLevel: 0.72,
      inspectMode: 'NORMAL',
    },
  },
];

export function getDemoChaptersForDuration(duration: DemoDurationMode): DemoChapter[] {
  if (duration === 'QUICK') {
    // 6 tight chapters totaling ~60s
    return DEMO_CHAPTERS.filter((c) => c.index !== 2).map((c, idx) => ({
      ...c,
      index: idx,
      chapterCode: `CHAPTER 0${idx + 1} — ${c.chapterCode.split('—')[1]?.trim() ?? ''}`,
    }));
  }
  return DEMO_CHAPTERS;
}
