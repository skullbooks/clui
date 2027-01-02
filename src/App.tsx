import { useEffect, useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import './clui.css';
import Button from './components/button';
import ButtonGroup from './components/buttonGroup';
import { useConnection } from './hooks/useConnection';
import { useLayout } from './hooks/useLayout';
import { useLinkedState } from './hooks/useLinkedState';
import { AppState, FaderBankKnobMode, FaderBlockType, Mode } from './interfaces/states';
import { mixerUiConfig, RIGHT_BLOCK } from './statics/config';
import AssignDialog from './ui/assignDialog';
import ChannelView from './ui/channel/channelView';
import { useFollowingSpectrum } from './ui/channel/spectrum';
import ConnectionOverlay from './ui/connectionOverlay';
import FaderBlock from './ui/faderBlock';
import LockOverlay from './ui/lockOverlay';
import SystemView from './ui/system/systemView';
import { UserKeys } from './ui/userKey';
import { formatChannelId } from './utils/channels';
import { isMix } from './utils/sends';
import { getMixerAddress, rememberMixer } from './utils/settings';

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
  const address = mixer.options.targetIP;
  useEffect(() => {
    window.mixer = mixer;
    if (address) mixer.connect();
  }, [mixer, address]);

  // when another window connects to another mixer, this one follows. Linked windows must not control two mixers.
  useEffect(() => {
    const onStorage = () => { if (getMixerAddress() !== address) window.location.reload(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [address]);

  // a finger that rests on a control would open the menu of the browser. The logo still has it, e.g. to inspect the page.
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      if (!(e.target instanceof Element && e.target.closest('.logo'))) e.preventDefault();
    };
    document.addEventListener('contextmenu', onContextMenu);
    return () => document.removeEventListener('contextmenu', onContextMenu);
  }, []);

  const connection = useConnection(mixer);
  useEffect(() => {
    if (connection === 'online') rememberMixer(address);
  }, [connection, address]);
  const [{ selectedChannel, lastChannel, mode, isLocked }, changeLinkedState] = useLinkedState();
  // "Sends" can always be switched. It has an effect while an AUX, FX, sub group or DCA is selected.
  const isSendsOn = mode.type === 'sends';
  const sendsMix = isSendsOn && isMix(selectedChannel) ? selectedChannel : null;
  const setMode = (next: Mode, channelId = selectedChannel) => changeLinkedState({ mode: next, selectedChannel: channelId });
  const selectChannel = (channelId: string) => setMode(mode, channelId);
  const toggleMode = (type: 'sends' | 'edit') => setMode({ type: mode.type === type ? 'normal' : type });
  const layout = useLayout();
  useFollowingSpectrum(mixer, selectedChannel);
  const [bankKnobMode, changeBankKnobMode] = useState(FaderBankKnobMode.gain);
  const [view, setView] = useState(getInitialView);
  // kept here, so that the banks stay as they are when the view changes
  const [activeBanks, setActiveBanks] = useState<Record<string, number>>({});
  const selectBank = (block: string, index: number) => {
    const { rightBank } = layout.banks[block][index];
    setActiveBanks({ ...activeBanks, ...(rightBank !== undefined && { [RIGHT_BLOCK]: rightBank }), [block]: index });
  };
  const [isAssigning, setIsAssigning] = useState(false);

  const appState: AppState = { selectedChannel, lastChannel, selectChannel, mode, setMode, sendsMix, bankKnobMode, changeBankKnobMode };

  const mainSidebar = (
    <aside key='mainSidebar' className='sidebar'>
      <div className='logo'><img src='./icon.svg' alt='' />CL Ui</div>
      <ButtonGroup title='Views' items={views} value={view} onPress={setView} />
      <Button label='Lock all windows' onPress={() => changeLinkedState({ isLocked: true })}>Lock</Button>
      {view === 'fader' && <div className='button-group' role='group' aria-label='Mode'>
        <div className='button-group-title'>Mode</div>
        <Button label='Sends on fader' className='user-key' lit={isSendsOn} color='yellow' onPress={() => toggleMode('sends')}>
          Sends
          {isSendsOn && <small>{sendsMix ? formatChannelId(sendsMix) : 'SEL a mix'}</small>}
        </Button>
        <Button label='Assign groups' onPress={() => setIsAssigning(true)}>Assign</Button>
        <Button lit={mode.type === 'edit'} color='yellow' onPress={() => toggleMode('edit')}>Setup</Button>
      </div>}
      <div className='sidebar-space' />
      {view !== 'system' && <div className='button-group' role='group' aria-label='User keys'>
        <div className='button-group-title'>User keys</div>
        {/* "Setup" is switched in the fader view, but also has an effect on the keys of the channel view */}
        <UserKeys key={view} mixer={mixer} set={view === 'fader' ? 'userKeys' : 'channelKeys'} appState={appState} isSetup={mode.type === 'edit'} />
      </div>}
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
      bankIndex={activeBanks[identifier] ?? 0}
      onSelectBank={index => selectBank(identifier, index)}
    />
  );
  const hasMasterBlock = mixerUiConfig.faderBlocks.some(({ type }) => type === FaderBlockType.master);
  faderBlocks.splice(hasMasterBlock ? faderBlocks.length-1 : faderBlocks.length, 0, mainSidebar);

  const content = {
    fader: faderBlocks,
    channel: <><ChannelView mixer={mixer} channelId={selectedChannel} onSelect={selectChannel} />{mainSidebar}</>,
    system: <><SystemView mixer={mixer} appState={appState} />{mainSidebar}</>,
  };

  return (
    <main className='app'>
      {content[view]}
      {isAssigning && <AssignDialog mixer={mixer} onClose={() => setIsAssigning(false)} />}
      {isLocked && <LockOverlay onUnlock={() => changeLinkedState({ isLocked: false })} />}
      <ConnectionOverlay connection={connection} address={address} />
    </main>
  );
}

export default App;
