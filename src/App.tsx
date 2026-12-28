import { useEffect, useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import './clui.css';
import Button from './components/button';
import ButtonGroup from './components/buttonGroup';
import { useConnection } from './hooks/useConnection';
import { useLayout } from './hooks/useLayout';
import { openChannelWindow, useLinkedState } from './hooks/useLinkedState';
import { AppState, FaderBankKnobMode, FaderBlockType, Mode } from './interfaces/states';
import { mixerUiConfig } from './statics/config';
import AssignDialog from './ui/assignDialog';
import ChannelView from './ui/channel/channelView';
import { useFollowingSpectrum } from './ui/channel/spectrum';
import ConnectionOverlay from './ui/connectionOverlay';
import FaderBlock from './ui/faderBlock';
import LockOverlay from './ui/lockOverlay';
import SystemView from './ui/system/systemView';
import UserKey from './ui/userKey';
import { ALL_MIXES, formatChannelId } from './utils/channels';
import { saveLayout, withUserKey } from './utils/layoutStore';

declare global {
  /** for debugging in the browser console */
  interface Window { mixer: SoundcraftUI; }
}

type View = 'fader' | 'channel' | 'system';

const views: { key: View, text: string }[] = [
  { key: 'fader', text: 'Faders' },
  { key: 'channel', text: 'Channel' },
  { key: 'system', text: 'System' },
];

function getInitialView(): View {
  const view = new URLSearchParams(window.location.search).get('view');
  return views.find(({ key }) => key === view)?.key ?? 'fader';
}

function App({mixer}: {mixer: SoundcraftUI}) {
  useEffect(() => {
    window.mixer = mixer;
    mixer.connect();
  }, [mixer]);

  const connection = useConnection(mixer);
  const [{ selectedChannel, mode, isLocked }, changeLinkedState] = useLinkedState();
  const isMixSelected = ALL_MIXES.includes(selectedChannel);
  const sendsMix = mode.type === 'sends' && isMixSelected ? selectedChannel : null;
  const setMode = (next: Mode, channelId = selectedChannel) => changeLinkedState({ mode: next, selectedChannel: channelId });
  // sends on fader only works with a selected AUX or FX
  const selectChannel = (channelId: string) => setMode(mode.type === 'sends' && !ALL_MIXES.includes(channelId) ? { type: 'normal' } : mode, channelId);
  const toggleMode = (type: 'sends' | 'edit') => setMode({ type: mode.type === type ? 'normal' : type });
  const layout = useLayout();
  useFollowingSpectrum(mixer, selectedChannel);
  const [bankKnobMode, changeBankKnobMode] = useState(FaderBankKnobMode.gain);
  const [view, setView] = useState(getInitialView);
  const [isAssigning, setIsAssigning] = useState(false);

  const appState: AppState = { selectedChannel, selectChannel, mode, setMode, sendsMix, bankKnobMode, changeBankKnobMode };

  const mainSidebar = (
    <aside key='mainSidebar' className='sidebar'>
      <div className='logo'>CL Ui</div>
      <ButtonGroup title='Views' items={views} value={view} onPress={setView} />
      <Button label='Open channel window' onPress={openChannelWindow}>2nd</Button>
      <Button label='Lock all windows' onPress={() => changeLinkedState({ isLocked: true })}>Lock</Button>
      <div className='button-group' role='group' aria-label='Mode'>
        <div className='button-group-title'>Mode</div>
        <Button label='Sends on fader' className='user-key' lit={sendsMix !== null} color='yellow' disabled={!isMixSelected} onPress={() => toggleMode('sends')}>
          Sends<small>{isMixSelected ? formatChannelId(selectedChannel) : 'SEL a mix'}</small>
        </Button>
        <Button label='Assign groups' onPress={() => setIsAssigning(true)}>Assign</Button>
        <Button lit={mode.type === 'edit'} color='yellow' onPress={() => toggleMode('edit')}>Setup</Button>
      </div>
      <div className='sidebar-space' />
      <div className='button-group' role='group' aria-label='User keys'>
        <div className='button-group-title'>User keys</div>
        {layout.userKeys.map((action, i) => <UserKey key={i} mixer={mixer} number={i + 1} action={action} appState={appState}
          onChange={next => saveLayout(withUserKey(layout, i, next))} />)}
      </div>
    </aside>
  );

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

  const content = {
    fader: faderBlocks,
    channel: <><ChannelView mixer={mixer} channelId={selectedChannel} />{mainSidebar}</>,
    system: <><SystemView mixer={mixer} />{mainSidebar}</>,
  };

  return (
    <main className='app'>
      {content[view]}
      {isAssigning && <AssignDialog mixer={mixer} onClose={() => setIsAssigning(false)} />}
      {isLocked && <LockOverlay onUnlock={() => changeLinkedState({ isLocked: false })} />}
      <ConnectionOverlay connection={connection} />
    </main>
  );
}

export default App;
