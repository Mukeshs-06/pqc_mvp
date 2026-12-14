export interface ShorPreset {
  N: number;
  label: string;
  validBases: number[];
  defaultBase: number;
  bitsLabel: string;
}

export interface QftPoint {
  k: number;
  probability: number;
  isPeak: boolean;
}

export interface ModularPoint {
  x: number;
  value: number;
  matchesTarget: boolean;
}

export interface ContinuedFractionCandidate {
  k: number;
  convergentDenom: number;
  verifiedPeriod: number | null;
}

export interface ShorShotResult {
  measuredK: number;
  candidatePeriods: number[];
  recoveredPeriod: number | null;
  factors: [number, number] | null;
  status: 'SUCCESS' | 'RETRY_ZERO' | 'RETRY_PERIOD' | 'TRIVIAL_FACTOR';
  explanation: string;
}

export interface ShorSimulationResult {
  N: number;
  a: number;
  Q: number;
  truePeriod: number | null;
  classicalShortcutFactors: [number, number] | null;
  modularSequence: ModularPoint[];
  qftSpectrum: QftPoint[];
  peakIndices: number[];
  factors: [number, number] | null;
  failureReason: string | null;
  classicalOperationsEstimate: number;
  quantumOperationsEstimate: number;
}

export interface ScalingBenchmarkRow {
  scheme: string;
  parameterNote: string;
  classicalComplexity: string;
  quantumComplexity: string;
  publishedProjection: string;
  sourceNote: string;
  status: 'Broken (Toy/Weak)' | 'Quantum Vulnerable (Projected)' | 'Quantum Resistant (NIST PQC)';
}

export const SHOR_PRESETS: ShorPreset[] = [
  { N: 15, label: 'N = 15 (3 × 5)', validBases: [2, 4, 7, 8, 11, 13, 14], defaultBase: 7, bitsLabel: '4-bit toy RSA' },
  { N: 21, label: 'N = 21 (3 × 7)', validBases: [2, 4, 5, 8, 10, 11, 13], defaultBase: 2, bitsLabel: '5-bit toy RSA' },
  { N: 33, label: 'N = 33 (3 × 11)', validBases: [2, 5, 7, 10, 13, 14], defaultBase: 5, bitsLabel: '6-bit toy RSA' },
  { N: 35, label: 'N = 35 (5 × 7)', validBases: [2, 3, 4, 6, 8, 9, 11], defaultBase: 2, bitsLabel: '6-bit toy RSA' },
  { N: 55, label: 'N = 55 (5 × 11)', validBases: [2, 3, 4, 6, 7, 9, 13], defaultBase: 2, bitsLabel: '6-bit toy RSA' },
];

export const SCALING_BENCHMARKS: ScalingBenchmarkRow[] = [
  {
    scheme: 'Toy RSA (N ≤ 55)',
    parameterNote: '4–6 bits (live simulator)',
    classicalComplexity: 'O(√N) trial / trivial',
    quantumComplexity: 'Q = 64 QFT states',
    publishedProjection: 'Solved in < 1 ms on CPU or simulator',
    sourceNote: 'Measured directly in this browser engine',
    status: 'Broken (Toy/Weak)',
  },
  {
    scheme: 'RSA-512 (Legacy)',
    parameterNote: '512-bit modulus',
    classicalComplexity: 'GNFS ~2^56 ops',
    quantumComplexity: 'Shor O(n^3)',
    publishedProjection: 'Factored classically in academic clusters (hours–days)',
    sourceNote: 'CADO-NFS / RSA Factoring Challenges (historical)',
    status: 'Broken (Toy/Weak)',
  },
  {
    scheme: 'RSA-2048 (Modern TLS)',
    parameterNote: '2048-bit modulus (~112-bit classical security)',
    classicalComplexity: 'GNFS exp(O(n^(1/3)))',
    quantumComplexity: 'Shor O((log N)^3)',
    publishedProjection: 'Classical GPU: infeasible (~decades+ on supercomputers). Quantum projection: ~8 hrs on ~20M noisy physical qubits (not yet built)',
    sourceNote: 'Gidney & Ekerå, Quantum 5, 433 (2021) — hardware estimate',
    status: 'Quantum Vulnerable (Projected)',
  },
  {
    scheme: 'ML-KEM-768 (Kyber)',
    parameterNote: '768-D Module-LWE (NIST FIPS 203, Cat. 3)',
    classicalComplexity: 'BKZ sieve ~2^182 ops',
    quantumComplexity: 'Quantum sieve ~2^164 ops',
    publishedProjection: 'Intractable for both Cloud GPUs and projected fault-tolerant quantum computers',
    sourceNote: 'NIST FIPS 203 (2024) / Core-SVP cryptanalysis',
    status: 'Quantum Resistant (NIST PQC)',
  },
];

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function modPow(base: number, exp: number, mod: number): number {
  if (mod === 1) return 0;
  let result = 1;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > 0) {
    if (e % 2 === 1) {
      result = (result * b) % mod;
    }
    e = Math.floor(e / 2);
    b = (b * b) % mod;
  }
  return result;
}

