import { SoundcraftUI } from 'soundcraft-ui-connection';
import { ALL_CHANNELS, formatChannelId } from '../../utils/channels';
import NameField from '../nameField';

/** Every entry of `lines` starts on a new line */
const GROUPS: { title: string, lines: string[][] }[] = [
  { title: 'Inputs', lines: [ALL_CHANNELS.filter(id => id.startsWith('i.'))] },
  { title: 'Line, player and FX', lines: [ALL_CHANNELS.filter(id => /^[lpf]\./.test(id))] },
  { title: 'AUX', lines: [ALL_CHANNELS.filter(id => id.startsWith('a.'))] },
  { title: 'Sub groups and DCAs', lines: ['s.', 'v.'].map(type => ALL_CHANNELS.filter(id => id.startsWith(type))) },
  { title: 'Mute groups', lines: [Array.from({ length: 6 }, (_, i) => `mg.${i}`)] },
];

const getText = (id: string) => id.startsWith('mg.') ? `Mute ${Number(id.slice(3)) + 1}` : formatChannelId(id);

/** Enter goes to the next field, so that a whole stage box can be typed without touching the screen */
function focusNext(field: HTMLInputElement) {
  const fields = [...field.closest('section')!.querySelectorAll('input')];
  const next = fields[fields.indexOf(field) + 1];
  if (next) next.focus();
  else field.blur();
}

function NamesPanel({ mixer }: { mixer: SoundcraftUI }) {
  return (
    <section className='panel names-panel' aria-label='Names'>
      {GROUPS.map(({ title, lines }) =>
        <div key={title} role='group' aria-label={title}>
          <div className='picker-title'>{title}</div>
          {lines.map(ids => <div key={ids[0]} className='names-grid'>
            {ids.map(id => <label key={id}><small>{getText(id)}</small><NameField mixer={mixer} id={id} label={`Name of ${getText(id)}`} onEnter={focusNext} /></label>)}
          </div>)}
        </div>)}
    </section>
  );
}

export default NamesPanel;
