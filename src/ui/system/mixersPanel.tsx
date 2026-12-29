import { useState } from 'react';
import Button from '../../components/button';
import List from '../../components/list';
import { useKnownMixers } from '../../hooks/useKnownMixers';
import { forgetMixer, formatMixer, renameMixer } from '../../utils/settings';
import AddressForm, { connectTo } from '../addressForm';
import { ConfirmDialog, NameDialog } from '../dialogs';

/** Address of the mixer, and names for the mixers that this browser was connected to */
function MixersPanel({ current }: { current: string }) {
  const mixers = useKnownMixers();
  const [picked, setPicked] = useState<string | null>(null);
  const selected = mixers.find(({ address }) => address === picked);
  const [dialog, setDialog] = useState<'name' | 'connect' | 'delete' | null>(null);
  const close = () => setDialog(null);
  const isCurrent = selected?.address === current;

  return (
    <div>
      <h2>Mixer</h2>
      <p>Mixers that this browser was connected to. Give them a name to find them again.</p>
      <div className='shows-lists'>
        <List title='Known mixers' items={mixers.map(({ address }) => address)} selected={selected?.address ?? null} current={current}
          getName={address => mixers.find(mixer => mixer.address === address)?.name} onSelect={setPicked} />
        <div className='list-actions' role='group' aria-label='Mixer actions'>
          <Button disabled={!selected || isCurrent} onPress={() => setDialog('connect')}>Connect</Button>
          <Button disabled={!selected} onPress={() => setDialog('name')}>Name</Button>
          <Button disabled={!selected || isCurrent} onPress={() => setDialog('delete')}>Delete</Button>
        </div>
      </div>
      <AddressForm />
      {selected && dialog === 'name' && <NameDialog title={`Name of ${selected.address}`} initial={selected.name} onClose={close} onSave={name => renameMixer(selected.address, name)} />}
      {selected && dialog === 'connect' && <ConfirmDialog title='Connect' text={`Leave this mixer and connect to ${formatMixer(selected.address)}?`} action='Connect' onClose={close} onConfirm={() => connectTo(selected.address)} />}
      {selected && dialog === 'delete' && <ConfirmDialog title='Delete mixer' text={`Remove ${formatMixer(selected.address)} from this list? The mixer itself is not changed.`} action='Delete' onClose={close} onConfirm={() => forgetMixer(selected.address)} />}
    </div>
  );
}

export default MixersPanel;
