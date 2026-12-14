export interface ShorPreset {
  N: number;
  label: string;
  validBases: number[];
  defaultBase: number;
  recommendedQ: number;
  bitsLabel: string;
}

export interface QftPoint {
  k: number;
  amplitudeRe: number;
  amplitudeIm: number;
  phaseRad: number;
  probability: number;
  isPeak: boolean;
}

export interface ModularPoint {
  x: number;
  value: number;
  matchesTarget: boolean;
}

export interface ShorShotResult {
  measuredK: number;
  candidatePeriods: number[];
  recoveredPeriod: number | null;
  factors: [number, number] | null;
  status: 'SUCCESS' | 'RETRY_ZERO' | 'RETRY_PERIOD' | 'TRIVIAL_FACTOR';
  explanation: string;
}

export interface ShorBatchResult {
  shots: number;
  successCount: number;
  zeroCount: number;
  retryCount: number;
  histogram: number[];
  durationMs: number;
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
  computeTimeMs: number;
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
  { N: 15, label: 'N = 15 (3 × 5)', validBases: [2, 4, 7, 8, 11, 13, 14], defaultBase: 7, recommendedQ: 64, bitsLabel: '4-bit toy RSA' },
  { N: 21, label: 'N = 21 (3 × 7)', validBases: [2, 4, 5, 8, 10, 11, 13], defaultBase: 2, recommendedQ: 64, bitsLabel: '5-bit toy RSA' },
  { N: 35, label: 'N = 35 (5 × 7)', validBases: [2, 3, 4, 6, 8, 9, 11, 34], defaultBase: 2, recommendedQ: 64, bitsLabel: '6-bit toy RSA' },
  { N: 77, label: 'N = 77 (7 × 11)', validBases: [2, 3, 4, 5, 6, 8, 9], defaultBase: 2, recommendedQ: 128, bitsLabel: '7-bit medium RSA' },
  { N: 143, label: 'N = 143 (11 × 13)', validBases: [2, 3, 4, 5, 6, 7], defaultBase: 2, recommendedQ: 256, bitsLabel: '8-bit large RSA' },
  { N: 221, label: 'N = 221 (13 × 17)', validBases: [2, 3, 4, 5, 6, 7], defaultBase: 2, recommendedQ: 512, bitsLabel: '8-bit stress RSA' },
];

