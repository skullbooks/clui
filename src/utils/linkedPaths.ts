import { MixerState } from './muteState';

/** Belong to one side of a stereo link, everything else is the same on both */
const SINGLE_CHANNEL_VALUES = ['gain', 'phantom', 'stereo', 'invert', 'delay', 'src', 'scsrc', 'color', 'name', 'stereoIndex', 'mtkrec'];

/** Other side of a stereo link: `i.4` -> `i.5` */
function getPartner(state: MixerState, type: string, index: string): string | null {
  const side = state[`${type}.${index}.stereoIndex`];
  if (side !== 0 && side !== 1) return null;
  return `${type}.${Number(index) + (side === 0 ? 1 : -1)}`;
}

/**
 * All paths that must get the same value: the other side of a linked channel, of a linked AUX bus, and of the
 * master. The mixer does not do that, it is the job of the app. Same rules as in the Soundcraft app.
 */
export function getLinkedPaths(state: MixerState, path: string): string[] {
  const parts = path.split('.');
  const [type, index, name, bus] = parts;

  if (type === 'm') {
    // m.dyn.l.ratio, m.eq.peak.l.3
    const isLinked = state[`m.${parts[1]}.linked`] === 1 && parts.includes('l');
    return isLinked ? [path, parts.map(part => part === 'l' ? 'r' : part).join('.')] : [path];
  }
  if (!['i', 'l', 'p', 'f', 's', 'a'].includes(type) || SINGLE_CHANNEL_VALUES.includes(name)) return [path];

  const paths = [path];
  const partnerBus = (name === 'aux') ? getPartner(state, 'a', bus) : null;
  if (partnerBus) paths.push([type, index, 'aux', partnerBus.split('.')[1], ...parts.slice(4)].join('.'));

  const partner = (parts.at(-1) === 'pan') ? null : getPartner(state, type, index);
  if (partner) paths.push(...paths.map(linked => linked.replace(`${type}.${index}`, partner)));
  return paths;
}
