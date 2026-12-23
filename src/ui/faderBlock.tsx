import { useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import ButtonGroup from '../components/buttonGroup';
import { AppState, FaderBankKnobMode, FaderBlockType, UserUiConfig } from '../interfaces/states';
import { getChannelById, getHwChannelById } from '../utils/channelFinder';
import MixChannel from './mixChannel';

const knobModes = [
  { key: FaderBankKnobMode.gain, text: 'Gain' },
  { key: FaderBankKnobMode.pan, text: 'Pan' },
];

function FaderBlock({channelCount, mixer, appState, userFaderBlockConfig, bankCount, type}:{
  channelCount: number,
  bankCount: number,
  userFaderBlockConfig: UserUiConfig['faderBlocks'][string],
  type: FaderBlockType,
  mixer: SoundcraftUI,
  appState: AppState
}) {
  const { bankKnobMode, changeBankKnobMode } = appState;

  const [activeBank, setActiveBank] = useState('1');

  const bankItems = Array.from({ length: bankCount }, (_, i) => ({
    key: `${i + 1}`,
    text: `${i + 1}`,
    label: `Bank ${i + 1}`,
  }));

  const channelIds = userFaderBlockConfig.banks[Number(activeBank)-1].channels;

  const strips = Array.from({ length: channelCount }, (_, i) => {
    const channelId = channelIds[i];
    const channel = getChannelById(channelId, mixer);
    // empty slot: keep the space, but don't show controls
    if (!channelId || !channel) return <div key={`${i}-empty`} className='channel-strip' />;

    return <MixChannel
      key={`${i}-${channelId}`}
      mixer={mixer}
      channelId={channelId}
      channel={channel}
      hwChannel={getHwChannelById(channelId, mixer)}
      appState={appState}
    />;
  });

  return (
    <>
      <div className='fader-block' style={{ flexGrow: channelCount }}>{strips}</div>
      { userFaderBlockConfig.banks.length > 1 &&
      <aside className='sidebar'>
        {(type === FaderBlockType.primary) && <ButtonGroup title='Option' items={knobModes} value={bankKnobMode} onPress={changeBankKnobMode} />}
        <div className='sidebar-space' />
        <ButtonGroup title='Bank' items={bankItems} value={activeBank} onPress={setActiveBank} />
      </aside>
      }
    </>
  );
}

export default FaderBlock;
