import { describe, expect, it } from 'vitest';
import { runShorSimulation, findOrder } from './shor';
import { analyzeLattice3D, computeToyKyberLWE } from './lattice';

describe('Shor & QFT Engine', () => {
  it('finds exact order and factors N=15 with a=7', () => {
    const res = runShorSimulation(15, 7, 64);
    expect(res.truePeriod).toBe(4);
    expect(res.factors).toEqual([3, 5]);
    const totalProb = res.qftSpectrum.reduce((sum, pt) => sum + pt.probability, 0);
    expect(totalProb).toBeCloseTo(1, 5);
    expect(res.peakIndices.length).toBeGreaterThan(0);
  });

  it('finds exact order and factors N=21 with a=2', () => {
    expect(findOrder(2, 21)).toBe(6);
    const res = runShorSimulation(21, 2, 64);
    expect(res.factors).toEqual([3, 7]);
  });
});

describe('3D Lattice & LWE Engine', () => {
  it('preserves orthogonality defect = 1 for good basis and increases for skewed basis', () => {
    const clean = analyzeLattice3D(0, 0.2);
    const skewed = analyzeLattice3D(100, 0.8);
    expect(clean.orthogonalityDefectGood).toBeCloseTo(1, 5);
    expect(skewed.orthogonalityDefectBad).toBeGreaterThan(10);
  });

  it('demonstrates good basis recovers secret under moderate noise while skewed basis fails', () => {
    const res = analyzeLattice3D(100, 0.65);
    expect(res.goodRecoverySucceeded).toBe(true);
    expect(res.badRecoverySucceeded).toBe(false);
    expect(res.badRecoveryErrorDistance).toBeGreaterThan(0.5);
  });

  it('computes valid mod q LWE vector', () => {
    const kyber = computeToyKyberLWE(0.5);
    expect(kyber.publicB[0]).toBeGreaterThanOrEqual(0);
    expect(kyber.publicB[0]).toBeLessThan(kyber.q);
  });
});
