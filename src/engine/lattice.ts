export type Vec3 = [number, number, number];
export type LatticeGridRadius = 2 | 3 | 4; // 125, 343, or 729 points

export interface LatticePoint {
  coords: [number, number, number];
  position: Vec3;
  norm: number;
  isOrigin: boolean;
  isShortest: boolean;
}

export interface LatticeAnalysis {
  gridRadius: LatticeGridRadius;
  goodBasis: [Vec3, Vec3, Vec3];
  badBasis: [Vec3, Vec3, Vec3];
  determinantGood: number;
  determinantBad: number;
  orthogonalityDefectGood: number;
  orthogonalityDefectBad: number;
  points: LatticePoint[];
  shortestVector: LatticePoint;
  secretPoint: Vec3;
  errorVector: Vec3;
  targetPoint: Vec3;
  goodBasisRecovery: Vec3;
  badBasisRecovery: Vec3;
  goodFractionalCoords: Vec3;
  badFractionalCoords: Vec3;
  goodRoundedCoords: [number, number, number];
  badRoundedCoords: [number, number, number];
  goodRecoverySucceeded: boolean;
  badRecoverySucceeded: boolean;
  badRecoveryErrorDistance: number;
}

export interface LatticeMonteCarloResult {
  trials: number;
  skewness: number;
  noiseLevel: number;
  goodSuccessRate: number;
  badSuccessRate: number;
  meanBadError: number;
  maxBadError: number;
  durationMs: number;
}

