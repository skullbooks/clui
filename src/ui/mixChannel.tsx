import { Space, Slider, Button, theme } from 'antd';
import { Knob } from 'primereact/knob';
import { CSSProperties } from 'react';
import { HwChannel, isMasterChannel, MasterBus, MasterChannel, SoundcraftUI } from 'soundcraft-ui-connection';
import { useMute } from '../hooks/useMute';
import { useObservable } from '../hooks/useObservable';
import { AppState, FaderBankKnobMode } from '../interfaces/states';

function MixChannel({mixer, channelId, channel, hwChannel, appState, style}: {
  mixer: SoundcraftUI,
  channelId: string,
  channel: MasterChannel | MasterBus,
  hwChannel: HwChannel | null,
  appState: AppState,
  style?: CSSProperties
}) {
  const { selectedChannel, selectChannel, bankKnobMode } = appState;
  const { token } = theme.useToken();

  const channelNumber = (channelId === 'm') ? 'M' : Number(channelId.split('.')[1])+1;
  // the master bus has no mute
  const mutableChannel = isMasterChannel(channel) ? channel : null;

  const channelName = useObservable(channel.name$, `${channelNumber}`);
  const [muteState, toggleMute] = useMute(mixer, channelId, mutableChannel);
  const faderLevel = useObservable(channel.faderLevel$, 0);
  const faderLevelDB = useObservable(channel.faderLevelDB$, -Infinity);
  const gain = useObservable(hwChannel?.gain$, 0) * 100;
  const gainDB = useObservable(hwChannel?.gainDB$, 0);
  const pan = (useObservable(channel.pan$, 0.5) - 0.5) * 100;

  const knobConfig = (bankKnobMode === FaderBankKnobMode.pan) ? {
    min: -50,
    max: 50,
    value: pan,
    label: (pan < 0) ? `L ${Math.round(pan)*-1}` : (pan === 0) ? 'C' : `R ${Math.round(pan)}`,
    disabled: false
  } : {
    min: 0,
    max: 100,
    value: gain,
    label: (hwChannel) ? `${gainDB}` : '-',
    disabled: !hwChannel
  }

  const onKnobChange = (value: number) => {
    if (bankKnobMode === FaderBankKnobMode.pan) channel.setPan((value/100)+0.5);
    else hwChannel?.setGain(value/100);
  }

  return (
<Space className='channel-strip' orientation="vertical" style={style}>
  <div style={{ height: '60px', lineHeight: '60px', paddingTop: '5px' }}>
    <Knob value={knobConfig.value} valueTemplate={knobConfig.label} size={60} min={knobConfig.min} max={knobConfig.max} disabled={knobConfig.disabled}
    valueColor={token.colorPrimary} rangeColor={token.colorFillContentHover} textColor={token.colorTextDescription} strokeWidth={20}
    onChange={e => onKnobChange(e.value)} />
  </div>
  <Button className={channelId+"-selectBtn"} onClick={() => selectChannel(channelId)} type={(selectedChannel === channelId) ? 'primary' : 'default'}>SEL</Button>
  <div className='channel-label' style={{ background: `${token.colorInfoBg}`, borderColor: `${token.colorInfoBorder}`, color: `${token.colorInfoText}`}}><span>CH {channelNumber}</span><br/>{channelName}</div>
  <Button className={channelId+"-muteBtn"+(muteState === 'indirect' ? ' mute-indirect' : '')} onClick={toggleMute} danger disabled={!mutableChannel} type={(muteState === 'on') ? 'default' : 'primary'} >ON</Button>
  <div style={{ fontSize: 'smaller', color: token.colorTextDescription }}>{(faderLevelDB === -Infinity) ? '-∞' : faderLevelDB} dB</div>
  <Slider
    className={channelId+"-channelFader channel-fader"}
    vertical 
    value={faderLevel*100}
    onChange={(value: number) => channel.setFaderLevel(value/100)}
    tooltip={{open: false}}
    min={0} 
    max={100}
    marks={{
      0: '-∞',
      76.5: '0 dB',
      100: '10 dB',

    }}
    step={0.0001}
  />
</Space>
  );
}

export default MixChannel;
