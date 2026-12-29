export interface ChannelFeatures {
  /** Input from a socket, with preamp, colour and polarity */
  isInput?: boolean;
  pan?: boolean;
  /** Can be linked with the next channel to a stereo pair */
  stereoLink?: boolean;
  /** Longest delay in seconds */
  maxDelay?: number;
  gate?: boolean;
  deEsser?: boolean;
  eq?: 'parametric' | 'graphic';
  auxSends?: boolean;
  fxSends?: boolean;
  dca?: boolean;
  subGroup?: boolean;
  muteGroups?: boolean;
  /** Path of the compressor values */
  compressor?: 'dyn' | 'dyn.l';
}

const processing = { pan: true, gate: true, eq: 'parametric', compressor: 'dyn', muteGroups: true } as const;

/** What the mixer has for each channel type, taken from the values it sends */
const FEATURES: Record<string, ChannelFeatures> = {
  i: { ...processing, stereoLink: true, isInput: true, deEsser: true, maxDelay: 0.25, auxSends: true, fxSends: true, dca: true, subGroup: true },
  l: { ...processing, stereoLink: true, isInput: true, maxDelay: 0.25, auxSends: true, fxSends: true, dca: true, subGroup: true },
  p: { ...processing, stereoLink: true, auxSends: true, fxSends: true, dca: true, subGroup: true },
  f: { ...processing, auxSends: true, dca: true, subGroup: true },
  s: { ...processing, fxSends: true },
  a: { ...processing, stereoLink: true, eq: 'graphic', maxDelay: 0.5, dca: true },
  v: { muteGroups: true },
  m: { eq: 'graphic', compressor: 'dyn.l' },
};

export const getChannelFeatures = (channelId: string): ChannelFeatures => FEATURES[channelId.split('.')[0]] ?? {};

export const AUX_COUNT = 10;
export const FX_COUNT = 4;
/** Number of DCAs, sub groups and mute groups */
export const GROUP_COUNT = 6;
