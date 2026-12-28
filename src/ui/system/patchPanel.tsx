import { useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import { useParam } from '../../hooks/useParam';
import { isPatchPossible, PATCHES, PatchPoint } from '../../utils/patch';

function PointName({ mixer, point }: { mixer: SoundcraftUI, point: PatchPoint }) {
  const [name] = useParam(mixer, `${point.channelId}.name`, '');
  return <><span>{point.text}</span>{name && <strong>{name}</strong>}</>;
}

function PatchRow({ mixer, target, sources, isEditing, onChange }: {
  mixer: SoundcraftUI, target: PatchPoint, sources: PatchPoint[], isEditing: boolean, onChange: (path: string, previous: string) => void
}) {
  const [source, setSource] = useParam(mixer, target.id, '');
  return (
    <tr>
      <th scope='row'><PointName mixer={mixer} point={target} /></th>
      {sources.map(({ id, text }) => <td key={id}>
        <Button label={`${target.text} from ${text}`} lit={source === id} color='teal' disabled={!isEditing || !isPatchPossible(target.id, id)}
          onPress={() => { onChange(target.id, source); setSource(source === id ? 'none' : id); }}>{''}</Button>
      </td>)}
    </tr>
  );
}

/** Matrix like the routing page of the Soundcraft app. It is locked first, because a wrong tap cuts a channel. */
function PatchPanel({ mixer }: { mixer: SoundcraftUI }) {
  const [side, setSide] = useState<keyof typeof PATCHES>('inputs');
  const [group, setGroup] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [undo, setUndo] = useState<[path: string, previous: string][]>([]);
  const [playState] = useParam(mixer, 'var.mtk.currentState', 0);
  const [recordState] = useParam(mixer, 'var.mtk.rec.currentState', 0);
  const isBusy = playState !== 0 || recordState !== 0;
  const { targets, groups } = PATCHES[side];

  return (
    <section className='panel patch-panel' aria-label='Patch'>
      <div className='toolbar'>
        {(['inputs', 'outputs'] as const).map(key => <Button key={key} lit={side === key} onPress={() => { setSide(key); setGroup(0); }}>{key === 'inputs' ? 'Inputs' : 'Outputs'}</Button>)}
        <span>from</span>
        {groups.map(({ title }, i) => <Button key={title} lit={group === i} onPress={() => setGroup(i)}>{title}</Button>)}
        <span className='toolbar-space'>{isBusy ? 'Not possible while the multitrack recorder is running' : ''}</span>
        <Button disabled={!undo.length || isBusy} onPress={() => {
          const [path, previous] = undo[undo.length - 1];
          mixer.conn.sets(path, previous);
          setUndo(undo.slice(0, -1));
        }}>Undo</Button>
        <Button lit={isEditing} color='yellow' onPress={() => setIsEditing(!isEditing)}>Edit</Button>
      </div>
      <table>
        <thead><tr><td />{groups[group].sources.map(source => <th key={source.id} scope='col'><PointName mixer={mixer} point={source} /></th>)}</tr></thead>
        <tbody>
          {targets.map(target => <PatchRow key={target.id} mixer={mixer} target={target} sources={groups[group].sources} isEditing={isEditing && !isBusy}
            onChange={(path, previous) => setUndo(changes => [...changes, [path, previous]])} />)}
        </tbody>
      </table>
    </section>
  );
}

export default PatchPanel;
