import { useState, useSyncExternalStore } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import Dialog from '../components/dialog';
import { useMixerAction } from '../hooks/useMixerState';
import { formatChannelId } from '../utils/channels';
import { canCopy, Clipboard, clipboardStore, copyChannel, getCommonParts, getOldValues, getPasteChanges, Part, PARTS, undoStore } from '../utils/copyPaste';
import { subscribeStorage } from '../utils/storage';
import { ChannelTransfer } from './channelTransfer';

/** Keeps the settings of the selected channel in the browser, for all windows */
export function CopyKey({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const run = useMixerAction(mixer);
  return (
    <Button className='user-key' label='Copy channel' disabled={!canCopy(channelId)} onPress={() => run(state => {
      clipboardStore.set(copyChannel(state, channelId));
      return [];
    })}>
      Copy
      <small>{canCopy(channelId) ? formatChannelId(channelId) : '-'}</small>
    </Button>
  );
}

const formatTime = (time: number) => new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function PasteDialog({ mixer, clipboard, channelId, onClose }: { mixer: SoundcraftUI, clipboard: Clipboard | null, channelId: string, onClose: () => void }) {
  const [selected, setSelected] = useState<Part[]>(['eq', 'gate', 'compressor']);
  const undo = useSyncExternalStore(subscribeStorage, undoStore.get);
  const run = useMixerAction(mixer);
  const common = clipboard ? getCommonParts(clipboard.channelId, channelId) : [];
  const parts = common.filter(part => selected.includes(part));

  const paste = () => {
    run(state => {
      const changes = clipboard ? getPasteChanges(state, clipboard, channelId, parts) : [];
      undoStore.set({ channelId, time: Date.now(), changes: getOldValues(state, changes) });
      return changes;
    });
    onClose();
  };
  const undoPaste = () => {
    run(() => undo?.changes ?? []);
    undoStore.set(null);
    onClose();
  };

  return (
    <Dialog title='Paste' closeText='Cancel' onClose={onClose}>
      {clipboard && canCopy(channelId) && <>
        <ChannelTransfer mixer={mixer} from={clipboard.channelId} to={channelId} />
        {common.length > 0
          ? <div className='button-grid parts' role='group' aria-label='Parts'>
            {PARTS.filter(({ part }) => common.includes(part)).map(({ part, text }) => <Button key={part} lit={parts.includes(part)} color='teal'
              onPress={() => setSelected(parts.includes(part) ? selected.filter(other => other !== part) : [...selected, part])}>{text}</Button>)}
          </div>
          : <p>These channels have nothing in common.</p>}
        <Button className='wide-button' lit={parts.length > 0} color='red' disabled={parts.length === 0} onPress={paste}>Overwrite in {formatChannelId(channelId)}</Button>
      </>}
      {undo && <Button className='wide-button undo' onPress={undoPaste}>Undo paste to {formatChannelId(undo.channelId)}, {formatTime(undo.time)}</Button>}
    </Dialog>
  );
}

/** Opens a dialog to choose what is pasted to the selected channel, or to undo the last paste */
export function PasteKey({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const clipboard = useSyncExternalStore(subscribeStorage, clipboardStore.get);
  const hasUndo = useSyncExternalStore(subscribeStorage, undoStore.get) !== null;
  return <>
    <Button className='user-key' label='Paste channel' disabled={!(clipboard && canCopy(channelId)) && !hasUndo} onPress={() => setIsOpen(true)}>
      Paste
      <small>{clipboard ? formatChannelId(clipboard.channelId) : '-'}</small>
    </Button>
    {isOpen && <PasteDialog mixer={mixer} clipboard={clipboard} channelId={channelId} onClose={() => setIsOpen(false)} />}
  </>;
}
