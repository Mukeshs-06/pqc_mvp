export type StationId =
  | 'RSA-MOD'
  | 'GPU-RIG'
  | 'QFT-SPEC'
  | 'PERIOD-R'
  | 'BASIS-G'
  | 'BASIS-B'
  | 'LWE-ERR'
  | 'KYBER-KEM';

export type CameraFocus = 'OVERVIEW' | 'SHOR_ZONE' | 'LATTICE_ZONE' | 'NOISE_CLOSEUP';
export type AudienceLevel = 'BEGINNER' | 'ENGINEER';

export interface StationMeta {
  id: StationId;
  shortLabel: string;
  name: string;
  group: 'CLASSICAL & SHOR QFT' | '3D SPATIAL LATTICE (PQC)';
  focus: CameraFocus;
  beginnerSummary: string;
  engineerSummary: string;
  formula?: string;
}

export interface BriefingCard {
  step: number;
  code: string;
  title: string;
  subtitle: string;
  focus: CameraFocus;
  station: StationId;
  beginnerText: string;
  engineerText: string;
  whyGpuFails: string;
  mathDetail: string;
  actionLabel: string;
  quizQuestion: string;
  quizOptions: string[];
  correctIndex: number;
  quizExplanation: string;
}

export interface GlossaryItem {
  term: string;
  tag: string;
  plain: string;
  technical: string;
}

export const STATIONS: StationMeta[] = [
  {
    id: 'RSA-MOD',
    shortLabel: 'RSA-N',
    name: 'RSA Modulus & Trapdoor',
    group: 'CLASSICAL & SHOR QFT',
    focus: 'SHOR_ZONE',
    beginnerSummary: 'A digital lock built by multiplying two secret prime numbers N = p × q.',
    engineerSummary: 'Semiprime modulus N = p·q whose multiplicative group order r reveals factors via GCD.',
    formula: 'N = p · q,  f(x) = a^x mod N',
  },
  {
    id: 'GPU-RIG',
    shortLabel: 'GPU-01',
    name: 'Cloud GPU Cluster',
    group: 'CLASSICAL & SHOR QFT',
    focus: 'SHOR_ZONE',
    beginnerSummary: 'Normal GPUs check possibilities step-by-step and stall completely on RSA-2048.',
    engineerSummary: 'Classical GNFS factoring scales sub-exponentially—infeasible for RSA-2048 even on GPU clusters.',
    formula: 'GNFS: exp(O(n^(1/3) (ln n)^(2/3)))',
  },
  {
    id: 'QFT-SPEC',
    shortLabel: 'QFT-64',
    name: 'Quantum Fourier Transform',
    group: 'CLASSICAL & SHOR QFT',
    focus: 'SHOR_ZONE',
    beginnerSummary: 'Amplifies the hidden repeating rhythm so the right answer pops out as tall cyan spikes.',
    engineerSummary: 'Discrete 64-state QFT creates constructive interference at multiples k ≈ s·(Q / r).',
    formula: '|x⟩ → (1/√Q) Σ exp(2πixk/Q)|k⟩',
  },
  {
    id: 'PERIOD-R',
    shortLabel: 'SHOR-R',
    name: 'Continued Fractions & Factors',
    group: 'CLASSICAL & SHOR QFT',
    focus: 'SHOR_ZONE',
    beginnerSummary: 'Measures one tall spike, extracts the hidden cycle r, and unlocks both secret primes.',
    engineerSummary: 'Samples k ~ P(k), runs continued fractions on k/Q for r, then computes gcd(a^(r/2) ± 1, N).',
    formula: 'k/Q ≈ s/r  ⇒  p, q = gcd(a^(r/2) ± 1, N)',
  },
  {
    id: 'BASIS-G',
    shortLabel: 'LAT-G',
    name: 'Private Good Basis',
    group: '3D SPATIAL LATTICE (PQC)',
    focus: 'LATTICE_ZONE',
    beginnerSummary: 'Short, perpendicular green arrows let Alice snap straight to the right 3D grid point.',
    engineerSummary: 'Orthogonal trapdoor basis (δ(B) = 1.0) enables exact Babai rounding inside noise radius.',
    formula: 'δ(B) = ||b₁||·||b₂||·||b₃|| / |det(B)| ≈ 1.0',
  },
  {
    id: 'BASIS-B',
    shortLabel: 'LAT-B',
    name: 'Public Skewed Basis',
    group: '3D SPATIAL LATTICE (PQC)',
    focus: 'LATTICE_ZONE',
    beginnerSummary: 'Long, slanted amber arrows describe the exact same dots—but cause attackers to overshoot.',
    engineerSummary: 'Unimodular transform B_pub = B_priv · U (det U = ±1) preserves lattice while exploding δ(B).',
    formula: 'B_pub = B_priv · U,  det(U) = ±1',
  },
  {
    id: 'LWE-ERR',
    shortLabel: 'LWE-E',
    name: 'LWE Error Noise Cloud',
    group: '3D SPATIAL LATTICE (PQC)',
    focus: 'NOISE_CLOSEUP',
    beginnerSummary: 'Adding controlled jitter shifts the point off the grid, confusing both GPUs and QFT.',
    engineerSummary: 'Controlled LWE perturbation t = v_secret + e breaks public Babai CVP recovery.',
    formula: 't = v_secret + e,  ||e|| < r_decode',
  },
  {
    id: 'KYBER-KEM',
    shortLabel: 'KYBER',
    name: 'ML-KEM / Kyber Key',
    group: '3D SPATIAL LATTICE (PQC)',
    focus: 'LATTICE_ZONE',
    beginnerSummary: 'NIST’s quantum-safe standard—like this 3D grid scaled up to 768+ dimensions.',
    engineerSummary: 'NIST FIPS 203 Module-LWE (ML-KEM-768) relies on high-dimensional lattice hardness.',
    formula: 'b = (A · s + e) mod q  (768-D in ML-KEM-768)',
  },
];