export function findOrder(a: number, N: number, maxSteps = 512): number | null {
  if (gcd(a, N) !== 1) return null;
  let current = a % N;
  for (let r = 1; r <= maxSteps; r++) {
    if (current === 1) return r;
    current = (current * a) % N;
  }
  return null;
}

/**
 * Generates continued fraction denominators (convergents) for fraction k / Q
 * bounded by denominator < N, matching Shor's classical post-processing step.
 */
export function continuedFractionDenominators(k: number, Q: number, N: number): number[] {
  if (k <= 0 || Q <= 0) return [];
  let num = k;
  let den = Q;
  const cfTerms: number[] = [];

  while (den !== 0) {
    const q = Math.floor(num / den);
    cfTerms.push(q);
    const rem = num % den;
    num = den;
    den = rem;
  }

  const denoms = new Set<number>([1]);
  let qPrev = 0;
  let qCurr = 1;
  // Skip integer part a_0 (index 0) because for k < Q, q_0 = 1 and q_1 = a_1 * 1 + 0
  for (let i = 1; i < cfTerms.length; i++) {
    const qNext = cfTerms[i] * qCurr + qPrev;
    if (qNext > 0 && qNext < N) {
      denoms.add(qNext);
    }
    qPrev = qCurr;
    qCurr = qNext;
  }
  return Array.from(denoms).sort((x, y) => x - y);
}

/**
 * Extracts factors from a verified even period r.
 */
export function extractFactorsFromPeriod(
  a: number,
  N: number,
  r: number
): { factors: [number, number] | null; failureReason: string | null } {
  if (r % 2 !== 0) {
    return {
      factors: null,
      failureReason: `Period r = ${r} is odd. Shor's requires an even r — pick another base a.`,
    };
  }
  const halfPow = modPow(a, r / 2, N);
  if (halfPow === N - 1) {
    return {
      factors: null,
      failureReason: `a^(r/2) ≡ -1 (mod ${N}), yielding trivial factors. Pick another base a.`,
    };
  }
  const f1 = gcd(halfPow - 1, N);
  const f2 = gcd(halfPow + 1, N);
  const candidate = f1 > 1 && f1 < N ? f1 : f2 > 1 && f2 < N ? f2 : null;
  if (!candidate) {
    return {
      factors: null,
      failureReason: 'Trivial GCD result; pick another coprime base a.',
    };
  }
  return {
    factors: [Math.min(candidate, N / candidate), Math.max(candidate, N / candidate)],
    failureReason: null,
  };
}

/**
 * Simulates a single quantum measurement shot from the QFT probability distribution,
 * then runs continued fractions to recover period r and extract prime factors.
 */
export function sampleQftShot(
  sim: ShorSimulationResult,
  randomValue = Math.random()
): ShorShotResult {
  if (sim.classicalShortcutFactors) {
    return {
      measuredK: 0,
      candidatePeriods: [],
      recoveredPeriod: null,
      factors: sim.classicalShortcutFactors,
      status: 'SUCCESS',
      explanation: `Classical GCD shortcut: gcd(${sim.a}, ${sim.N}) directly gave ${sim.classicalShortcutFactors[0]} × ${sim.classicalShortcutFactors[1]}.`,
    };
  }

  let cumulative = 0;
  let measuredK = sim.Q - 1;
  for (const pt of sim.qftSpectrum) {
    cumulative += pt.probability;
    if (randomValue <= cumulative) {
      measuredK = pt.k;
      break;
    }
  }

  if (measuredK === 0) {
    return {
      measuredK: 0,
      candidatePeriods: [],
      recoveredPeriod: null,
      factors: null,
      status: 'RETRY_ZERO',
      explanation: 'Measured k = 0 (DC component gives no period info — real Shor runs simply re-sample!).',
    };
  }

  const denoms = continuedFractionDenominators(measuredK, sim.Q, sim.N);
  // Check convergents and small multiples (handles cases where s/r simplified)
  const candidates = new Set<number>(denoms);
  for (const d of denoms) {
    if (d * 2 < sim.N) candidates.add(d * 2);
  }
  const orderedCandidates = Array.from(candidates).sort((x, y) => x - y);

  let verifiedPeriod: number | null = null;
  for (const cand of orderedCandidates) {
    if (modPow(sim.a, cand, sim.N) === 1) {
      verifiedPeriod = cand;
      break;
    }
  }

  if (!verifiedPeriod) {
    return {
      measuredK,
      candidatePeriods: orderedCandidates,
      recoveredPeriod: null,
      factors: null,
      status: 'RETRY_PERIOD',
      explanation: `Sampled k = ${measuredK}; continued fractions tested r ∈ {${orderedCandidates.join(', ') || '∅'}} without a^r ≡ 1 (mod ${sim.N}). Re-sample!`,
    };
  }

  const { factors, failureReason } = extractFactorsFromPeriod(sim.a, sim.N, verifiedPeriod);
  if (!factors) {
    return {
      measuredK,
      candidatePeriods: orderedCandidates,
      recoveredPeriod: verifiedPeriod,
      factors: null,
      status: 'TRIVIAL_FACTOR',
      explanation: failureReason ?? `Period r = ${verifiedPeriod} did not yield non-trivial factors.`,
    };
  }

  return {
    measuredK,
    candidatePeriods: orderedCandidates,
    recoveredPeriod: verifiedPeriod,
    factors,
    status: 'SUCCESS',
    explanation: `Measured peak k = ${measuredK} → Continued fractions recovered r = ${verifiedPeriod} → gcd extracted ${factors[0]} × ${factors[1]}!`,
  };
}

