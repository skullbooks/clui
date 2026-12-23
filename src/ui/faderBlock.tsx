import { Layout, Space, Menu } from 'antd';
import { useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { AppState, FaderBankKnobMode, FaderBlockType, UserUiConfig } from '../interfaces/states';
import { getChannelById, getHwChannelById } from '../utils/channelFinder';
import MixChannel from './mixChannel';

const { Sider } = Layout;

const optionItems = [
  {
    key: FaderBankKnobMode.gain,
    label: 'Gain',
    title: 'Gain',
  },
  {
    key: FaderBankKnobMode.pan,
    label: 'Pan',
    title: 'Pan',
  },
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
    label: `${i + 1}`,
    title: `Bank ${i + 1}`,
  }));

  const channelIds = userFaderBlockConfig.banks[Number(activeBank)-1].channels;

  const faderItems = Array.from({ length: channelCount }, (_, i) => {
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
      style={{ flex: 1, padding: '10px 0' }}
    />;
  });

  const flexClass = (userFaderBlockConfig.banks.length > 1) ? `flex-${channelCount}` : `flex-${channelCount-1}`;

  return (
    <div className={flexClass} style={{ width: '-webkit-fill-available', display: 'flex', overflowX: 'auto', minHeight: '100vh' }}>
      <Space className='fader-list' style={{ display: 'flex', flex: `${channelCount}`, overflowX: 'auto', columnGap: 0 }}>
          {faderItems}
      </Space>
      { userFaderBlockConfig.banks.length > 1 &&
      <Sider collapsed style={{ flex: 1 }}>
        {(type === FaderBlockType.primary) && <div style={{ textAlign: 'center', color: 'rgba(255,255,255,.5)', fontSize: 'smaller', padding: '0 4px', marginTop: '5px' }}>Option<br/><Menu theme="dark" defaultSelectedKeys={[bankKnobMode]} mode="inline" items={optionItems} onSelect={({key}) => changeBankKnobMode((key === 'pan') ? FaderBankKnobMode.pan : FaderBankKnobMode.gain)} /></div>}
        <div style={{ position: 'absolute', bottom: '50px', width: '100%', padding: '0 4px', textAlign: 'center', color: 'rgba(255,255,255,.5)', fontSize: 'smaller' }}>Bank<br/>
        <Menu defaultSelectedKeys={[activeBank]} theme="dark" mode="inline" items={bankItems} onSelect={({key}) => setActiveBank(key) } />
        </div>
      </Sider>
      }
    </div>
  );
}

export default FaderBlock;
