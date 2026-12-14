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

export interface StationMeta {
  id: StationId;
  shortLabel: string;
  name: string;
  group: 'CLASSICAL & SHOR QFT' | '3D SPATIAL LATTICE (PQC)';
  focus: CameraFocus;
  plainSummary: string;
  formula?: string;
}

export interface BriefingCard {
  step: number;
  code: string;
  title: string;
  subtitle: string;
  focus: CameraFocus;
  station: StationId;
  plainText: string;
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
    plainSummary: 'Classical security locks data behind multiplying two primes N = p × q.',
    formula: 'N = p · q,  f(x) = a^x mod N',
  },
  {
    id: 'GPU-RIG',
    shortLabel: 'GPU-01',
    name: 'Cloud GPU Cluster',
    group: 'CLASSICAL & SHOR QFT',
    focus: 'SHOR_ZONE',
    plainSummary: 'Normal GPUs test candidates sequentially—stalling at trillions of years for RSA-2048.',
    formula: 'O(exp(1.9 · (ln N)^(1/3) · (ln ln N)^(2/3)))',
  },
  {
    id: 'QFT-SPEC',
    shortLabel: 'QFT-64',
    name: 'Quantum Fourier Transform',
    group: 'CLASSICAL & SHOR QFT',
    focus: 'SHOR_ZONE',
    plainSummary: 'Quantum wave interference cancels wrong guesses and amplifies the hidden period r.',
    formula: '|x⟩ → (1/√Q) Σ exp(2πixk/Q)|k⟩',
  },
  {
    id: 'PERIOD-R',
    shortLabel: 'SHOR-R',
    name: 'Factor Extraction',
    group: 'CLASSICAL & SHOR QFT',
    focus: 'SHOR_ZONE',
    plainSummary: 'Once QFT reveals period r, gcd(a^(r/2) ± 1, N) cracks RSA immediately.',
    formula: 'p, q = gcd(a^(r/2) ± 1, N)',
  },
  {
    id: 'BASIS-G',
    shortLabel: 'LAT-G',
    name: 'Private Good Basis',
    group: '3D SPATIAL LATTICE (PQC)',
    focus: 'LATTICE_ZONE',
    plainSummary: 'Short, nearly perpendicular 3D arrows let the secret holder snap to exact lattice points.',
    formula: 'δ(B) = ||b₁||·||b₂||·||b₃|| / |det(B)| ≈ 1.0',
  },
  {
    id: 'BASIS-B',
    shortLabel: 'LAT-B',
    name: 'Public Skewed Basis',
    group: '3D SPATIAL LATTICE (PQC)',
    focus: 'LATTICE_ZONE',
    plainSummary: 'Generates the exact same 3D grid using long, slanted arrows that confuse attackers.',
    formula: 'B_pub = B_priv · U,  det(U) = ±1',
  },
  {
    id: 'LWE-ERR',
    shortLabel: 'LWE-E',
    name: 'LWE Error Noise Cloud',
    group: '3D SPATIAL LATTICE (PQC)',
    focus: 'NOISE_CLOSEUP',
    plainSummary: 'Adding small random noise shifts the point off the grid—stopping both GPUs and QFT.',
    formula: 't = v_secret + e,  ||e|| < r_decode',
  },
  {
    id: 'KYBER-KEM',
    shortLabel: 'KYBER',
    name: 'ML-KEM / Kyber Key',
    group: '3D SPATIAL LATTICE (PQC)',
    focus: 'LATTICE_ZONE',
    plainSummary: 'NIST post-quantum standard scaling 3D lattice hardness up to 512–1024 dimensions.',
    formula: 'b = (A · s + e) mod q',
  },
];

