import { readText, writeText } from './storage';

const MIXER_ADDRESS = 'clui.mixerAddress';

/** Address from the settings of this browser, or the default of the build. Empty if there is none. */
export const getMixerAddress = (): string => readText(MIXER_ADDRESS) || import.meta.env.VITE_MIXER_IP || '';

/** Host (and port) of an address. People copy the address of the Soundcraft app from the browser. */
export const toHost = (address: string) => address.trim().replace(/^\w+:\/\//, '').replace(/\/.*$/, '');

export const saveMixerAddress = (address: string) => writeText(MIXER_ADDRESS, toHost(address) || null);

/** Mixers that this browser was connected to, the last one first */
export const MIXERS_KEY = 'clui.mixers';

export interface KnownMixer { address: string, name: string }

export function parseMixers(text: string | null): KnownMixer[] {
  try {
    const mixers: unknown = JSON.parse(text ?? '[]');
    if (!Array.isArray(mixers)) return [];
    return mixers
      .filter(mixer => typeof mixer?.address === 'string' && mixer.address)
      .map(({ address, name }) => ({ address, name: typeof name === 'string' ? name : '' }));
  } catch {
    return [];
  }
}

const getMixers = () => parseMixers(readText(MIXERS_KEY));
const write = (mixers: KnownMixer[]) => writeText(MIXERS_KEY, JSON.stringify(mixers));

/** Called after each successful connection */
export function rememberMixer(address: string) {
  const mixers = getMixers();
  if (mixers[0]?.address === address) return;
  const known = mixers.find(mixer => mixer.address === address);
  write([known ?? { address, name: '' }, ...mixers.filter(mixer => mixer !== known)]);
}

export const renameMixer = (address: string, name: string) =>
  write(getMixers().map(mixer => mixer.address === address ? { address, name } : mixer));

export const forgetMixer = (address: string) => write(getMixers().filter(mixer => mixer.address !== address));

/** Name with the address, or only the address without a name */
export function formatMixer(address: string): string {
  const name = getMixers().find(mixer => mixer.address === address)?.name;
  return name ? `${name} (${address})` : address;
}
