import { MuteGroupId } from '../utils/muteState';

export enum FaderBlockType {
  primary,
  master,
  secondary
}

export enum FaderBankKnobMode {
  gain = 'gain',
  pan = 'pan'
}

/** Fixed structure of the fader view. What is on the faders is in the `Layout`. */
export interface UiConfig {
  readonly faderBlocks: {
    identifier: string,
    channelCount: number,
    type: FaderBlockType,
  }[]
}

export interface Bank {
  name: string,
  /** channel IDs from left to right, `null` is an empty slot */
  channels: (string|null)[],
  /** Number of the bank of the right block that is switched on together with this one. Only for user banks of the left block. */
  rightBank?: number
}

/** What a user key does */
export type UserKeyAction =
  | { type: 'none' }
  /** settings of the selected channel */
  | { type: 'copy' }
  | { type: 'paste' }
  | { type: 'mute', group: MuteGroupId }
  /** tap tempo, for all delays if `fx` is null */
  | { type: 'tap', fx: number | null }
  /** shows an FX with its settings in the channel view */
  | { type: 'fx', fx: number }
  /** sends on fader for a mix like `a.0` */
  | { type: 'sends', mix: string }
  | { type: 'snapshot', show: string, name: string };

/** Made by the user, stored in the browser */
export interface Layout {
  /** by the identifier of the fader block */
  banks: Record<string, Bank[]>,
  /** keys of the fader view, from top to bottom */
  userKeys: UserKeyAction[],
  /** keys of the channel view */
  channelKeys: UserKeyAction[]
}

/** Changes the function of the faders */
export type Mode =
  | { type: 'normal' }
  /** the faders control the mix of the selected AUX, FX, sub group or DCA. Without one they keep their function. */
  | { type: 'sends' }
  | { type: 'edit' };

/** The same in all linked windows */
export interface LinkedState {
  selectedChannel: string,
  /** The last selected channel that is not an FX, empty if there was none. `useLinkedState()` keeps it up to date. */
  lastChannel: string,
  mode: Mode,
  /** protected against accidental touches */
  isLocked: boolean
}

export interface AppState extends Omit<LinkedState, 'isLocked'> {
  selectChannel: (channelId: string) => void,
  /** Change the mode, and the selected channel if it is given */
  setMode: (mode: Mode, channelId?: string) => void,
  /** AUX, FX, sub group or DCA like `a.0` whose mix is on the faders */
  sendsMix: string | null,
  bankKnobMode: FaderBankKnobMode,
  changeBankKnobMode: (mode: FaderBankKnobMode) => void
}
