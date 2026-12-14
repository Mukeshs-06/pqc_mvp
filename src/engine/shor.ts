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
}

export interface ShorSimulationResult {
  N: number;
  a: number;
  Q: number;
  truePeriod: number | null;
  modularSequence: ModularPoint[];
  qftSpectrum: QftPoint[];
  peakIndices: number[];
  factors: [number, number] | null;
  failureReason: string | null;
  classicalOperationsEstimate: number;
  quantumOperationsEstimate: number;
}

export interface ScalingBenchmarkRow {
  bits: number;
  label: string;
  gpuTime: string;
  quantumTime: string;
  gpuScore: number; // 0-100 log difficulty bar
  quantumScore: number; // 0-100 log difficulty bar
  status: 'Broken by Both' | 'GPU Stalls / Quantum Breaks' | 'Both Intractable (Need PQC)';
}

export const SHOR_PRESETS: ShorPreset[] = [
  { N: 15, label: 'N = 15 (3 × 5)', validBases: [2, 4, 7, 8, 11, 13], defaultBase: 7, bitsLabel: '4-bit toy RSA' },
  { N: 21, label: 'N = 21 (3 × 7)', validBases: [2, 4, 5, 8, 10, 11, 13], defaultBase: 2, bitsLabel: '5-bit toy RSA' },
  { N: 33, label: 'N = 33 (3 × 11)', validBases: [2, 5, 7, 10, 13, 14], defaultBase: 5, bitsLabel: '6-bit toy RSA' },
  { N: 35, label: 'N = 35 (5 × 7)', validBases: [2, 3, 4, 6, 8, 9, 11], defaultBase: 2, bitsLabel: '6-bit toy RSA' },
  { N: 55, label: 'N = 55 (5 × 11)', validBases: [2, 3, 4, 6, 7, 9, 13], defaultBase: 2, bitsLabel: '6-bit toy RSA' },
];

export const SCALING_BENCHMARKS: ScalingBenchmarkRow[] = [
  {
    bits: 16,
    label: '16-bit Toy',
    gpuTime: '< 0.001 ms',
    quantumTime: '< 0.1 ms',
    gpuScore: 4,
    quantumScore: 3,
    status: 'Broken by Both',
  },
  {
    bits: 128,
    label: '128-bit Weak RSA',
    gpuTime: '~2 hours (cluster)',
    quantumTime: '~1 ms',
    gpuScore: 28,
    quantumScore: 10,
    status: 'Broken by Both',
  },
  {
    bits: 512,
    label: '512-bit Legacy RSA',
    gpuTime: '~Weeks (cloud GPUs)',
    quantumTime: '~0.2 sec',
    gpuScore: 55,
    quantumScore: 16,
    status: 'GPU Stalls / Quantum Breaks',
  },
  {
    bits: 2048,
    label: '2048-bit Modern RSA',
    gpuTime: '~300 Trillion Years',
    quantumTime: '~8 Hours (Fault-Tolerant)',
    gpuScore: 98,
    quantumScore: 26,
    status: 'GPU Stalls / Quantum Breaks',
  },
  {
    bits: 4096,
    label: 'ML-KEM / Kyber-768 (Lattice)',
    gpuTime: '> 10^40 Years',
    quantumTime: '> 10^35 Years (Quantum-Safe)',
    gpuScore: 100,
    quantumScore: 99,
    status: 'Both Intractable (Need PQC)',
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
 * Simulates Shor's modular exponentiation register and Quantum Fourier Transform (QFT)
 * interference spectrum over Q = 2^m computational basis states.
 */
export function runShorSimulation(N: number, a: number, Q = 64): ShorSimulationResult {
  const g = gcd(a, N);
  const modularSequence: ModularPoint[] = [];
  for (let x = 0; x < Math.min(Q, 32); x++) {
    modularSequence.push({ x, value: modPow(a, x, N) });
  }

  // Lucky classical GCD hit before quantum step
  if (g > 1 && g < N) {
    return {
      N,
      a,
      Q,
      truePeriod: null,
      modularSequence,
      qftSpectrum: Array.from({ length: Q }, (_, k) => ({ k, probability: 1 / Q, isPeak: false })),
      peakIndices: [],
      factors: [g, N / g],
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
      modularSequence,
      qftSpectrum: Array.from({ length: Q }, (_, k) => ({ k, probability: 1 / Q, isPeak: false })),
      peakIndices: [],
      factors: null,
      failureReason: 'Order r exceeds simulation register size.',
      classicalOperationsEstimate: Math.ceil(Math.sqrt(N)),
      quantumOperationsEstimate: Math.ceil(Math.pow(Math.log2(N), 3)),
    };
  }

  // Simulate collapsing Register 2 to f(0) = 1 -> Register 1 has periodic spikes at x = 0, r, 2r, ...
  const periodicIndices: number[] = [];
  for (let x = 0; x < Q; x += r) {
    periodicIndices.push(x);
  }
  const M = periodicIndices.length;

  // Apply exact Discrete Quantum Fourier Transform amplitudes:
  // c_k = (1 / sqrt(M * Q)) * sum_{j=0}^{M-1} exp(2*pi*i * x_j * k / Q)
  const rawProbs: number[] = [];
  for (let k = 0; k < Q; k++) {
    let re = 0;
    let im = 0;
    for (const x of periodicIndices) {
      const angle = (2 * Math.PI * x * k) / Q;
      re += Math.cos(angle);
      im += Math.sin(angle);
    }
    const prob = (re * re + im * im) / (M * Q);
    rawProbs.push(prob);
  }

  const maxProb = Math.max(...rawProbs);
  const peakThreshold = maxProb * 0.45;
  const peakIndices: number[] = [];
  const qftSpectrum: QftPoint[] = rawProbs.map((probability, k) => {
    const isPeak = probability >= peakThreshold && k > 0;
    if (isPeak) peakIndices.push(k);
    return { k, probability, isPeak };
  });

  // Extract factors from period r
  let factors: [number, number] | null = null;
  let failureReason: string | null = null;

  if (r % 2 !== 0) {
    failureReason = `Period r = ${r} is odd. Shor's requires an even r — try another base a.`;
  } else {
    const halfPow = modPow(a, r / 2, N);
    if (halfPow === N - 1) {
      failureReason = `a^(r/2) ≡ -1 (mod ${N}), giving trivial factors. Try another base a.`;
    } else {
      const f1 = gcd(halfPow - 1, N);
      const f2 = gcd(halfPow + 1, N);
      const candidate = f1 > 1 && f1 < N ? f1 : f2 > 1 && f2 < N ? f2 : null;
      if (candidate) {
        factors = [Math.min(candidate, N / candidate), Math.max(candidate, N / candidate)];
      } else {
        failureReason = 'Trivial GCD result; pick another coprime base a.';
      }
    }
  }

  return {
    N,
    a,
    Q,
    truePeriod: r,
    modularSequence,
    qftSpectrum,
    peakIndices,
    factors,
    failureReason,
    classicalOperationsEstimate: Math.max(2, Math.ceil(Math.sqrt(N))),
    quantumOperationsEstimate: Math.max(2, Math.ceil(Math.log2(N))),
  };
}
