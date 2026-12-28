import { Group } from '../utils/groups';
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
    channels: (string|null)[]
}

/** What a user key does */
export type UserKeyAction =
    | { type: 'none' }
    | { type: 'mute', group: MuteGroupId }
    /** tap tempo, for all delays if `fx` is null */
    | { type: 'tap', fx: number | null }
    /** sends on fader for a mix like `a.0` */
    | { type: 'sends', mix: string }
    | { type: 'snapshot', show: string, name: string };

/** Made by the user, stored in the browser */
export interface Layout {
    /** by the identifier of the fader block */
    banks: Record<string, Bank[]>,
    /** from top to bottom */
    userKeys: UserKeyAction[]
}

/** Changes the function of the faders or of the SEL buttons */
export type Mode =
    | { type: 'normal' }
    /** `mix` is null until the user selects one */
    | { type: 'sends', mix: string | null }
    | { type: 'assign', group: Group }
    | { type: 'edit' };

/** The same in all linked windows */
export interface LinkedState {
    selectedChannel: string,
    mode: Mode,
    /** protected against accidental touches */
    isLocked: boolean
}

export interface AppState extends Omit<LinkedState, 'isLocked'> {
    selectChannel: (channelId: string) => void,
    setMode: (mode: Mode) => void,
    bankKnobMode: FaderBankKnobMode,
    changeBankKnobMode: (mode: FaderBankKnobMode) => void
}
