import { describe, expect, it } from 'vitest';
import {
  SHOR_PRESETS,
  continuedFractionDenominators,
  findOrder,
  runShorSimulation,
  sampleQftShot,
} from './shor';
import { analyzeLattice3D, computeToyKyberLWE } from './lattice';

describe('Shor & QFT Engine', () => {
  it('retains all 64 QFT states and exact peak positions for N=21, a=2', () => {
    const res = runShorSimulation(21, 2, 64);
    expect(res.qftSpectrum.length).toBe(64);
    expect(res.truePeriod).toBe(6);
    expect(res.peakIndices).toEqual([11, 21, 32, 43, 53]);
    expect(res.factors).toEqual([3, 7]);
    const totalProb = res.qftSpectrum.reduce((sum, pt) => sum + pt.probability, 0);
    expect(totalProb).toBeCloseTo(1, 5);
  });

  it('recovers period and factors via QFT sampling and continued fractions', () => {
    const sim = runShorSimulation(21, 2, 64);
    const peakIndexProbSum = sim.qftSpectrum
      .slice(0, 11)
      .reduce((acc, p) => acc + p.probability, 0);
    // Force sampling right into peak k = 11
    const shot = sampleQftShot(sim, peakIndexProbSum + 0.01);
    expect(shot.measuredK).toBe(11);
    expect(continuedFractionDenominators(11, 64, 21)).toContain(6);
    expect(shot.recoveredPeriod).toBe(6);
    expect(shot.factors).toEqual([3, 7]);
    expect(shot.status).toBe('SUCCESS');
  });

  it('rejects odd periods cleanly', () => {
    // N=21, a=4 -> 4^1=4, 4^2=16, 4^3=64≡1 (mod 21), period r=3 (odd)
    expect(findOrder(4, 21)).toBe(3);
    const res = runShorSimulation(21, 4, 64);
    expect(res.factors).toBeNull();
    expect(res.failureReason).toMatch(/odd/i);
  });

  it('rejects trivial a^(r/2) ≡ -1 (mod N) cases', () => {
    // N=15, a=14 -> 14^1 ≡ -1 (mod 15), r=2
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

  it('factors every default SHOR_PRESETS configuration cleanly', () => {
    for (const preset of SHOR_PRESETS) {
      const res = runShorSimulation(preset.N, preset.defaultBase, 64);
      expect(res.factors).not.toBeNull();
      expect(res.factors![0] * res.factors![1]).toBe(preset.N);
    }
  });
});

describe('3D Lattice & LWE Engine', () => {
  it('preserves exact lattice determinant across unimodular skewing', () => {
    const res = analyzeLattice3D(100, 0.5);
    expect(res.determinantBad).toBeCloseTo(res.determinantGood, 6);
    expect(res.orthogonalityDefectGood).toBeCloseTo(1, 5);
    expect(res.orthogonalityDefectBad).toBeGreaterThan(10);
  });

  it('recovers secret identically at zero noise even under skewed basis', () => {
    const zeroNoise = analyzeLattice3D(100, 0);
    expect(zeroNoise.goodRecoverySucceeded).toBe(true);
    expect(zeroNoise.badRecoverySucceeded).toBe(true);
  });

  it('breaks skewed public rounding under moderate LWE noise while good basis succeeds', () => {
    const res = analyzeLattice3D(100, 0.72);
    expect(res.goodRecoverySucceeded).toBe(true);
    expect(res.badRecoverySucceeded).toBe(false);
    expect(res.badRecoveryErrorDistance).toBeGreaterThan(1.5);
  });

  it('updates recovery dynamically for custom dragged target offsets', () => {
    const draggedFar = analyzeLattice3D(100, 0.72, [1, 0, 1], 0.72, [0.7, -0.7, 0.2]);
    expect(draggedFar.goodRecoverySucceeded).toBe(true);
    expect(draggedFar.badRecoverySucceeded).toBe(false);
    const draggedNearZero = analyzeLattice3D(100, 0.72, [1, 0, 1], 0.72, [0.05, 0.05, 0.05]);
    expect(draggedNearZero.badRecoverySucceeded).toBe(true);
  });

  it('computes valid mod q LWE vector', () => {
    const kyber = computeToyKyberLWE(0.5);
    expect(kyber.publicB[0]).toBeGreaterThanOrEqual(0);
    expect(kyber.publicB[0]).toBeLessThan(kyber.q);
  });
});
