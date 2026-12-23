import { useEffect, useState } from 'react';
import { Button, Layout, ConfigProvider, theme, Menu, Space } from 'antd';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import './App.css';
import './clui.css';
import { openChannelWindow, useLinkedSelection } from './hooks/useLinkedSelection';
import { AppState, FaderBankKnobMode, FaderBlockType } from './interfaces/states';
import { mixerUiConfig, userUiConfig } from './statics/config';
import FaderBlock from './ui/faderBlock';
import SoloChannel from './ui/soloChannel';

declare global {
  /** for debugging in the browser console */
  interface Window { mixer: SoundcraftUI; }
}

const { Sider, Content } = Layout;

const mainMenuItems = [
  {
    key: 'fader',
    label: 'Fader',
    title: 'Switch View',
  },
  {
    key: 'channel',
    label: 'Channel',
    title: 'Switch View',
  },
];

const customKeys = Array.from({ length: mixerUiConfig.customKeysCount }, (_, i) => ({
  key: `${i + 1}`,
  // must be a string, antd shows no numbers in collapsed menus
  label: `${i + 1}`,
  title: userUiConfig.customKeys?.[i + 1]?.name ?? `Button ${i + 1}`,
}));

function App({mixer}: {mixer: SoundcraftUI}) {
  useEffect(() => {
    window.mixer = mixer;
    const subscription = mixer.status$.subscribe(status => console.log('Mixer Status:', status));
    mixer.connect();
    return () => subscription.unsubscribe();
  }, [mixer]);

  const [selectedChannel, selectChannel] = useLinkedSelection();
  const [bankKnobMode, changeBankKnobMode] = useState(FaderBankKnobMode.gain);
  const [darkMode, toggleDarkMode] = useState(false);
  const [selectedView, setView] = useState(() => (new URLSearchParams(window.location.search).get('view') === 'channel') ? 'channel' : 'fader');

  const applicationState: AppState = {
    selectedChannel,
    selectChannel,
    bankKnobMode,
    changeBankKnobMode,
    darkMode,
  };

  const onCustomKeyClicked = (key: string) => {
    console.log("DEBUG CustomKey", key);
  };

  const mainSidebar = <Sider key="mainSidebar" collapsed>
  <div 
    onClick={() => toggleDarkMode(!darkMode)} 
    style={{ height: 40, margin: 8, background: 'rgba(33, 33, 33, 1)', color: '#fff' }}
  >CL Ui<br/>{selectedChannel}</div>
  <div style={{ width: '100%', padding: '0 4px', textAlign: 'center', color: 'rgba(255,255,255,.5)', fontSize: 'smaller' }}>Views<br/>
  <Menu theme="dark" defaultSelectedKeys={[selectedView]} mode="inline" items={mainMenuItems} onSelect={({key}) => setView(key) } />
  <Button className='open-window' title='Open channel window' aria-label='Open channel window' onClick={openChannelWindow}>2nd</Button>
  </div>
  <div style={{ position: 'absolute', bottom: '50px', width: '100%', padding: '0 4px', textAlign: 'center', color: 'rgba(255,255,255,.5)', fontSize: 'smaller' }}>Custom Keys<br/>
    <Menu theme="dark" mode="inline" items={customKeys} onSelect={({key}) => onCustomKeyClicked(key) } />
  </div>
</Sider>

  // fader view: the main sidebar is placed left of the master block
  const faderBlocks = mixerUiConfig.faderBlocks.map(({ channelCount, bankCount, identifier, type }) =>
    <FaderBlock
      key={identifier}
      channelCount={channelCount}
      bankCount={bankCount}
      userFaderBlockConfig={userUiConfig.faderBlocks[identifier]}
      type={type}
      mixer={mixer}
      appState={applicationState}
    />
  );
  const hasMasterBlock = mixerUiConfig.faderBlocks.some(({ type }) => type === FaderBlockType.master);
  faderBlocks.splice(hasMasterBlock ? faderBlocks.length-1 : faderBlocks.length, 0, mainSidebar);

  return (
  <ConfigProvider
    theme={{
      algorithm: (darkMode) ? theme.darkAlgorithm : theme.defaultAlgorithm,
      token: {
        colorPrimary: '#666',
      },
    }}
  >
    <Layout style={{ minHeight: '100vh' }}>
      <Content>
      { selectedView === 'fader' ?
      <Space className='fader-section' style={{ display: 'flex', flex: 1, columnGap: 0 }}>
        {faderBlocks}
      </Space>
      :
      <Space className='solo-section' style={{ display: 'flex', flex: 1, columnGap: 0 }}>
        <SoloChannel key={selectedChannel} mixer={mixer} channelId={selectedChannel} />
        {mainSidebar}
      </Space>
      }
      </Content>
    </Layout>
  </ConfigProvider>
  );
}

export default App;
