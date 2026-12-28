import { ReactNode, useCallback } from 'react';
import { isMasterChannel, MasterBus, MasterChannel, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Fader from '../components/fader';
import { useMixerAction, useMixerState } from '../hooks/useMixerState';
import { useObservable } from '../hooks/useObservable';
import { getMuteState, getMuteToggle, MixerState } from '../utils/muteState';

/** ON button, level and fader of a channel, for the strip and the channel view */
function ChannelFader({ mixer, channelId, channel, children }: {
  mixer: SoundcraftUI,
  channelId: string,
  channel: MasterChannel | MasterBus,
  /** placed beside the fader */
  children?: ReactNode
}) {
  // the master bus has no mute
  const isMaster = !isMasterChannel(channel);
  const muteState = useMixerState(mixer, useCallback((state: MixerState) => getMuteState(state, channelId), [channelId]), 'on');
  const run = useMixerAction(mixer);
  const level = useObservable(channel.faderLevel$, 0);
  const levelDB = useObservable(channel.faderLevelDB$, -Infinity);
  const text = `${(levelDB === -Infinity) ? '-∞' : levelDB} dB`;

  return <>
    <Button lit={muteState !== 'on'} blink={muteState === 'indirect'} color='red' disabled={isMaster} onPress={() => run(state => getMuteToggle(state, channelId))}>ON</Button>
    <div className='channel-level'>{text}</div>
    <div className='fader-row'>
      <Fader label='Fader' text={text} value={level} onChange={value => channel.setFaderLevel(value)} />
      {children}
    </div>
  </>;
}

export default ChannelFader;
