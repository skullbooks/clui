const range = (count: number, from = 0) => Array.from({ length: count }, (_, i) => from + i);

export interface PatchPoint {
  /** path of the target, or ID of the source */
  id: string;
  text: string;
  /** channel or bus whose name belongs to it */
  channelId?: string;
}

const leftRight = (index: number) => index % 2 ? 'R' : 'L';
const points = (type: string, numbers: number[]): PatchPoint[] => numbers.map(i => ({ id: `${type}.${i}`, text: `${i + 1}` }));

const HARDWARE = { title: 'Hardware', sources: [...points('hw', range(20)), ...range(2).map(i => ({ id: `li.${i}`, text: `Line ${leftRight(i)}` }))] };
const DAW = [
  { title: 'USB B 1-16', sources: points('ub', range(16)) },
  { title: 'USB B 17-32', sources: points('ub', range(16, 16)) },
];
const MASTERS = {
  title: 'Mixes',
  sources: [
    ...range(2).map(i => ({ id: `m.${i}`, text: `Main ${leftRight(i)}` })),
    ...range(10).map(i => ({ id: `a.${i}`, text: `AUX ${i + 1}`, channelId: `a.${i}` })),
    ...range(4).map(i => ({ id: `hp.${i}`, text: `HP ${Math.floor(i / 2) + 1}${leftRight(i)}` })),
  ],
};

/** The same choices as in the routing page of the Soundcraft app */
export const PATCHES: Record<'inputs' | 'outputs', { targets: PatchPoint[], groups: { title: string, sources: PatchPoint[] }[] }> = {
  inputs: {
    targets: [
      ...range(24).map(i => ({ id: `i.${i}.src`, text: `CH ${i + 1}`, channelId: `i.${i}` })),
      ...range(2).map(i => ({ id: `l.${i}.src`, text: `LINE ${leftRight(i)}`, channelId: `l.${i}` })),
    ],
    groups: [HARDWARE, { title: 'USB A', sources: points('ua', range(22)) }, ...DAW],
  },
  outputs: {
    targets: [
      ...range(2).map(i => ({ id: `hwoutm.${i}.src`, text: `Master ${leftRight(i)}` })),
      ...range(8).map(i => ({ id: `hwoutaux.${i}.src`, text: `AUX out ${i + 1}` })),
      ...range(4).map(i => ({ id: `hwouthp.${i}.src`, text: `Phones ${Math.floor(i / 2) + 1}${leftRight(i)}` })),
    ],
    groups: [MASTERS, HARDWARE, ...DAW],
  },
};

/** The multitrack recording has no connection to channels 21 to 24 */
export const isPatchPossible = (target: string, source: string) =>
  !(source.startsWith('ua.') && /^i\.2[0-3]\.src$/.test(target));
