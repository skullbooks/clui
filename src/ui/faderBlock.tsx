import { useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import ButtonGroup from '../components/buttonGroup';
import { useLayout } from '../hooks/useLayout';
import { useParam } from '../hooks/useParam';
import { AppState, Bank, FaderBankKnobMode, FaderBlockType } from '../interfaces/states';
import { FIRST_USER_BANK, RIGHT_BLOCK } from '../statics/config';
import { getChannelById } from '../utils/channelFinder';
import { formatChannelId } from '../utils/channels';
import { canHaveRightBank, saveLayout, withBank } from '../utils/layoutStore';
import { NameDialog } from './dialogs';
import MixChannel from './mixChannel';
import { ChannelPicker, RightBankPicker } from './pickers';

const knobModes = [
  { key: FaderBankKnobMode.gain, text: 'Gain' },
  { key: FaderBankKnobMode.pan, text: 'Pan' },
];

/** Strip in the setup mode: the whole strip is a button that opens the channel list */
function SetupStrip({ mixer, number, channelId, onChange }: {
  mixer: SoundcraftUI, number: number, channelId: string | null, onChange: (channelId: string | null) => void
}) {
  const [isPicking, setIsPicking] = useState(false);
  const [name] = useParam(mixer, `${channelId}.name`, '');
  return (
    <div className='channel-strip'>
      <Button className='setup-strip' label={`Set up fader ${number}`} onPress={() => setIsPicking(true)}>
        <span>{channelId ? formatChannelId(channelId) : 'Empty'}</span>
        <small>{name}</small>
      </Button>
      {isPicking && <ChannelPicker mixer={mixer} title={`Fader ${number}`} value={channelId} onClose={() => setIsPicking(false)}
        onPick={next => { onChange(next); setIsPicking(false); }} />}
    </div>
  );
}

function FaderBlock({identifier, channelCount, mixer, appState, type, bankIndex, onSelectBank}:{
  identifier: string,
  channelCount: number,
  type: FaderBlockType,
  mixer: SoundcraftUI,
  appState: AppState,
  bankIndex: number,
  onSelectBank: (index: number) => void
}) {
  const { bankKnobMode, changeBankKnobMode, mode, sendsMix } = appState;

  const layout = useLayout();
  const banks = layout.banks[identifier];
  const [isRenaming, setIsRenaming] = useState(false);
  const [isLinking, setIsLinking] = useState(false);
  const { channels, name, rightBank } = banks[bankIndex];
  const rightBanks = layout.banks[RIGHT_BLOCK];
  const getRightName = (bank: Bank) => bank.rightBank === undefined ? undefined : rightBanks[bank.rightBank].name;

  const changeBank = (change: Partial<Bank>) => saveLayout(withBank(layout, identifier, bankIndex, change));

  const strips = Array.from({ length: channelCount }, (_, i) => {
    if (mode.type === 'edit') {
      return <SetupStrip key={`${i}-${channels[i]}`} mixer={mixer} number={i + 1} channelId={channels[i]}
        onChange={next => changeBank({ channels: channels.map((id, slot) => slot === i ? next : id) })} />;
    }

    // with sends on the faders, the master fader controls the output of this mix
    const isMixMaster = type === FaderBlockType.master && channels[i] === 'm' && sendsMix !== null;
    const channelId = isMixMaster ? sendsMix : channels[i];
    const channel = getChannelById(channelId, mixer);
    // empty slot: keep the space, but don't show controls
    if (!channelId || !channel) return <div key={`${i}-empty`} className='channel-strip' />;

    return <MixChannel
      key={`${i}-${channelId}`}
      mixer={mixer}
      channelId={channelId}
      channel={channel}
      appState={appState}
      isMixMaster={isMixMaster}
      neighbours={[channels[i - 1], channels[i + 1]]}
    />;
  });

  return (
    <>
      <div className='fader-block' style={{ flexGrow: channelCount }}>{strips}</div>
      { banks.length > 1 &&
      <aside className='sidebar'>
        {(type === FaderBlockType.primary) && <ButtonGroup title='Option' items={knobModes} value={bankKnobMode} onPress={changeBankKnobMode} />}
        <div className='sidebar-space' />
        {mode.type === 'edit' && <Button onPress={() => setIsRenaming(true)}>Rename</Button>}
        {mode.type === 'edit' && canHaveRightBank(identifier, bankIndex) &&
          <Button className='user-key' label='Bank on the right' onPress={() => setIsLinking(true)}>Right<small>{getRightName(banks[bankIndex]) ?? 'None'}</small></Button>}
        <ButtonGroup title='Bank' value={`${bankIndex}`} onPress={index => onSelectBank(Number(index))}
          items={banks.map((bank, i) => ({ key: `${i}`, text: bank.name, label: `Bank ${i + 1}`, note: getRightName(bank) && `+ ${getRightName(bank)}`, startsGroup: i === FIRST_USER_BANK }))} />
        {isLinking && <RightBankPicker title={`Bank on the right for ${name}`} banks={rightBanks} value={rightBank} onClose={() => setIsLinking(false)}
          onPick={next => { changeBank({ rightBank: next }); setIsLinking(false); }} />}
        {isRenaming && <NameDialog title='Bank name' initial={name} maxLength={12} onClose={() => setIsRenaming(false)} onSave={next => changeBank({ name: next })} />}
      </aside>
      }
    </>
  );
}

export default FaderBlock;
