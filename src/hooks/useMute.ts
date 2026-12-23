import { useMemo } from 'react';
import { distinctUntilChanged, map, take } from 'rxjs';
import { MasterChannel, SoundcraftUI } from 'soundcraft-ui-connection';
import { getLinkedChannelIds, getMuteState, MuteState } from '../utils/muteState';
import { useObservable } from './useObservable';

/** Mute state of a channel including mute groups and VCAs. Without a channel it is always `on`. */
export function useMute(mixer: SoundcraftUI, channelId: string, channel: MasterChannel | null): [MuteState, () => void] {
  const muteState$ = useMemo(
    () => channel && mixer.store.state$.pipe(map(state => getMuteState(state, channelId)), distinctUntilChanged()),
    [mixer, channelId, channel]
  );
  const muteState = useObservable<MuteState>(muteState$, 'on');

  /** Only changes the mute of the channel itself, never the mute group or VCA */
  const toggleMute = () => {
    channel?.setMute(muteState !== 'muted');
    if (muteState !== 'on') return;

    // forceunmute would override the new mute
    mixer.store.state$.pipe(take(1)).subscribe(state =>
      getLinkedChannelIds(state, channelId)
        .filter(id => state[`${id}.forceunmute`])
        .forEach(id => mixer.conn.setd(`${id}.forceunmute`, 0))
    );
  };

  return [muteState, toggleMute];
}