/**
 * Simulates Shor's modular exponentiation register and Quantum Fourier Transform (QFT)
 * interference spectrum over all Q = 2^m computational basis states.
 */
export function runShorSimulation(N: number, a: number, Q = 64): ShorSimulationResult {
  const g = gcd(a, N);
  const modularSequence: ModularPoint[] = [];
  for (let x = 0; x < Math.min(Q, 32); x++) {
    const val = modPow(a, x, N);
    modularSequence.push({ x, value: val, matchesTarget: val === 1 });
  }

  // Lucky classical GCD hit before quantum step
  if (g > 1 && g < N) {
    const f: [number, number] = [Math.min(g, N / g), Math.max(g, N / g)];
    return {
      N,
      a,
      Q,
      truePeriod: null,
      classicalShortcutFactors: f,
      modularSequence,
      qftSpectrum: Array.from({ length: Q }, (_, k) => ({ k, probability: 1 / Q, isPeak: false })),
      peakIndices: [],
      factors: f,
      failureReason: null,
      classicalOperationsEstimate: 1,
      quantumOperationsEstimate: 1,
    };
  }

  const r = findOrder(a, N, Q * 4);
  if (!r) {
    return {
      N,
      a,
      Q,
      truePeriod: null,
      classicalShortcutFactors: null,
      modularSequence,
      qftSpectrum: Array.from({ length: Q }, (_, k) => ({ k, probability: 1 / Q, isPeak: false })),
      peakIndices: [],
      factors: null,
      failureReason: 'Order r exceeds simulation register size.',
      classicalOperationsEstimate: Math.ceil(Math.sqrt(N)),
      quantumOperationsEstimate: Math.ceil(Math.pow(Math.log2(N), 3)),
    };
  }

  // Collapse Register 2 to f(0) = 1 -> Register 1 has periodic support x = 0, r, 2r, ...
  const periodicIndices: number[] = [];
  for (let x = 0; x < Q; x += r) {
    periodicIndices.push(x);
  }
  const M = periodicIndices.length;

  // Exact Discrete Quantum Fourier Transform probabilities over all Q states
  const rawProbs: number[] = [];
  for (let k = 0; k < Q; k++) {
    let re = 0;
    let im = 0;
    for (const x of periodicIndices) {
      const angle = (2 * Math.PI * x * k) / Q;
      re += Math.cos(angle);
      im += Math.sin(angle);
    }
    rawProbs.push((re * re + im * im) / (M * Q));
  }

  const maxProb = Math.max(...rawProbs);
  const peakThreshold = maxProb * 0.45;
  const peakIndices: number[] = [];
  const qftSpectrum: QftPoint[] = rawProbs.map((probability, k) => {
    const isPeak = probability >= peakThreshold && k > 0;
    if (isPeak) peakIndices.push(k);
    return { k, probability, isPeak };
  });

  const { factors, failureReason } = extractFactorsFromPeriod(a, N, r);

  return {
    N,
    a,
    Q,
    truePeriod: r,
    classicalShortcutFactors: null,
    modularSequence,
    qftSpectrum,
    peakIndices,
    factors,
    failureReason,
    classicalOperationsEstimate: Math.max(2, Math.ceil(Math.sqrt(N))),
    quantumOperationsEstimate: Math.max(2, Math.ceil(Math.log2(N))),
  };
}