export const BRIEFING_CARDS: BriefingCard[] = [
  {
    step: 1,
    code: 'CARD 01 / 05',
    title: 'Why is factoring hard?',
    subtitle: 'Start with 21 = 3 x 7',
    focus: 'SHOR_ZONE',
    station: 'GPU-RIG',
    beginnerText:
      'RSA uses a number made by multiplying two primes. For 21, you can spot 3 and 7. For a much larger number, finding the primes is difficult. Shor uses a repeating pattern to help find them.',
    engineerText:
      'RSA factoring scales sub-exponentially via GNFS on classical GPUs. Shor’s algorithm reduces factoring to polynomial-time order-finding over f(x) = a^x mod N.',
    whyGpuFails:
      'GPUs can simulate this tiny example. Factoring a properly generated RSA-2048 modulus remains impractical with known classical methods.',
    mathDetail:
      'Classical GNFS: exp(O(n^(1/3)(ln n)^(2/3))). Quantum Shor: O((log N)^3) using QFT order finding.',
    actionLabel: 'Show the pattern for 21',
    quizQuestion: 'Why does a normal GPU struggle to break 2048-bit RSA?',
    quizOptions: [
      'GPUs cannot multiply large integers',
      'Classical factoring search scales far faster than adding more GPUs can overcome',
      'GPUs cannot run parallel threads',
    ],
    correctIndex: 1,
    quizExplanation:
      'Classical factoring grows sub-exponentially with key length, hitting a computational wall regardless of GPU parallelism.',
  },
  {
    step: 2,
    code: 'CARD 02 / 05',
    title: 'How do peaks reveal a pattern?',
    subtitle: 'Follow the four stages',
    focus: 'SHOR_ZONE',
    station: 'QFT-SPEC',
    beginnerText:
      'Multiply by 2 and keep the remainder after dividing by 21. The values 1, 2, 4, 8, 16, 11 repeat every six steps. The quantum Fourier transform (QFT) turns that rhythm into peaks. Taller bars mean more likely results.',
    engineerText:
      'All 64 computational basis states interfere via the Discrete QFT. Constructive peaks appear at k ≈ s·(Q / r); sampling k + continued fractions recovers period r.',
    whyGpuFails:
      'A measurement gives one bar. Its position can suggest a period, but some results require another try.',
    mathDetail:
      'QFT maps periodic states |x₀ + j·r⟩ to peaks at k ≈ s·(64 / r). Continued fractions on k/64 recover r.',
    actionLabel: 'Play and measure',
    quizQuestion: 'In the 64-bar 3D QFT spectrum, how does Shor’s actually extract the period r?',
    quizOptions: [
      'It reads all 64 amplitudes directly in hardware',
      'It samples one tall peak k and runs continued fractions on k / Q',
      'It averages all zero bars',
    ],
    correctIndex: 1,
    quizExplanation:
      'A quantum measurement yields a single index k near s·Q/r; continued fractions recovers the denominator r.',
  },
  {
    step: 3,
    code: 'CARD 03 / 05',
    title: 'What is a lattice?',
    subtitle: 'Look for evenly spaced points',
    focus: 'LATTICE_ZONE',
    station: 'BASIS-G',
    beginnerText:
      'A lattice is a grid of points. Start at one point and move a whole number of steps along the green arrows. These directions form a basis. Try recovering a nearby point by rounding each coordinate.',
    engineerText:
      'Lattices L(B) = B·ℤⁿ host the Shortest/Closest Vector Problems (SVP/CVP), which lack periodic structure for QFT speedup.',
    whyGpuFails:
      'A 3D grid lets us see rounding. Real cryptography works with many more coordinates.',
    mathDetail:
      'Note: 3D lattices are educational intuition only—real PQC security comes from 512–1024D module lattices.',
    actionLabel: 'Try straight directions',
    quizQuestion: 'What stays identical when we switch from the green Private Basis to the amber Public Basis?',
    quizOptions: [
      'The 3D lattice grid points remain in the exact same positions',
      'The noise sphere disappears',
      'Only half the points stay',
    ],
    correctIndex: 0,
    quizExplanation:
      'Because det(U) = ±1, both bases generate the exact same 3D point cloud—only the coordinate axes are skewed.',
  },
  {
    step: 4,
    code: 'CARD 04 / 05',
    title: 'Same grid, different directions',
    subtitle: 'Compare the green and amber arrows',
    focus: 'LATTICE_ZONE',
    station: 'BASIS-B',
    beginnerText:
      'The amber arrows give another set of directions for the same grid. When the directions slant, a small movement can change the rounded coordinates. Compare the two results below.',
    engineerText:
      'High orthogonality defect δ(B_pub) >> 1 causes Babai’s rounding algorithm to project points outside the true Voronoi cell.',
    whyGpuFails:
      'A miss shows a limitation of this rounding method. Other algorithms can find better directions.',
    mathDetail:
      'Orthogonality defect δ(B) = ||b₁||·||b₂||·||b₃|| / |det(B)| jumps from 1.0 to > 10× under unimodular skew.',
    actionLabel: 'Skew the arrows',
    quizQuestion: 'Why can Alice decode quickly while an attacker gets lost?',
    quizOptions: [
      'Alice uses a faster GPU',
      'Alice holds the orthogonal private basis; the attacker only sees the skewed public basis',
      'Alice deletes the lattice',
    ],
    correctIndex: 1,
    quizExplanation:
      'The orthogonal basis is the private trapdoor enabling clean rounding back to the lattice point.',
  },
  {
    step: 5,
    code: 'CARD 05 / 05',
    title: 'What changes when we add noise?',
    subtitle: 'Watch which point each method chooses',
    focus: 'NOISE_CLOSEUP',
    station: 'LWE-ERR',
    beginnerText:
      'Move the cyan target away from its original point. When the two methods disagree, look for the red line showing the miss. Try changing the noise in the lab next.',
    engineerText:
      'LWE (t = v_secret + e, or b = A·s + e mod q) forces attackers to solve noisy CVP—foundational to NIST FIPS 203 (ML-KEM / Kyber).',
    whyGpuFails:
      'Learning With Errors (LWE) hides a secret in noisy modular equations. ML-KEM uses a related problem called Module-LWE. This grid is an analogy.',
    mathDetail:
      'Disclaimer: 3D Babai failure illustrates intuition; ML-KEM security rests on Module-LWE hardness in high dimensions.',
    actionLabel: 'Add noise',
    quizQuestion: 'What happens if LWE noise is set to ZERO (e = 0)?',
    quizOptions: [
      'Security becomes infinitely stronger',
      'Anyone can solve A·s = b using plain linear algebra without needing a quantum computer',
      'Alice loses her key',
    ],
    correctIndex: 1,
    quizExplanation:
      'Zero noise turns LWE into basic linear equations solvable in milliseconds by Gaussian elimination.',
  },
];

