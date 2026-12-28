/** Levels in dB from -80 to 0 */
export interface Meter {
  /** after processing, before fader and mute */
  pre: number;
  /** after fader and mute */
  post: number;
  /** gain reduction of the compressor in dB, positive */
  reduction: number;
  /** also true if the gate is switched off */
  gateOpen: boolean;
}

const HEADER_LENGTH = 8;

/** 0 to 240 is -80 to 0 dB */
const toDB = (value: number) => Math.min(0, value / 240 * 80 - 80);

/** The highest bit is the gate, the others the inverted gain reduction (measured: 119 is no reduction) */
const toReduction = (value: number) => {
  const reduction = -toDB(((value & 127) << 1) | 1);
  return reduction < 0.5 ? 0 : reduction;
};

/**
 * Read a VU2 message (without `VU2^`): the number of channels of each type, then a fixed number of bytes per channel.
 * Stereo channels show the louder side. IDs are the same as everywhere else, the two master sides are `m`.
 */
export function parseMeters(message: string): Record<string, Meter> {
  const bytes = Uint8Array.from(atob(message), char => char.charCodeAt(0));
  const meters: Record<string, Meter> = {};
  let offset = HEADER_LENGTH;

  const read = (type: string, count: number, length: number, pre: number[], post: number[]) => {
    for (let i = 0; i < count; i++, offset += length) {
      const max = (positions: number[]) => toDB(Math.max(...positions.map(position => bytes[offset + position] ?? 0)));
      const dynamics = bytes[offset + length - 1] ?? 0;
      meters[`${type}.${i}`] = { pre: max(pre), post: max(post), reduction: toReduction(dynamics), gateOpen: dynamics > 127 };
    }
  };

  const [inputs, players, subs, fx, aux, masters, lines] = bytes;
  read('i', inputs, 6, [1], [2]);
  read('p', players, 6, [1], [2]);
  read('s', subs, 7, [0, 1], [2, 3]);
  read('f', fx, 7, [0, 1], [2, 3]);
  read('a', aux, 5, [0], [1]);
  read('m', masters, 5, [0], [1]);
  read('l', lines, 6, [1], [2]);

  const [left, right] = [meters['m.0'], meters['m.1']];
  if (left && right) {
    meters.m = {
      pre: Math.max(left.pre, right.pre),
      post: Math.max(left.post, right.post),
      reduction: Math.max(left.reduction, right.reduction),
      gateOpen: left.gateOpen,
    };
  }
  return meters;
}

/** Position on the meter scale from 0 to 1 */
export const toMeterPosition = (db: number) => Math.min(1, Math.max(0, (db + 60) / 60));
