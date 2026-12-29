import { Bank, FaderBlockType, Layout, UiConfig } from '../interfaces/states';

export const LEFT_BLOCK = 'leftBlock';
export const RIGHT_BLOCK = 'centerBlock';
/** Number of the first bank for the user, the ones before have the channels of the mixer */
export const FIRST_USER_BANK = 4;

export const mixerUiConfig: UiConfig = {
    faderBlocks: [
        { identifier: LEFT_BLOCK, channelCount: 8, type: FaderBlockType.secondary },
        { identifier: RIGHT_BLOCK, channelCount: 8, type: FaderBlockType.primary },
        { identifier: 'masterBlock', channelCount: 1, type: FaderBlockType.master },
    ]
};

const range = (type: string, from: number, count: number) => Array.from({ length: count }, (_, i) => `${type}.${from + i}`);

/** Missing slots are filled up with empty ones */
const bank = (name: string, channels: (string | null)[], count = 8): Bank =>
    ({ name, channels: Array.from({ length: count }, (_, i) => channels[i] ?? null) });

/** Empty banks for the user */
const userBanks = Array.from({ length: 4 }, (_, i) => bank(`User ${i + 1}`, []));

export const defaultLayout: Layout = {
    banks: {
        leftBlock: [
            bank('1-8', range('i', 0, 8)),
            bank('9-16', range('i', 8, 8)),
            bank('17-24', range('i', 16, 8)),
            bank('Line', ['l.0', 'l.1', 'p.0', 'p.1']),
            ...userBanks,
        ],
        centerBlock: [
            bank('AUX', range('a', 0, 8)),
            bank('AUX / FX', ['a.8', 'a.9', null, null, ...range('f', 0, 4)]),
            bank('Sub', range('s', 0, 6)),
            bank('DCA', range('v', 0, 6)),
            ...userBanks,
        ],
        masterBlock: [bank('Master', ['m'], 1)],
    },
    userKeys: [
        ...([0, 1, 2, 3, 4, 5, 'all'] as const).map(group => ({ type: 'mute' as const, group })),
        { type: 'tap', fx: null },
    ],
    channelKeys: [
        // for copy and paste, see docs/PLAN.md
        { type: 'none' },
        { type: 'none' },
        { type: 'fx', fx: null },
        ...([0, 1, 2, 'all'] as const).map(group => ({ type: 'mute' as const, group })),
        { type: 'tap', fx: null },
    ],
};