export const BRIEFING_CARDS: BriefingCard[] = [
  {
    step: 1,
    code: 'CARD 01 / 05',
    title: 'Why Cloud GPUs Fail — And Why Quantum Breaks RSA',
    subtitle: 'The Problem Quantum Solves That Normal GPUs Cannot',
    focus: 'SHOR_ZONE',
    station: 'GPU-RIG',
    plainText:
      'Today’s banking and HTTPS locks rely on RSA: multiplying two giant prime numbers is easy, but finding those primes back from N is painfully slow. Even massive cloud GPU clusters have to search exponentially.',
    whyGpuFails:
      'For RSA-2048, a cloud GPU supercomputer needs ~300 trillion years. A fault-tolerant quantum computer solves the hidden period in hours using wave interference.',
    mathDetail:
      'Classical GNFS scales sub-exponentially O(exp(c·n^(1/3))). Shor’s quantum algorithm turns factoring into period-finding for f(x) = a^x mod N in polynomial time O((log N)^3).',
    actionLabel: 'Run Shor QFT Pulse (N = 21)',
    quizQuestion: 'Why does a normal GPU struggle to break 2048-bit RSA?',
    quizOptions: [
      'GPUs cannot do modular multiplication',
      'Classical factoring search grows exponentially with key bits',
      'GPUs have no floating-point memory',
    ],
    correctIndex: 1,
    quizExplanation:
      'GPUs multiply fast, but finding prime factors classically scales exponentially—so adding more GPUs still hits a wall at 2048 bits.',
  },
  {
    step: 2,
    code: 'CARD 02 / 05',
    title: 'Quantum Fourier Transform (QFT): Finding the Rhythm',
    subtitle: 'Turning Hard Division Into Wave Interference',
    focus: 'SHOR_ZONE',
    station: 'QFT-SPEC',
    plainText:
      'Instead of testing factors one by one like a GPU, Shor’s puts every input x into superposition at once. Because f(x) = a^x mod N repeats every r steps, QFT acts like a prism—making wrong frequencies cancel out and true period peaks shoot up.',
    whyGpuFails:
      'Normal GPUs cannot interfere probability amplitudes across 2^n superposed states simultaneously.',
    mathDetail:
      'QFT maps periodic states |x₀ + j·r⟩ into sharp interference peaks at k ≈ s·(Q / r), letting us read r directly and compute factors via gcd(a^(r/2) ± 1, N).',
    actionLabel: 'Inspect QFT Interference Peaks',
    quizQuestion: 'Look at the 3D QFT Spectrum bars. What do the tall cyan spikes tell Shor’s algorithm?',
    quizOptions: [
      'They directly spell out the private password',
      'They reveal the repeating period r of a^x mod N',
      'They measure GPU temperature',
    ],
    correctIndex: 1,
    quizExplanation:
      'Peak spacing Q / r gives the hidden period r, which cracks N = p × q via two fast GCD steps.',
  },
  {
    step: 3,
    code: 'CARD 03 / 05',
    title: 'Enter Spatial Tech: 3D Lattice Geometry',
    subtitle: 'The New Quantum-Resistant Lock',
    focus: 'LATTICE_ZONE',
    station: 'BASIS-G',
    plainText:
      'If quantum computers break RSA, we need a math problem that has NO neat repeating period for QFT to exploit. Welcome to Lattices: infinite 3D grids of points built by adding arrow steps (basis vectors).',
    whyGpuFails:
      'In 3D it looks visual; in NIST ML-KEM (Kyber), this same grid lives in 512 to 1024 dimensions—where even quantum computers have no shortcut.',
    mathDetail:
      'A lattice L(B) = { Σ c_i b_i | c_i ∈ ℤ }. Finding the Shortest Vector Problem (SVP) or Closest Vector Problem (CVP) has no known efficient quantum algorithm.',
    actionLabel: 'Switch to 3D Lattice View',
    quizQuestion: 'What happens to the 3D lattice dots when we switch from the Good Basis to the Skewed Public Basis?',
    quizOptions: [
      'The lattice dots move to completely different locations',
      'The exact same 3D dots stay in place, only the measuring arrows get slanted',
      'Half of the dots disappear',
    ],
    correctIndex: 1,
    quizExplanation:
      'Because det(U) = ±1, both bases generate the exact same 3D point grid—yet the slanted public arrows make navigation dramatically harder!',
  },
  {
    step: 4,
    code: 'CARD 04 / 05',
    title: 'Good Basis vs. Skewed Basis (The Trapdoor)',
    subtitle: 'Why Alice Decodes Easily While Attackers Get Lost',
    focus: 'LATTICE_ZONE',
    station: 'BASIS-B',
    plainText:
      'Alice keeps short, perpendicular green arrows as her private key. She publishes long, slanted amber arrows as her public key. Both describe the exact same 3D grid, but navigating with slanted arrows magnifies every tiny error.',
    whyGpuFails:
      'Orthogonality defect explodes with skewness and dimension, causing naive rounding on GPUs or quantum computers to land far away from the secret.',
    mathDetail:
      'Babai’s Nearest-Plane rounding succeeds cleanly when orthogonality defect δ(B) ≈ 1, but fails when δ(B_pub) >> 1.',
    actionLabel: 'Max Out Basis Skewness (100%)',
    quizQuestion: 'Why can Alice solve the lattice puzzle quickly while an attacker cannot?',
    quizOptions: [
      'Alice owns a faster cloud GPU',
      'Alice holds the short orthogonal private basis; attackers only see the slanted public basis',
      'Alice deletes the lattice after sending',
    ],
    correctIndex: 1,
    quizExplanation:
      'The short orthogonal basis is the secret trapdoor that lets Alice round cleanly back to the exact grid point.',
  },
  {
    step: 5,
    code: 'CARD 05 / 05',
    title: 'LWE Noise & Kyber: Stopping Quantum Computers Cold',
    subtitle: 'How Tiny Random Noise Protects the Internet',
    focus: 'NOISE_CLOSEUP',
    station: 'LWE-ERR',
    plainText:
      'To lock a message, we pick a secret lattice point and nudge it slightly off the grid with tiny random error noise (Learning With Errors, LWE). Alice’s short arrows easily snap back; attackers in skewed space get thrown to the wrong neighbor.',
    whyGpuFails:
      'Without the good basis, separating signal from LWE noise in high dimensions defeats both classical GPUs and Shor’s quantum algorithm.',
    mathDetail:
      'ML-KEM (Kyber) computes b = (A·s + e) mod q. This algebraic noise cloud corresponds directly to the target offset t = v_secret + e in 3D space.',
    actionLabel: 'Inject LWE Noise (0.70)',
    quizQuestion: 'What happens if you add ZERO LWE noise (e = 0) to the secret point?',
    quizOptions: [
      'The system becomes completely unbreakable',
      'Anyone can solve exact linear equations A·s = b using basic algebra—even without a quantum computer!',
      'Alice cannot decode her own message',
    ],
    correctIndex: 1,
    quizExplanation:
      'Without noise, LWE collapses into simple linear algebra (Gaussian elimination), which a laptop breaks in microseconds! Noise is essential.',
  },
];

