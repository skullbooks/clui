import { ReactNode, useCallback } from 'react';
import { faderValueToDB, isMasterChannel, MasterBus, MasterChannel, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Fader from '../components/fader';
import { useMixerAction, useMixerState } from '../hooks/useMixerState';
import { useObservable } from '../hooks/useObservable';
import { useParam, useSwitch } from '../hooks/useParam';
import { getMuteState, getMuteToggle, MixerState, MuteState } from '../utils/muteState';
import { getSendMuteState } from '../utils/sends';

function FaderControls({ label, muteState, isMuteDisabled, onMute, level, levelDB, onChange, children }: {
  label: string,
  muteState: MuteState,
  isMuteDisabled?: boolean,
  onMute: () => void,
  level: number,
  levelDB: number,
  onChange: (level: number) => void,
  children?: ReactNode
}) {
  const text = `${(levelDB === -Infinity) ? '-∞' : levelDB} dB`;

  return <>
    <Button lit={muteState !== 'on'} blink={muteState === 'indirect'} color='red' disabled={isMuteDisabled} onPress={onMute}>ON</Button>
    <div className='channel-level'>{text}</div>
    <div className='fader-row'>
      <Fader label={label} text={text} value={level} onChange={onChange} />
      {children}
    </div>
  </>;
}

/** ON button, level and fader of a channel, for the strip and the channel view */
function ChannelFader({ mixer, channelId, channel, children }: {
  mixer: SoundcraftUI,
  channelId: string,
  channel: MasterChannel | MasterBus,
  /** placed beside the fader */
  children?: ReactNode
}) {
  const muteState = useMixerState(mixer, useCallback((state: MixerState) => getMuteState(state, channelId), [channelId]), 'on');
  const run = useMixerAction(mixer);
  const level = useObservable(channel.faderLevel$, 0);
  const levelDB = useObservable(channel.faderLevelDB$, -Infinity);

  return <FaderControls label='Fader' muteState={muteState}
    // the master bus has no mute
    isMuteDisabled={!isMasterChannel(channel)}
    onMute={() => run(state => getMuteToggle(state, channelId))}
    level={level} levelDB={levelDB} onChange={value => channel.setFaderLevel(value)}>{children}</FaderControls>;
}

/** Sends on fader: the same controls for the send of a channel to a mix, e.g. `i.0.aux.2` */
export function SendFader({ mixer, channelId, sendPath, children }: {
  mixer: SoundcraftUI,
  channelId: string,
  sendPath: string,
  children?: ReactNode
}) {
  const [level, setLevel] = useParam(mixer, `${sendPath}.value`, 0);
  const [, toggleMute] = useSwitch(mixer, `${sendPath}.mute`);
  const muteState = useMixerState(mixer, useCallback((state: MixerState) => getSendMuteState(state, channelId, sendPath), [channelId, sendPath]), 'on');

  return <FaderControls label='Send' muteState={muteState} onMute={toggleMute}
    level={level} levelDB={Math.round(faderValueToDB(level) * 10) / 10} onChange={setLevel}>{children}</FaderControls>;
}

export default ChannelFader;
