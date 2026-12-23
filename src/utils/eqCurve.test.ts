import { expect, test } from 'vitest';
import { bellGainDB, highPassGainDB, lowPassGainDB } from './eqCurve';

test('bell reaches its gain at the center and does nothing far away', () => {
  expect(bellGainDB(1000, 1000, 1, 12)).toBeCloseTo(12);
  expect(bellGainDB(1000, 1000, 4, -8)).toBeCloseTo(-8);
  expect(bellGainDB(20, 5000, 2, 12)).toBeCloseTo(0, 1);
  expect(bellGainDB(500, 1000, 0.5, 12)).toBeGreaterThan(bellGainDB(500, 1000, 5, 12));
});

test('filters have -3 dB at the corner frequency and the given slope', () => {
  expect(highPassGainDB(100, 100, 24)).toBeCloseTo(-3.01, 1);
  expect(lowPassGainDB(5000, 5000, 12)).toBeCloseTo(-3.01, 1);
  expect(highPassGainDB(20, 1000, 12) - highPassGainDB(40, 1000, 12)).toBeCloseTo(-12, 0);
  expect(lowPassGainDB(16000, 1000, 36) - lowPassGainDB(8000, 1000, 36)).toBeCloseTo(-36, 0);
});