export interface KyberRoundDemo {
  q: number;
  secretS: [number, number];
  matrixA: [[number, number], [number, number]];
  errorE: [number, number];
  publicB: [number, number];
  noisyRadius: number;
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function norm3(v: Vec3): number {
  return Math.sqrt(dot(v, v));
}

export function add3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function det3(cols: [Vec3, Vec3, Vec3]): number {
  return dot(cols[0], cross(cols[1], cols[2]));
}

function solve3x3(cols: [Vec3, Vec3, Vec3], y: Vec3): Vec3 {
  const [c0, c1, c2] = cols;
  const d = det3(cols);
  if (Math.abs(d) < 1e-9) return [0, 0, 0];
  return [
    det3([y, c1, c2]) / d,
    det3([c0, y, c2]) / d,
    det3([c0, c1, y]) / d,
  ];
}

function reconstructFromCoeffs(cols: [Vec3, Vec3, Vec3], coeffs: Vec3): Vec3 {
  return [
    cols[0][0] * coeffs[0] + cols[1][0] * coeffs[1] + cols[2][0] * coeffs[2],
    cols[0][1] * coeffs[0] + cols[1][1] * coeffs[1] + cols[2][1] * coeffs[2],
    cols[0][2] * coeffs[0] + cols[1][2] * coeffs[1] + cols[2][2] * coeffs[2],
  ];
}

function babaiRoundDetailed(
  basis: [Vec3, Vec3, Vec3],
  target: Vec3
): {
  recovered: Vec3;
  fractional: Vec3;
  rounded: [number, number, number];
} {
  const fractional = solve3x3(basis, target);
  const rounded: [number, number, number] = [
    Math.round(fractional[0]),
    Math.round(fractional[1]),
    Math.round(fractional[2]),
  ];
  return {
    recovered: reconstructFromCoeffs(basis, rounded),
    fractional,
    rounded,
  };
}

function babaiRound(basis: [Vec3, Vec3, Vec3], target: Vec3): Vec3 {
  return babaiRoundDetailed(basis, target).recovered;
}

export function orthogonalityDefect(basis: [Vec3, Vec3, Vec3]): number {
  const vol = Math.abs(det3(basis));
  if (vol < 1e-9) return 999;
  return (norm3(basis[0]) * norm3(basis[1]) * norm3(basis[2])) / vol;
}

/**
 * Returns the 12 wireframe edges of the 3D fundamental parallelepiped spanned by basis [b0, b1, b2].
 */
export function getFundamentalParallelepipedEdges(
  basis: [Vec3, Vec3, Vec3]
): Array<[Vec3, Vec3]> {
  const [b0, b1, b2] = basis;
  const p000: Vec3 = [0, 0, 0];
  const p100 = b0;
  const p010 = b1;
  const p001 = b2;
  const p110 = add3(b0, b1);
  const p101 = add3(b0, b2);
  const p011 = add3(b1, b2);
  const p111 = add3(p110, b2);

  return [
    [p000, p100],
    [p000, p010],
    [p000, p001],
    [p100, p110],
    [p100, p101],
    [p010, p110],
    [p010, p011],
    [p001, p101],
    [p001, p011],
    [p110, p111],
    [p101, p111],
    [p011, p111],
  ];
}

export function analyzeLattice3D(
  skewness: number,
  noiseLevel: number,
  secretGridCoords: [number, number, number] = [1, 0, 1],
  noiseSeed = 0.72,
  customTargetOffset?: Vec3 | null,
  gridRadius: LatticeGridRadius = 2
): LatticeAnalysis {
  const spacing = 2.0;
  const goodBasis: [Vec3, Vec3, Vec3] = [
    [spacing, 0, 0],
    [0, spacing, 0],
    [0, 0, spacing],
  ];

  const k1 = Math.round((skewness / 100) * 3);
  const k2 = Math.round((skewness / 100) * 2);

  const badBasis: [Vec3, Vec3, Vec3] = [
    [spacing, 0, 0],
    [k1 * spacing, spacing, 0],
    [k2 * spacing, k1 * spacing, spacing],
  ];

  const rawPoints: Omit<LatticePoint, 'isShortest'>[] = [];
  let minNonZeroNorm = Infinity;

  for (let i = -gridRadius; i <= gridRadius; i++) {
    for (let j = -gridRadius; j <= gridRadius; j++) {
      for (let k = -gridRadius; k <= gridRadius; k++) {
        const pos = reconstructFromCoeffs(goodBasis, [i, j, k]);
        const n = norm3(pos);
        const isOrigin = i === 0 && j === 0 && k === 0;
        if (!isOrigin && n < minNonZeroNorm) {
          minNonZeroNorm = n;
        }
        rawPoints.push({ coords: [i, j, k], position: pos, norm: n, isOrigin });
      }
    }
  }

  let markedShortest = false;
  const points: LatticePoint[] = rawPoints.map((pt) => {
    const isShortest = !pt.isOrigin && Math.abs(pt.norm - minNonZeroNorm) < 1e-6 && !markedShortest;
    if (isShortest) markedShortest = true;
    return { ...pt, isShortest };
  });

  const shortestVector = points.find((p) => p.isShortest) ?? points[0];
  const secretPoint = reconstructFromCoeffs(goodBasis, secretGridCoords);

  let errorVector: Vec3;
  if (customTargetOffset) {
    errorVector = customTargetOffset;
  } else {
    const dir: Vec3 = [
      Math.cos(noiseSeed * Math.PI * 2) * 0.65,
      Math.sin(noiseSeed * Math.PI * 3) * 0.62,
      Math.cos(noiseSeed * Math.PI * 5 + 0.8) * 0.44,
    ];
    const dirLen = norm3(dir) || 1;
    errorVector = [
      (dir[0] / dirLen) * noiseLevel,
      (dir[1] / dirLen) * noiseLevel,
      (dir[2] / dirLen) * noiseLevel,
    ];
  }

  const targetPoint = add3(secretPoint, errorVector);
  const goodDetail = babaiRoundDetailed(goodBasis, targetPoint);
  const badDetail = babaiRoundDetailed(badBasis, targetPoint);
  const goodBasisRecovery = goodDetail.recovered;
  const badBasisRecovery = badDetail.recovered;

  const goodRecoverySucceeded = norm3(sub3(goodBasisRecovery, secretPoint)) < 1e-4;
  const badRecoveryErrorDistance = norm3(sub3(badBasisRecovery, secretPoint));
  const badRecoverySucceeded = badRecoveryErrorDistance < 1e-4;

  return {
    gridRadius,
    goodBasis,
    badBasis,
    determinantGood: det3(goodBasis),
    determinantBad: det3(badBasis),
    orthogonalityDefectGood: orthogonalityDefect(goodBasis),
    orthogonalityDefectBad: orthogonalityDefect(badBasis),
    points,
    shortestVector,
    secretPoint,
    errorVector,
    targetPoint,
    goodBasisRecovery,
    badBasisRecovery,
    goodFractionalCoords: goodDetail.fractional,
    badFractionalCoords: badDetail.fractional,
    goodRoundedCoords: goodDetail.rounded,
    badRoundedCoords: badDetail.rounded,
    goodRecoverySucceeded,
    badRecoverySucceeded,
    badRecoveryErrorDistance,
  };
}

/**
 * Large-scale Monte Carlo stress test over randomized 3D error directions.
 */
export function runLatticeMonteCarlo(
  skewness: number,
  noiseLevel: number,
  trials = 500
): LatticeMonteCarloResult {
  const t0 = performance.now();
  const spacing = 2.0;
  const goodBasis: [Vec3, Vec3, Vec3] = [
    [spacing, 0, 0],
    [0, spacing, 0],
    [0, 0, spacing],
  ];
  const k1 = Math.round((skewness / 100) * 3);
  const k2 = Math.round((skewness / 100) * 2);
  const badBasis: [Vec3, Vec3, Vec3] = [
    [spacing, 0, 0],
    [k1 * spacing, spacing, 0],
    [k2 * spacing, k1 * spacing, spacing],
  ];
  const secret: Vec3 = [2, 0, 2];

  let goodSuccess = 0;
  let badSuccess = 0;
  let sumErr = 0;
  let maxErr = 0;

  for (let i = 0; i < trials; i++) {
    // Deterministic Marsaglia/spherical pseudo-random direction per trial
    const u = Math.sin((i + 1) * 12.9898) * 43758.5453;
    const v = Math.sin((i + 1) * 78.233) * 19341.123;
    const theta = (u - Math.floor(u)) * 2 * Math.PI;
    const z = (v - Math.floor(v)) * 2 - 1;
    const rXY = Math.sqrt(Math.max(0, 1 - z * z));
    const target: Vec3 = [
      secret[0] + rXY * Math.cos(theta) * noiseLevel,
      secret[1] + rXY * Math.sin(theta) * noiseLevel,
      secret[2] + z * noiseLevel,
    ];

    if (norm3(sub3(babaiRound(goodBasis, target), secret)) < 1e-4) goodSuccess += 1;
    const badErr = norm3(sub3(babaiRound(badBasis, target), secret));
    if (badErr < 1e-4) badSuccess += 1;
    sumErr += badErr;
    if (badErr > maxErr) maxErr = badErr;
  }

  return {
    trials,
    skewness,
    noiseLevel,
    goodSuccessRate: goodSuccess / trials,
    badSuccessRate: badSuccess / trials,
    meanBadError: sumErr / trials,
    maxBadError: maxErr,
    durationMs: Math.max(0.05, performance.now() - t0),
  };
}

export function computeToyKyberLWE(noiseScale: number): KyberRoundDemo {
  const q = 97;
  const matrixA: [[number, number], [number, number]] = [
    [23, 41],
    [17, 62],
  ];
  const secretS: [number, number] = [3, -2];
  const eAmp = Math.round(noiseScale * 4);
  const errorE: [number, number] = [eAmp, -Math.max(0, Math.round(noiseScale * 3))];

  const modQ = (v: number) => ((v % q) + q) % q;
  const b0 = modQ(matrixA[0][0] * secretS[0] + matrixA[0][1] * secretS[1] + errorE[0]);
  const b1 = modQ(matrixA[1][0] * secretS[0] + matrixA[1][1] * secretS[1] + errorE[1]);

  return {
    q,
    secretS,
    matrixA,
    errorE,
    publicB: [b0, b1],
    noisyRadius: Math.hypot(errorE[0], errorE[1]),
  };
}
