const MIXER_ADDRESS = 'clui.mixerAddress';

/** Address from the settings of this browser, or the default of the build */
export const getMixerAddress = (): string =>
  localStorage.getItem(MIXER_ADDRESS) || import.meta.env.VITE_MIXER_IP;

export function saveMixerAddress(address: string) {
  // people copy the address of the Soundcraft app from the browser
  const host = address.trim().replace(/^\w+:\/\//, '').replace(/\/.*$/, '');
  if (host) localStorage.setItem(MIXER_ADDRESS, host);
  else localStorage.removeItem(MIXER_ADDRESS);
}
