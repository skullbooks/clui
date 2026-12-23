import { useEffect, useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import './clui.css';
import Button from './components/button';
import ButtonGroup from './components/buttonGroup';
import { openChannelWindow, useLinkedSelection } from './hooks/useLinkedSelection';
import { AppState, FaderBankKnobMode, FaderBlockType } from './interfaces/states';
import { mixerUiConfig, userUiConfig } from './statics/config';
import FaderBlock from './ui/faderBlock';
import SoloChannel from './ui/soloChannel';

declare global {
  /** for debugging in the browser console */
  interface Window { mixer: SoundcraftUI; }
}

type View = 'fader' | 'channel';

const views: { key: View, text: string }[] = [
  { key: 'fader', text: 'Faders' },
  { key: 'channel', text: 'Channel' },
];

const customKeys = Array.from({ length: mixerUiConfig.customKeysCount }, (_, i) => ({
  key: `${i + 1}`,
  text: `${i + 1}`,
  label: userUiConfig.customKeys?.[i + 1]?.name ?? `Custom key ${i + 1}`,
}));

function getInitialView(): View {
  return (new URLSearchParams(window.location.search).get('view') === 'channel') ? 'channel' : 'fader';
}

function App({mixer}: {mixer: SoundcraftUI}) {
  useEffect(() => {
    window.mixer = mixer;
    const subscription = mixer.status$.subscribe(status => console.log('Mixer Status:', status));
    mixer.connect();
    return () => subscription.unsubscribe();
  }, [mixer]);

  const [selectedChannel, selectChannel] = useLinkedSelection();
  const [bankKnobMode, changeBankKnobMode] = useState(FaderBankKnobMode.gain);
  const [view, setView] = useState(getInitialView);

  const appState: AppState = { selectedChannel, selectChannel, bankKnobMode, changeBankKnobMode };

  const onCustomKeyPressed = (key: string) => {
    console.log("DEBUG CustomKey", key);
  };

  const mainSidebar = (
    <aside key='mainSidebar' className='sidebar'>
      <div className='logo'>CL Ui</div>
      <ButtonGroup title='Views' items={views} value={view} onPress={setView} />
      <Button label='Open channel window' onPress={openChannelWindow}>2nd</Button>
      <div className='sidebar-space' />
      <ButtonGroup title='Custom Keys' items={customKeys} onPress={onCustomKeyPressed} />
    </aside>
  );

  if (view === 'channel') {
    return (
      <main className='app'>
        <SoloChannel key={selectedChannel} mixer={mixer} channelId={selectedChannel} />
        {mainSidebar}
      </main>
    );
  }

  // the main sidebar is placed left of the master block
  const faderBlocks = mixerUiConfig.faderBlocks.map(({ channelCount, bankCount, identifier, type }) =>
    <FaderBlock
      key={identifier}
      channelCount={channelCount}
      bankCount={bankCount}
      userFaderBlockConfig={userUiConfig.faderBlocks[identifier]}
      type={type}
      mixer={mixer}
      appState={appState}
    />
  );
  const hasMasterBlock = mixerUiConfig.faderBlocks.some(({ type }) => type === FaderBlockType.master);
  faderBlocks.splice(hasMasterBlock ? faderBlocks.length-1 : faderBlocks.length, 0, mainSidebar);

  return <main className='app'>{faderBlocks}</main>;
}

export default App;
