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

export interface UiConfig {
    readonly faderBlocks: {
        identifier: string,
        channelCount: number,
        bankCount: number,
        type: FaderBlockType,
    }[]
}

export interface UserUiConfig {
    faderBlocks: {
        [identifier: string]: {
            banks: {
                name?: string,
                channels: (string|null)[]
            }[]
        };
    },
    /** from top to bottom */
    userKeys: UserKeyAction[]
}

/** What a user key does */
export interface UserKeyAction {
    muteGroup: MuteGroupId
}

export interface AppState {
    selectedChannel: string,
    selectChannel: (channelId: string) => void,
    bankKnobMode: FaderBankKnobMode,
    changeBankKnobMode: (mode: FaderBankKnobMode) => void
}
