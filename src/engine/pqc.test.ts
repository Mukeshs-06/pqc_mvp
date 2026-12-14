import { describe, expect, it } from 'vitest';
import {
  SHOR_PRESETS,
  continuedFractionDenominators,
  findOrder,
  runShorShotBatch,
  runShorSimulation,
  sampleQftShot,
} from './shor';
import {
  analyzeLattice3D,
  computeToyKyberLWE,
  getFundamentalParallelepipedEdges,
  runLatticeMonteCarlo,
} from './lattice';

describe('Shor & QFT Engine (Standard + Large Datasets)', () => {
  it('retains all 64 QFT states and exact peak positions for N=21, a=2', () => {
    const res = runShorSimulation(21, 2, 64);
    expect(res.qftSpectrum.length).toBe(64);
    expect(res.truePeriod).toBe(6);
    expect(res.peakIndices).toEqual([11, 21, 32, 43, 53]);
    expect(res.factors).toEqual([3, 7]);
    const totalProb = res.qftSpectrum.reduce((sum, pt) => sum + pt.probability, 0);
    expect(totalProb).toBeCloseTo(1, 5);
    // Verify complex statevector norm^2 matches probability
    const p11 = res.qftSpectrum[11];
    expect(p11.amplitudeRe * p11.amplitudeRe + p11.amplitudeIm * p11.amplitudeIm).toBeCloseTo(
      p11.probability,
      8
    );
  });

  it('scales cleanly via O(Q log Q) FFT to large semiprimes N=143 (Q=256) and N=221 (Q=512)', () => {
    const res143 = runShorSimulation(143, 2);
    expect(res143.Q).toBe(256);
    expect(res143.truePeriod).toBe(60);
    expect(res143.factors).toEqual([11, 13]);
    expect(res143.qftSpectrum.reduce((s, p) => s + p.probability, 0)).toBeCloseTo(1, 5);
    expect(res143.peakIndices.length).toBeGreaterThan(10);

    const res221 = runShorSimulation(221, 2);
    expect(res221.Q).toBe(512);
    expect(res221.factors).toEqual([13, 17]);
    expect(res221.qftSpectrum.reduce((s, p) => s + p.probability, 0)).toBeCloseTo(1, 5);
  });

  it('executes 1,000-shot QFT batch sampling cleanly with high recovery', () => {
    const sim143 = runShorSimulation(143, 2, 256);
    const batch = runShorShotBatch(sim143, 1000);
    expect(batch.shots).toBe(1000);
    expect(batch.successCount).toBeGreaterThan(250);
    expect(batch.histogram.reduce((a, b) => a + b, 0)).toBe(1000);
  });

  it('recovers period and factors via QFT sampling and continued fractions', () => {
    const sim = runShorSimulation(21, 2, 64);
    const peakIndexProbSum = sim.qftSpectrum
      .slice(0, 11)
      .reduce((acc, p) => acc + p.probability, 0);
    const shot = sampleQftShot(sim, peakIndexProbSum + 0.01);
    expect(shot.measuredK).toBe(11);
    expect(continuedFractionDenominators(11, 64, 21)).toContain(6);
    expect(shot.recoveredPeriod).toBe(6);
    expect(shot.factors).toEqual([3, 7]);
    expect(shot.status).toBe('SUCCESS');
  });

  it('rejects odd periods cleanly', () => {
    expect(findOrder(4, 21)).toBe(3);
    const res = runShorSimulation(21, 4, 64);
    expect(res.factors).toBeNull();
    expect(res.failureReason).toMatch(/odd/i);
  });

  it('rejects trivial a^(r/2) ≡ -1 (mod N) cases', () => {
    const res = runShorSimulation(15, 14, 64);
    expect(res.truePeriod).toBe(2);
    expect(res.factors).toBeNull();
    expect(res.failureReason).toMatch(/trivial/i);
  });

  it('handles non-coprime base via classical GCD shortcut', () => {
    const res = runShorSimulation(21, 3, 64);
    expect(res.classicalShortcutFactors).toEqual([3, 7]);
    expect(res.factors).toEqual([3, 7]);
  });

  it('factors every SHOR_PRESETS default configuration cleanly', () => {
    for (const preset of SHOR_PRESETS) {
      const res = runShorSimulation(preset.N, preset.defaultBase);
      expect(res.factors).not.toBeNull();
      expect(res.factors![0] * res.factors![1]).toBe(preset.N);
    }
  });
});

describe('3D Lattice & LWE Engine (Standard + 729-Node Monte Carlo)', () => {
  it('preserves exact lattice determinant across unimodular skewing and builds 12 cell edges', () => {
    const res = analyzeLattice3D(100, 0.5, [1, 0, 1], 0.72, null, 4);
    expect(res.points.length).toBe(729);
    expect(res.determinantBad).toBeCloseTo(res.determinantGood, 6);
    expect(res.orthogonalityDefectGood).toBeCloseTo(1, 5);
    expect(res.orthogonalityDefectBad).toBeGreaterThan(10);
    expect(getFundamentalParallelepipedEdges(res.badBasis).length).toBe(12);
  });

  it('recovers secret identically at zero noise even under skewed basis', () => {
    const zeroNoise = analyzeLattice3D(100, 0);
    expect(zeroNoise.goodRecoverySucceeded).toBe(true);
    expect(zeroNoise.badRecoverySucceeded).toBe(true);
  });

  it('runs 1,000-trial LWE Monte Carlo stress test showing private resilience vs public failure', () => {
    const mc = runLatticeMonteCarlo(100, 0.72, 1000);
    expect(mc.trials).toBe(1000);
    expect(mc.goodSuccessRate).toBe(1);
    expect(mc.badSuccessRate).toBeLessThan(0.3);
    expect(mc.meanBadError).toBeGreaterThan(2.0);
  });

  it('updates recovery dynamically for custom dragged target offsets', () => {
    const draggedFar = analyzeLattice3D(100, 0.72, [1, 0, 1], 0.72, [0.7, -0.7, 0.2]);
    expect(draggedFar.goodRecoverySucceeded).toBe(true);
    expect(draggedFar.badRecoverySucceeded).toBe(false);
    const draggedNearZero = analyzeLattice3D(100, 0.72, [1, 0, 1], 0.72, [0.05, 0.05, 0.05]);
    expect(draggedNearZero.badRecoverySucceeded).toBe(true);
  });

  it('exposes exact fractional and rounded Babai coordinates for educational inspection', () => {
    const res = analyzeLattice3D(100, 0.72);
    expect(res.goodRoundedCoords).toEqual([1, 0, 1]);
    expect(res.badRoundedCoords).not.toEqual([1, 0, 1]);
    expect(res.goodFractionalCoords[0]).toBeCloseTo(res.targetPoint[0] / 2, 5);
  });

  it('computes valid mod q LWE vector', () => {
    const kyber = computeToyKyberLWE(0.5);
    expect(kyber.publicB[0]).toBeGreaterThanOrEqual(0);
    expect(kyber.publicB[0]).toBeLessThan(kyber.q);
  });
});