export const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    term: 'Shor’s Algorithm',
    tag: 'QUANTUM THREAT',
    plain: 'A quantum recipe that cracks RSA by finding how often modular powers repeat.',
    technical: 'Reduces factoring N to order-finding in Z*_N via QFT + continued fractions in O((log N)^3).',
  },
  {
    term: 'Continued Fractions',
    tag: 'PERIOD RECOVERY',
    plain: 'Turns a measured QFT frequency fraction k/Q into the exact hidden period denominator r.',
    technical: 'Finds convergents s/r closest to measured k/Q with r < N, then verifies a^r ≡ 1 (mod N).',
  },
  {
    term: 'Quantum Fourier Transform (QFT)',
    tag: 'WAVE INTERFERENCE',
    plain: 'Quantum prism that cancels wrong states and boosts true periodic spikes.',
    technical: 'Unitary DFT over 2^m states producing interference peaks at multiples of Q/r.',
  },
  {
    term: 'Lattice & SVP / CVP',
    tag: 'SPATIAL GEOMETRY',
    plain: 'A repeating 3D (or N-D) grid of dots where finding the nearest/shortest vector gets hard.',
    technical: 'Discrete subgroup L(B) = B·ℤⁿ; high-D SVP/CVP lacks known polynomial quantum algorithms.',
  },
  {
    term: 'Good vs. Skewed Basis',
    tag: 'TRAPDOOR',
    plain: 'Square green steps (easy) vs. slanted amber steps (confusing) for the same grid.',
    technical: 'Related by unimodular U (det U = ±1); high orthogonality defect breaks Babai rounding.',
  },
  {
    term: 'Learning With Errors (LWE)',
    tag: 'NOISE SHIELD',
    plain: 'Hiding a secret grid point by nudging it slightly with controlled random noise.',
    technical: 'Recovering s from (A, A·s + e mod q) reduces from worst-case lattice problems.',
  },
  {
    term: 'ML-KEM / Kyber (FIPS 203)',
    tag: 'NIST STANDARD',
    plain: 'Official post-quantum standard replacing RSA key exchange using 768-D lattices.',
    technical: 'Module-LWE Key Encapsulation Mechanism (ML-KEM-768 targets NIST Category 3 quantum security).',
  },
  {
    term: '3D Model Disclaimer',
    tag: 'SCOPE NOTE',
    plain: 'Our 3D grid teaches geometric intuition—real ML-KEM uses hundreds of dimensions.',
    technical: 'Low-D lattices are solvable by LLL; real security requires n ≥ 512–1024 Module-LWE.',
  },
];

