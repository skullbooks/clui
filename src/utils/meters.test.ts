import { expect, test } from 'vitest';
import { hasStereoMeter, parseMeters, toMeterPosition, toReductionPosition } from './meters';

// recorded from a real Ui24R: input 1 with the noise of the open preamp
const RECORDED = [24, 2, 6, 4, 10, 2, 2, 0];

function build(channels: Record<number, number[]>) {
  const bytes = new Uint8Array(306);
  bytes.set(RECORDED);
  for (const [offset, values] of Object.entries(channels)) bytes.set(values, Number(offset));
  return parseMeters(btoa(String.fromCharCode(...bytes)));
}

test('finds every channel type at its position', () => {
  const meters = build({
    8: [34, 50, 28, 34, 50, 247], // i.0
    164: [60, 120, 60, 120, 0, 0, 119], // s.0
    206: [0, 60, 0, 240, 0, 0, 247], // f.0
    234: [120, 180, 0, 0, 247], // a.0
    284: [60, 120, 0, 0, 247, 0, 180, 0, 0, 247], // m.0 and m.1
    300: [0, 60, 0, 0, 0, 247], // l.1
  });
  expect(meters['i.0'].pre).toBeCloseTo(-63.3, 1);
  expect(meters['i.0']).toMatchObject({ reduction: 0, gateOpen: true });
  expect(meters['s.0']).toMatchObject({ pre: -40, post: -40, gateOpen: false });
  expect(meters['f.0']).toMatchObject({ pre: -60, post: 0 });
  expect(meters['a.0']).toMatchObject({ pre: -40, post: -20 });
  expect(meters.m).toMatchObject({ pre: -60, post: -20 });
  expect(meters['l.1'].pre).toBe(-60);
});

test('keeps left and right of stereo channels apart', () => {
  const meters = build({
    8: [0, 180, 120], // i.0
    164: [240, 180, 120, 60], // s.0: pre left, pre right, post left, post right
    206: [60, 120, 0, 240], // f.0
    284: [240, 120, 0, 0, 247, 180, 60, 0, 0, 247], // m.0 and m.1
  });
  expect(meters['i.0'].sides).toEqual([{ pre: -20, post: -40 }]);
  expect(meters['s.0'].sides).toEqual([{ pre: 0, post: -40 }, { pre: -20, post: -60 }]);
  expect(meters['f.0'].sides).toEqual([{ pre: -60, post: -80 }, { pre: -40, post: 0 }]);
  expect(meters.m.sides).toEqual([{ pre: 0, post: -40 }, { pre: -20, post: -60 }]);
  for (const [id, meter] of Object.entries(meters)) {
    if (!/^m\./.test(id)) expect([id, hasStereoMeter(id)]).toEqual([id, meter.sides.length === 2]);
  }
});

test('scale shows the upper 60 dB', () => {
  expect([-80, -60, -30, 0].map(toMeterPosition)).toEqual([0, 0, 0.5, 1]);
});

test('the gain reduction bar is only full at 60 dB, and shows small values well', () => {
  expect([0, 15, 60, 80].map(toReductionPosition)).toEqual([0, 0.5, 1, 1]);
  expect(toReductionPosition(3)).toBeGreaterThan(0.2);
  // the most that 16:1 can do
  expect(toReductionPosition(24)).toBeLessThan(0.65);
});
