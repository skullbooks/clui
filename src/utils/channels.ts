/** Number of channels per type of an Ui24R, in the order of the channel picker and the < > buttons */
const COUNTS: [type: string, count: number][] = [['i', 24], ['l', 2], ['p', 2], ['f', 4], ['s', 6], ['a', 10], ['v', 6]];

export const ALL_CHANNELS: readonly string[] = [
  ...COUNTS.flatMap(([type, count]) => Array.from({ length: count }, (_, i) => `${type}.${i}`)),
  'm',
];

/** The channel before (-1) or after (1) another one, undefined at the end of the list */
export const getNeighbour = (channelId: string, step: 1 | -1): string | undefined => ALL_CHANNELS[ALL_CHANNELS.indexOf(channelId) + step];

const TYPE_NAMES: Record<string, string> = { i: 'CH', f: 'FX', s: 'SUB', a: 'AUX', v: 'DCA' };

/** Short name with the number, e.g. `CH 1` or `AUX 3` */
export function formatChannelId(channelId: string): string {
  if (channelId === 'm') return 'MASTER';
  const [type, index] = channelId.split('.');
  if (type === 'l' || type === 'p') return `${type === 'l' ? 'LINE' : 'PLAYER'} ${index === '0' ? 'L' : 'R'}`;
  return `${TYPE_NAMES[type]} ${Number(index) + 1}`;
}

/** All mixes for sends on fader */
export const ALL_MIXES = ALL_CHANNELS.filter(id => /^[af]\./.test(id)).sort();
