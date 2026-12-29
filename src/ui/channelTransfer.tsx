import { SoundcraftUI } from 'soundcraft-ui-connection';
import { useParam } from '../hooks/useParam';
import { channelColors } from '../statics/channelColors';
import { formatChannelId } from '../utils/channels';

function ChannelName({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [name] = useParam(mixer, `${channelId}.name`, '');
  const [color] = useParam(mixer, `${channelId}.color`, 0);
  return <div className='channel-label' style={{ borderBottomColor: channelColors[color] }}><span>{formatChannelId(channelId)}</span>{name || '-'}</div>;
}

/** For dialogs that copy settings: the source at the left, the target at the right */
export function ChannelTransfer({ mixer, from, to, symbol = '→' }: { mixer: SoundcraftUI, from: string, to: string, symbol?: string }) {
  return <div className='channel-transfer'>
    <ChannelName mixer={mixer} channelId={from} />
    <strong>{symbol}</strong>
    <ChannelName mixer={mixer} channelId={to} />
  </div>;
}

/** Short facts, one per line. Red for everything that gets lost. */
export const Facts = ({ facts }: { facts: { title: string, text: string, isLost?: boolean }[] }) =>
  <dl className='facts'>
    {facts.map(({ title, text, isLost }) => <div key={title} className={isLost ? 'lost' : ''}><dt>{title}</dt><dd>{text}</dd></div>)}
  </dl>;
