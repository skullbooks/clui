import { ReactNode, useState } from 'react';
import Button from '../components/button';
import Dialog from '../components/dialog';

export function ConfirmDialog({ title, text, action, onConfirm, onClose }: {
  title: string, text: ReactNode, action: string, onConfirm: () => void, onClose: () => void
}) {
  return (
    <Dialog title={title} onClose={onClose} closeText='Cancel'>
      {typeof text === 'string' ? <p>{text}</p> : text}
      <Button className='wide-button' lit color='red' onPress={() => { onConfirm(); onClose(); }}>{action}</Button>
    </Dialog>
  );
}

/** Asks for a name. `check` returns the reason why a name is not possible. */
export function NameDialog({ title, initial = '', maxLength = 30, check, onSave, onClose }: {
  title: string, initial?: string, maxLength?: number, check?: (name: string) => string | null, onSave: (name: string) => void, onClose: () => void
}) {
  const [draft, setDraft] = useState(initial);
  const name = draft.trim();
  const problem = name ? check?.(name) ?? null : 'Enter a name';
  const save = () => {
    if (problem) return;
    onSave(name);
    onClose();
  };
  return (
    <Dialog title={title} onClose={onClose} closeText='Cancel'>
      <form onSubmit={e => { e.preventDefault(); save(); }}>
        <input className='text-field' aria-label={title} maxLength={maxLength} autoFocus value={draft} onChange={e => setDraft(e.target.value)} />
        <Button disabled={!!problem} onPress={save}>Save</Button>
      </form>
      <small className='problem'>{draft && problem}</small>
    </Dialog>
  );
}
