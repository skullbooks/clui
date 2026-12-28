import { useCallback } from 'react';
import { HwChannel, isMasterChannel, MasterBus, MasterChannel, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Fader from '../components/fader';
import Knob from '../components/knob';
import { useMixerAction, useMixerState } from '../hooks/useMixerState';
import { useObservable } from '../hooks/useObservable';
import { AppState, FaderBankKnobMode } from '../interfaces/states';
import { channelColors } from '../statics/channelColors';
import { getMuteState, getMuteToggle, getSoloToggle, MixerState } from '../utils/muteState';
import GainKnob from './gainKnob';
import VuMeter from './vuMeter';

function PanKnob({ channel }: { channel: MasterChannel | MasterBus }) {
  const pan = useObservable(channel.pan$, 0.5);
  const percent = Math.round((pan - 0.5) * 100);
  const text = (percent === 0) ? 'C' : `${percent < 0 ? 'L' : 'R'} ${Math.abs(percent)}`;
  return <Knob small label='Pan' text={text} value={pan} leds='center' resetValue={0.5} onChange={value => channel.setPan(value)} />;
}

function MixChannel({mixer, channelId, channel, hwChannel, appState}: {
  mixer: SoundcraftUI,
  channelId: string,
  channel: MasterChannel | MasterBus,
  hwChannel: HwChannel | null,
  appState: AppState
}) {
  const { selectedChannel, selectChannel, bankKnobMode } = appState;

  const channelNumber = (channelId === 'm') ? 'M' : Number(channelId.split('.')[1])+1;
  // the master bus has no mute and solo
  const isMaster = !isMasterChannel(channel);

  const channelName = useObservable(channel.name$, `${channelNumber}`);
  const muteState = useMixerState(mixer, useCallback((state: MixerState) => getMuteState(state, channelId), [channelId]), 'on');
  const isSolo = useMixerState(mixer, useCallback((state: MixerState) => !!state[`${channelId}.solo`], [channelId]), false);
  const color = useMixerState(mixer, useCallback((state: MixerState) => Number(state[`${channelId}.color`] ?? 0), [channelId]), 0);
  const run = useMixerAction(mixer);
  const faderLevel = useObservable(channel.faderLevel$, 0);
  const faderLevelDB = useObservable(channel.faderLevelDB$, -Infinity);
  const levelText = `${(faderLevelDB === -Infinity) ? '-∞' : faderLevelDB} dB`;

  return (
    <div className='channel-strip' data-channel={channelId}>
      {(bankKnobMode === FaderBankKnobMode.pan) ? <PanKnob channel={channel} /> : <GainKnob small hwChannel={hwChannel} />}
      <Button lit={selectedChannel === channelId} color='teal' onPress={() => selectChannel(channelId)}>SEL</Button>
      <Button lit={isSolo} color='yellow' disabled={isMaster} onPress={() => run(state => getSoloToggle(state, channelId))}>CUE</Button>
      <div className='channel-label' style={{ borderBottomColor: channelColors[color] }}><span>CH {channelNumber}</span>{channelName}</div>
      <Button lit={muteState !== 'on'} blink={muteState === 'indirect'} color='red' disabled={isMaster} onPress={() => run(state => getMuteToggle(state, channelId))}>ON</Button>
      <div className='channel-level'>{levelText}</div>
      <div className='fader-row'>
        <Fader label='Fader' text={levelText} value={faderLevel} onChange={value => channel.setFaderLevel(value)} />
        {!channelId.startsWith('v.') && <VuMeter mixer={mixer} channelId={channelId} />}
      </div>
    </div>
  );
}

export default MixChannel;