export const SCALING_BENCHMARKS: ScalingBenchmarkRow[] = [
  {
    scheme: 'Toy–8-bit RSA (N ≤ 323)',
    parameterNote: '4–9 bits (live Q=64..512 FFT)',
    classicalComplexity: 'O(√N) trial / trivial',
    quantumComplexity: 'Q ≤ 512 QFT states',
    publishedProjection: 'Solved in < 2 ms directly in this browser engine',
    sourceNote: 'Measured directly in this simulator',
    status: 'Broken (Toy/Weak)',
  },
  {
    scheme: 'RSA-512 (Legacy)',
    parameterNote: '512-bit modulus',
    classicalComplexity: 'GNFS ~2^56 ops',
    quantumComplexity: 'Shor O(n^3)',
    publishedProjection: 'Factored classically on academic clusters (hours–days)',
    sourceNote: 'CADO-NFS / RSA Factoring Challenges',
    status: 'Broken (Toy/Weak)',
  },
  {
    scheme: 'RSA-2048 (Modern TLS)',
    parameterNote: '2048-bit modulus (~112-bit classical security)',
    classicalComplexity: 'GNFS exp(O(n^(1/3)))',
    quantumComplexity: 'Shor O((log N)^3)',
    publishedProjection: 'Classical GPU: infeasible (~decades+ on supercomputers). Quantum projection: ~8 hrs on ~20M noisy physical qubits (not yet built)',
    sourceNote: 'Gidney & Ekerå, Quantum 5, 433 (2021)',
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

export function findOrder(a: number, N: number, maxSteps = 2048): number | null {
  if (gcd(a, N) !== 1) return null;
  let current = a % N;
  for (let r = 1; r <= maxSteps; r++) {
    if (current === 1) return r;
    current = (current * a) % N;
  }
  return null;
}

export function recommendedQForN(N: number): number {
  if (N <= 35) return 64;
  if (N <= 90) return 128;
  if (N <= 180) return 256;
  return 512;
}

/**
 * In-place iterative Radix-2 Cooley-Tukey FFT in O(Q log Q) for power-of-two register size Q.
 */
function radix2Fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) {
      j ^= bit;
    }
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }

  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const ang = (2 * Math.PI) / len;
    const wLenRe = Math.cos(ang);
    const wLenIm = Math.sin(ang);

    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      for (let j = 0; j < half; j++) {
        const uRe = re[i + j];
        const uIm = im[i + j];
        const vRe = re[i + j + half] * wRe - im[i + j + half] * wIm;
        const vIm = re[i + j + half] * wIm + im[i + j + half] * wRe;

        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe;
        im[i + j + half] = uIm - vIm;

        const nextWRe = wRe * wLenRe - wIm * wLenIm;
        wIm = wRe * wLenIm + wIm * wLenRe;
        wRe = nextWRe;
      }
    }
  }
}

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
  const candidates = new Set<number>(denoms);
  // Check small multiples for reduced s/r convergents (e.g. s and r shared a divisor)
  for (const d of denoms) {
    for (let mult = 2; mult <= 4; mult++) {
      if (d * mult < sim.N) candidates.add(d * mult);
    }
  }
  const orderedCandidates = Array.from(candidates).sort((x, y) => x - y);

  let verifiedPeriod: number | null = null;
  for (const cand of orderedCandidates) {
    if (cand > 1 && modPow(sim.a, cand, sim.N) === 1) {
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
      explanation: `Sampled k = ${measuredK}; continued fractions tested r ∈ {${orderedCandidates.slice(0, 6).join(', ') || '∅'}} without a^r ≡ 1 (mod ${sim.N}). Re-sample!`,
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
 * Executes a large batch of quantum measurement shots (e.g., 1000 shots) for empirical stress testing.
 */
export function runShorShotBatch(sim: ShorSimulationResult, shots = 1000): ShorBatchResult {
  const t0 = performance.now();
  const histogram = new Array<number>(sim.Q).fill(0);
  let successCount = 0;
  let zeroCount = 0;
  let retryCount = 0;

  for (let i = 0; i < shots; i++) {
    const shot = sampleQftShot(sim);
    histogram[shot.measuredK] += 1;
    if (shot.status === 'SUCCESS') successCount += 1;
    else if (shot.status === 'RETRY_ZERO') zeroCount += 1;
    else retryCount += 1;
  }

  return {
    shots,
    successCount,
    zeroCount,
    retryCount,
    histogram,
    durationMs: Math.max(0.05, performance.now() - t0),
  };
}

/**
 * Simulates Shor's modular exponentiation register and Q = 2^m Fast Quantum Fourier Transform
 * using O(Q log Q) Radix-2 FFT — smoothly scales to Q = 512 / 1024 and larger semiprimes.
 */
export function runShorSimulation(N: number, a: number, requestedQ?: number): ShorSimulationResult {
  const t0 = performance.now();
  const Q = requestedQ ?? recommendedQForN(N);
  const g = gcd(a, N);

  const modularSequence: ModularPoint[] = [];
  for (let x = 0; x < Math.min(Q, 32); x++) {
    const val = modPow(a, x, N);
    modularSequence.push({ x, value: val, matchesTarget: val === 1 });
  }

  if (g > 1 && g < N) {
    const f: [number, number] = [Math.min(g, N / g), Math.max(g, N / g)];
    return {
      N,
      a,
      Q,
      truePeriod: null,
      classicalShortcutFactors: f,
      modularSequence,
      qftSpectrum: Array.from({ length: Q }, (_, k) => ({
        k,
        amplitudeRe: 1 / Math.sqrt(Q),
        amplitudeIm: 0,
        phaseRad: 0,
        probability: 1 / Q,
        isPeak: false,
      })),
      peakIndices: [],
      factors: f,
      failureReason: null,
      classicalOperationsEstimate: 1,
      quantumOperationsEstimate: 1,
      computeTimeMs: performance.now() - t0,
    };
  }

  const r = findOrder(a, N, Math.max(2048, Q * 4));
  if (!r) {
    return {
      N,
      a,
      Q,
      truePeriod: null,
      classicalShortcutFactors: null,
      modularSequence,
      qftSpectrum: Array.from({ length: Q }, (_, k) => ({
        k,
        amplitudeRe: 1 / Math.sqrt(Q),
        amplitudeIm: 0,
        phaseRad: 0,
        probability: 1 / Q,
        isPeak: false,
      })),
      peakIndices: [],
      factors: null,
      failureReason: 'Order r exceeds simulation limit.',
      classicalOperationsEstimate: Math.ceil(Math.sqrt(N)),
      quantumOperationsEstimate: Math.ceil(Math.pow(Math.log2(N), 3)),
      computeTimeMs: performance.now() - t0,
    };
  }

  // Ensure register has at least 2 periodic samples so interference can occur
  let effectiveQ = Q;
  while (effectiveQ <= r && effectiveQ < 2048) {
    effectiveQ *= 2;
  }

  const re = new Float64Array(effectiveQ);
  const im = new Float64Array(effectiveQ);
  let M = 0;
  for (let x = 0; x < effectiveQ; x += r) {
    M += 1;
  }
  const amp = 1 / Math.sqrt(M * effectiveQ);
  for (let x = 0; x < effectiveQ; x += r) {
    re[x] = amp;
  }

  radix2Fft(re, im);

  const rawProbs: number[] = new Array(effectiveQ);
  let maxProb = 0;
  for (let k = 0; k < effectiveQ; k++) {
    const p = re[k] * re[k] + im[k] * im[k];
    rawProbs[k] = p;
    if (p > maxProb) maxProb = p;
  }

  const peakThreshold = maxProb * 0.45;
  const peakIndices: number[] = [];
  const qftSpectrum: QftPoint[] = rawProbs.map((probability, k) => {
    const isPeak = probability >= peakThreshold && k > 0;
    if (isPeak) peakIndices.push(k);
    return {
      k,
      amplitudeRe: re[k],
      amplitudeIm: im[k],
      phaseRad: Math.atan2(im[k], re[k]),
      probability,
      isPeak,
    };
  });

  const { factors, failureReason } = extractFactorsFromPeriod(a, N, r);

  return {
    N,
    a,
    Q: effectiveQ,
    truePeriod: r,
    classicalShortcutFactors: null,
    modularSequence,
    qftSpectrum,
    peakIndices,
    factors,
    failureReason,
    classicalOperationsEstimate: Math.max(2, Math.ceil(Math.sqrt(N))),
    quantumOperationsEstimate: Math.max(2, Math.ceil(Math.log2(N))),
    computeTimeMs: performance.now() - t0,
  };
}
