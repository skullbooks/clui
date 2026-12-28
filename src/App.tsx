import { useCallback, useEffect, useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import './clui.css';
import Button from './components/button';
import ButtonGroup from './components/buttonGroup';
import { useConnection } from './hooks/useConnection';
import { useLayout } from './hooks/useLayout';
import { openChannelWindow, useLinkedState } from './hooks/useLinkedState';
import { AppState, FaderBankKnobMode, FaderBlockType, Mode } from './interfaces/states';
import { mixerUiConfig } from './statics/config';
import ChannelView from './ui/channel/channelView';
import { useFollowingSpectrum } from './ui/channel/spectrum';
import ConnectionOverlay from './ui/connectionOverlay';
import FaderBlock from './ui/faderBlock';
import ModeBar from './ui/modeBar';
import UserKey from './ui/userKey';
import { ALL_MIXES } from './utils/channels';
import { saveLayout, withUserKey } from './utils/layoutStore';

declare global {
  /** for debugging in the browser console */
  interface Window { mixer: SoundcraftUI; }
}

type View = 'fader' | 'channel';

const views: { key: View, text: string }[] = [
  { key: 'fader', text: 'Faders' },
  { key: 'channel', text: 'Channel' },
];

const modes: { key: Mode['type'], text: string }[] = [
  { key: 'sends', text: 'Sends' },
  { key: 'assign', text: 'Assign' },
  { key: 'edit', text: 'Setup' },
];

/** Start a mode with the selected channel, if it is a mix or a DCA */
function getMode(type: Mode['type'], selectedChannel: string): Mode {
  switch (type) {
    case 'sends':
      return { type, mix: ALL_MIXES.includes(selectedChannel) ? selectedChannel : null };
    case 'assign':
      return { type, group: { type: 'dca', index: selectedChannel.startsWith('v.') ? Number(selectedChannel.slice(2)) : 0 } };
    default:
      return { type };
  }
}

function getInitialView(): View {
  return (new URLSearchParams(window.location.search).get('view') === 'channel') ? 'channel' : 'fader';
}

function App({mixer}: {mixer: SoundcraftUI}) {
  useEffect(() => {
    window.mixer = mixer;
    mixer.connect();
  }, [mixer]);

  const connection = useConnection(mixer);
  const [{ selectedChannel, mode }, changeLinkedState] = useLinkedState();
  const selectChannel = useCallback((channelId: string) => changeLinkedState({ selectedChannel: channelId }), [changeLinkedState]);
  const setMode = useCallback((next: Mode) => changeLinkedState({ mode: next }), [changeLinkedState]);
  const layout = useLayout();
  useFollowingSpectrum(mixer, selectedChannel);
  const [bankKnobMode, changeBankKnobMode] = useState(FaderBankKnobMode.gain);
  const [view, setView] = useState(getInitialView);

  const appState: AppState = { selectedChannel, selectChannel, mode, setMode, bankKnobMode, changeBankKnobMode };

  const mainSidebar = (
    <aside key='mainSidebar' className='sidebar'>
      <div className='logo'>CL Ui</div>
      <ButtonGroup title='Views' items={views} value={view} onPress={setView} />
      <Button label='Open channel window' onPress={openChannelWindow}>2nd</Button>
      <ButtonGroup title='Mode' items={modes} value={mode.type} onPress={type => setMode(type === mode.type ? { type: 'normal' } : getMode(type, selectedChannel))} />
      <div className='sidebar-space' />
      <div className='button-group' role='group' aria-label='User keys'>
        <div className='button-group-title'>User keys</div>
        {layout.userKeys.map((action, i) => <UserKey key={i} mixer={mixer} number={i + 1} action={action} appState={appState}
          onChange={next => saveLayout(withUserKey(layout, i, next))} />)}
      </div>
    </aside>
  );

  if (view === 'channel') {
    return (
      <main className='app'>
        <ModeBar mixer={mixer} appState={appState} />
        <div className='app-content'>
          <ChannelView mixer={mixer} channelId={selectedChannel} />
          {mainSidebar}
        </div>
        <ConnectionOverlay connection={connection} />
      </main>
    );
  }

  // the main sidebar is placed left of the master block
  const faderBlocks = mixerUiConfig.faderBlocks.map(({ channelCount, identifier, type }) =>
    <FaderBlock
      key={identifier}
      identifier={identifier}
      channelCount={channelCount}
      type={type}
      mixer={mixer}
      appState={appState}
    />
  );
  const hasMasterBlock = mixerUiConfig.faderBlocks.some(({ type }) => type === FaderBlockType.master);
  faderBlocks.splice(hasMasterBlock ? faderBlocks.length-1 : faderBlocks.length, 0, mainSidebar);

  return (
    <main className='app'>
      <ModeBar mixer={mixer} appState={appState} />
      <div className='app-content'>{faderBlocks}</div>
      <ConnectionOverlay connection={connection} />
    </main>
  );
}

export default App;
