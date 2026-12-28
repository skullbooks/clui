import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import { useParam } from '../../hooks/useParam';
import { ChannelFeatures, GROUP_COUNT } from '../../statics/channelFeatures';

const GROUPS = Array.from({ length: GROUP_COUNT }, (_, i) => i);

function GroupButton({ mixer, namePath, number, title, lit, color, onPress }: {
  mixer: SoundcraftUI, namePath: string, number: number, title: string, lit: boolean, color: 'teal' | 'red' | 'yellow', onPress: () => void
}) {
  const [name] = useParam(mixer, namePath, '');
  return (
    <Button className='group-button' label={`${title} ${number + 1}`} lit={lit} color={color} onPress={onPress}>
      <span>{number + 1}</span>
      {name && <small>{name}</small>}
    </Button>
  );
}

/** A channel is in one DCA or sub group at most. Pressing it again takes the channel out. */
function SingleGroup({ mixer, path, namePrefix, title, color }: { mixer: SoundcraftUI, path: string, namePrefix: string, title: string, color: 'teal' | 'yellow' }) {
  const [group, setGroup] = useParam(mixer, path, -1);
  return (
    <div className='group-row' role='group' aria-label={title}>
      <div className='button-group-title'>{title}</div>
      <div>{GROUPS.map(i => <GroupButton key={i} mixer={mixer} namePath={`${namePrefix}.${i}.name`} number={i} title={title} lit={group === i} color={color}
        onPress={() => setGroup(group === i ? -1 : i)} />)}</div>
    </div>
  );
}

function MuteGroups({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [mask, setMask] = useParam(mixer, `${channelId}.mgmask`, 0);
  return (
    <div className='group-row' role='group' aria-label='Mute groups'>
      <div className='button-group-title'>Mute groups</div>
      <div>{GROUPS.map(i => <GroupButton key={i} mixer={mixer} namePath={`mg.${i}.name`} number={i} title='Mute group' lit={(mask & 1 << i) !== 0} color='red'
        onPress={() => setMask(mask ^ 1 << i)} />)}</div>
    </div>
  );
}

function GroupsPanel({ mixer, channelId, features }: { mixer: SoundcraftUI, channelId: string, features: ChannelFeatures }) {
  return (
    <section className='panel groups-panel' aria-label='Groups'>
      {features.dca && <SingleGroup mixer={mixer} path={`${channelId}.vca`} namePrefix='v' title='DCA' color='teal' />}
      {features.subGroup && <SingleGroup mixer={mixer} path={`${channelId}.subgroup`} namePrefix='s' title='Sub group' color='yellow' />}
      {features.muteGroups && <MuteGroups mixer={mixer} channelId={channelId} />}
    </section>
  );
}

export default GroupsPanel;
