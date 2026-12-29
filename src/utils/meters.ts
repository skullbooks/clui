/** Levels in dB from -80 to 0 */
export interface Level {
  /** after processing, before fader and mute */
  pre: number;
  /** after fader and mute */
  post: number;
}

/** The level is the one of the louder side */
export interface Meter extends Level {
  /** left and right, or only one entry for a mono channel */
  sides: Level[];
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

const getLouder = (sides: Level[]): Level => ({
  pre: Math.max(...sides.map(side => side.pre)),
  post: Math.max(...sides.map(side => side.post)),
});

/** Master, sub groups and FX. All other stereo channels have one strip per side. */
export const hasStereoMeter = (channelId: string) => /^(m$|s\.|f\.)/.test(channelId);

/**
 * Read a VU2 message (without `VU2^`): the number of channels of each type, then a fixed number of bytes per channel.
 * IDs are the same as everywhere else, the two master sides are `m`.
 */
export function parseMeters(message: string): Record<string, Meter> {
  const bytes = Uint8Array.from(atob(message), char => char.charCodeAt(0));
  const meters: Record<string, Meter> = {};
  let offset = HEADER_LENGTH;

  const read = (type: string, count: number, length: number, pre: number[], post: number[]) => {
    for (let i = 0; i < count; i++, offset += length) {
      const level = (position: number) => toDB(bytes[offset + position] ?? 0);
      const sides = pre.map((position, side) => ({ pre: level(position), post: level(post[side]) }));
      const dynamics = bytes[offset + length - 1] ?? 0;
      meters[`${type}.${i}`] = { ...getLouder(sides), sides, reduction: toReduction(dynamics), gateOpen: dynamics > 127 };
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
    const sides = [...left.sides, ...right.sides];
    meters.m = {
      ...getLouder(sides),
      sides,
      reduction: Math.max(left.reduction, right.reduction),
      gateOpen: left.gateOpen,
    };
  }
  return meters;
}

/** Position on the meter scale from 0 to 1 */
export const toMeterPosition = (db: number) => Math.min(1, Math.max(0, (db + 60) / 60));

/**
 * Length of the gain reduction bar from 0 to 1. Full at 60 dB, because a high ratio with a low threshold reaches that. The
 * root gives the usual 3 to 10 dB enough space.
 */
export const toReductionPosition = (db: number) => Math.min(1, Math.sqrt(Math.max(0, db) / 60));
