import { HwChannel, MasterBus, MasterChannel, SoundcraftUI } from 'soundcraft-ui-connection';

/** Channel types that have a parametric EQ. `channel.eq` throws on all others. */
const EQ_CHANNEL_TYPES = ['i', 'l', 'p', 'f', 's'];

/**
 * Get the channel for an ID like `i.0` (first input) or `m` (master fader).
 * IDs are zero-based like in the mixer protocol, the library counts from 1.
 * Returns `null` for empty slots and unknown IDs.
 */
export function getChannelById(channelId: string | null | undefined, mixer: SoundcraftUI): MasterChannel | MasterBus | null {
    if (!channelId) return null;
    const [type, index] = channelId.split('.');
    const channelNumber = Number(index) + 1;

    switch (type) {
      case 'i':
        return mixer.master.input(channelNumber);
      case 'a':
        return mixer.master.aux(channelNumber);
      case 'f':
        return mixer.master.fx(channelNumber);
      case 'l':
        return mixer.master.line(channelNumber);
      case 'p':
        return mixer.master.player(channelNumber);
      case 's':
        return mixer.master.sub(channelNumber);
      case 'v':
        return mixer.master.vca(channelNumber);
      case 'm':
        return mixer.master;
      default:
        return null;
    }
}

/** Get the preamp (gain, phantom power) of an input channel, `null` for all other channels */
export function getHwChannelById(channelId: string | null | undefined, mixer: SoundcraftUI): HwChannel | null {
    if (!channelId) return null;
    const [type, index] = channelId.split('.');
    return (type === 'i') ? mixer.hw(Number(index) + 1) : null;
}

/** Get the parametric EQ of a channel, `null` if the channel has none */
export function getEqById(channelId: string | null | undefined, mixer: SoundcraftUI) {
    const channel = getChannelById(channelId, mixer);
    if (!channelId || !channel || !('eq' in channel)) return null;
    return EQ_CHANNEL_TYPES.includes(channelId.split('.')[0]) ? channel.eq : null;
}
