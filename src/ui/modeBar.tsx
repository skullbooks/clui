import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import { AppState } from '../interfaces/states';
import { GROUP_COUNT } from '../statics/channelFeatures';
import { ALL_MIXES, formatChannelId } from '../utils/channels';
import { Group } from '../utils/groups';
import { saveLayout } from '../utils/layoutStore';
import NamedButton from './namedButton';

const GROUPS = (['dca', 'mute'] as const).flatMap(type => Array.from({ length: GROUP_COUNT }, (_, index): Group => ({ type, index })));

/** Shows that the faders or SEL buttons have another function now, and what they are used for */
function ModeBar({ mixer, appState: { mode, setMode } }: { mixer: SoundcraftUI, appState: AppState }) {
  if (mode.type === 'normal') return null;

  const titles = {
    sends: ['Sends on fader', 'Faders and ON control the sends to:'],
    assign: ['Assign', 'SEL adds or removes channels of:'],
    edit: ['Setup', 'Tap a fader, user key or bank name to change it. Stored in this browser, for all windows.'],
  };
  const [title, hint] = titles[mode.type];

  return (
    <section className={`mode-bar ${mode.type}`} aria-label={title}>
      <div className='mode-title'><strong>{title}</strong><small>{hint}</small></div>
      <div className='mode-items'>
        {mode.type === 'sends' && ALL_MIXES.map(mix =>
          <NamedButton key={mix} mixer={mixer} namePath={`${mix}.name`} text={formatChannelId(mix)} lit={mode.mix === mix} color={mix.startsWith('a') ? 'teal' : 'green'}
            onPress={() => setMode({ type: 'sends', mix })} />)}
        {mode.type === 'assign' && GROUPS.map(group =>
          <NamedButton key={group.type + group.index} mixer={mixer} namePath={`${group.type === 'dca' ? 'v' : 'mg'}.${group.index}.name`}
            text={`${group.type === 'dca' ? 'DCA' : 'Mute'} ${group.index + 1}`} color={group.type === 'dca' ? 'teal' : 'red'}
            lit={mode.group.type === group.type && mode.group.index === group.index}
            onPress={() => setMode({ type: 'assign', group })} />)}
      </div>
      {mode.type === 'edit' && <Button label='Reset layout, hold' hold color='red' onPress={() => saveLayout(null)}>Reset (hold)</Button>}
      <Button onPress={() => setMode({ type: 'normal' })}>Done</Button>
    </section>
  );
}

export default ModeBar;