export interface LabPreset {
  id: string;
  label: string;
  description: string;
  shorN: number;
  shorBase: number;
  skewness: number;
  noiseLevel: number;
  focus: CameraFocus;
}

export const LAB_PRESETS: LabPreset[] = [
  {
    id: 'rsa-crack',
    label: '01 · RSA Cracked (QFT)',
    description: 'Shor QFT peaks at r = 6 for N = 21 across all 64 states.',
    shorN: 21,
    shorBase: 2,
    skewness: 30,
    noiseLevel: 0.3,
    focus: 'SHOR_ZONE',
  },
  {
    id: 'clean-lattice',
    label: '02 · Clean 3D Grid',
    description: 'Zero skew, low noise—nearest lattice point is easy to find.',
    shorN: 15,
    shorBase: 7,
    skewness: 0,
    noiseLevel: 0.2,
    focus: 'LATTICE_ZONE',
  },
  {
    id: 'lwe-trap',
    label: '03 · LWE Trap Active',
    description: 'Skewed public basis + LWE noise defeats public rounding.',
    shorN: 35,
    shorBase: 2,
    skewness: 100,
    noiseLevel: 0.72,
    focus: 'NOISE_CLOSEUP',
  },
  {
    id: 'zero-noise-fail',
    label: '04 · Zero-Noise Bug',
    description: 'Without LWE noise, even skewed lattices collapse to linear solving.',
    shorN: 15,
    shorBase: 7,
    skewness: 100,
    noiseLevel: 0.0,
    focus: 'NOISE_CLOSEUP',
  },
];