export const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    term: 'Shor’s Algorithm',
    tag: 'QUANTUM THREAT',
    plain: 'A quantum recipe that cracks RSA encryption by finding how often modular powers repeat.',
    technical: 'Reduces integer factorization of N to order-finding in Z*_N via QFT in O((log N)^3) gates.',
  },
  {
    term: 'Quantum Fourier Transform (QFT)',
    tag: 'WAVE INTERFERENCE',
    plain: 'Quantum prism that turns repeating patterns into tall probability spikes you can measure.',
    technical: 'Unitary DFT over 2^m basis states creating constructive interference at multiples of Q/r.',
  },
  {
    term: 'Lattice',
    tag: 'SPATIAL GEOMETRY',
    plain: 'A repeating 3D (or N-D) grid of points formed by integer steps along basis arrows.',
    technical: 'Discrete subgroup L(B) = B·Z^n generated by linearly independent basis columns.',
  },
  {
    term: 'Shortest Vector Problem (SVP)',
    tag: 'HARD PROBLEM',
    plain: 'Finding the shortest non-zero arrow from the origin to any point on a messy high-D lattice.',
    technical: 'NP-hard under randomized reductions (Ajtai); conjectured hard even for quantum computers.',
  },
  {
    term: 'Good vs. Bad Basis',
    tag: 'TRAPDOOR',
    plain: 'Perpendicular short arrows (easy to navigate) vs. long slanted arrows (easy to get lost).',
    technical: 'Related by a unimodular matrix U (det U = ±1); high orthogonality defect breaks Babai rounding.',
  },
  {
    term: 'Learning With Errors (LWE)',
    tag: 'NOISE SHIELD',
    plain: 'Hiding a secret grid point by nudging it slightly with random noise.',
    technical: 'Given (A, A·s + e mod q), recovering s is as hard as worst-case lattice problems.',
  },
  {
    term: 'ML-KEM / Kyber',
    tag: 'NIST STANDARD',
    plain: 'The official post-quantum encryption standard replacing RSA key exchange worldwide.',
    technical: 'Module-LWE Key Encapsulation Mechanism standardized as NIST FIPS 203.',
  },
  {
    term: 'Why GPUs Fail Here',
    tag: 'COMPUTE BOUND',
    plain: 'GPUs win at parallel brute force, not exponential RSA factoring or 1024-D noisy lattice search.',
    technical: 'Classical parallel throughput cannot overcome super-polynomial or exponential asymptotic bounds.',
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
    description: 'Watch Shor’s QFT spike at period r = 6 for N = 21 while GPU stalls on scaling.',
    shorN: 21,
    shorBase: 2,
    skewness: 30,
    noiseLevel: 0.3,
    focus: 'SHOR_ZONE',
  },
  {
    id: 'clean-lattice',
    label: '02 · Clean 3D Grid',
    description: 'Zero skewness, low noise—attacker easily finds the nearest lattice point.',
    shorN: 15,
    shorBase: 7,
    skewness: 0,
    noiseLevel: 0.2,
    focus: 'LATTICE_ZONE',
  },
  {
    id: 'lwe-trap',
    label: '03 · LWE Trap Active',
    description: 'High basis skew + LWE noise: Alice recovers secret, attacker misses completely.',
    shorN: 35,
    shorBase: 2,
    skewness: 100,
    noiseLevel: 0.72,
    focus: 'NOISE_CLOSEUP',
  },
  {
    id: 'zero-noise-fail',
    label: '04 · Zero-Noise Bug',
    description: 'See what happens without noise: even skewed bases collapse to exact linear solving.',
    shorN: 15,
    shorBase: 7,
    skewness: 100,
    noiseLevel: 0.0,
    focus: 'NOISE_CLOSEUP',
  },
];
