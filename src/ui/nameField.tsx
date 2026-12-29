import { useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { useParam } from '../hooks/useParam';
import { cleanName } from '../utils/showCommands';

/** Text field for the name of a channel, bus or group */
function NameField({ mixer, id, label = 'Name', onEnter }: {
  mixer: SoundcraftUI, id: string, label?: string,
  /** leaves the field if not set */
  onEnter?: (field: HTMLInputElement) => void
}) {
  const [name, setName] = useParam(mixer, `${id}.name`, '');
  // null while nobody is typing, so that changes of other clients are visible
  const [draft, setDraft] = useState<string | null>(null);
  const save = () => {
    if (draft !== null && draft !== name) setName(cleanName(draft));
    setDraft(null);
  };

  return <input className='text-field' aria-label={label} placeholder='Name' maxLength={20} value={draft ?? name}
    onChange={e => setDraft(e.target.value)} onBlur={save}
    onKeyDown={e => { if (e.key === 'Enter') (onEnter ?? (field => field.blur()))(e.currentTarget); }} />;
}

export default NameField;
