import { useEffect, useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import './clui.css';
import Button from './components/button';
import ButtonGroup from './components/buttonGroup';
import { useConnection } from './hooks/useConnection';
import { openChannelWindow, useLinkedSelection } from './hooks/useLinkedSelection';
import { AppState, FaderBankKnobMode, FaderBlockType } from './interfaces/states';
import { mixerUiConfig, userUiConfig } from './statics/config';
import ChannelView from './ui/channel/channelView';
import { useFollowingSpectrum } from './ui/channel/spectrum';
import ConnectionOverlay from './ui/connectionOverlay';
import FaderBlock from './ui/faderBlock';
import UserKey from './ui/userKey';

declare global {
  /** for debugging in the browser console */
  interface Window { mixer: SoundcraftUI; }
}

type View = 'fader' | 'channel';

const views: { key: View, text: string }[] = [
  { key: 'fader', text: 'Faders' },
  { key: 'channel', text: 'Channel' },
];

function getInitialView(): View {
  return (new URLSearchParams(window.location.search).get('view') === 'channel') ? 'channel' : 'fader';
}

function App({mixer}: {mixer: SoundcraftUI}) {
  useEffect(() => {
    window.mixer = mixer;
    mixer.connect();
  }, [mixer]);

  const connection = useConnection(mixer);
  const [selectedChannel, selectChannel] = useLinkedSelection();
  useFollowingSpectrum(mixer, selectedChannel);
  const [bankKnobMode, changeBankKnobMode] = useState(FaderBankKnobMode.gain);
  const [view, setView] = useState(getInitialView);

  const appState: AppState = { selectedChannel, selectChannel, bankKnobMode, changeBankKnobMode };

  const mainSidebar = (
    <aside key='mainSidebar' className='sidebar'>
      <div className='logo'>CL Ui</div>
      <ButtonGroup title='Views' items={views} value={view} onPress={setView} />
      <Button label='Open channel window' onPress={openChannelWindow}>2nd</Button>
      <div className='sidebar-space' />
      <div className='button-group' role='group' aria-label='User keys'>
        <div className='button-group-title'>User keys</div>
        {userUiConfig.userKeys.map((action, i) => <UserKey key={i} mixer={mixer} action={action} />)}
      </div>
    </aside>
  );

  if (view === 'channel') {
    return (
      <main className='app'>
        <ChannelView mixer={mixer} channelId={selectedChannel} />
        {mainSidebar}
        <ConnectionOverlay connection={connection} />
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

  return (
    <main className='app'>
      {faderBlocks}
      <ConnectionOverlay connection={connection} />
    </main>
  );
}

export default App;
