import { DBToFaderValue, faderValueToDB, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import Knob from '../../components/knob';
import { useParam, useSwitch } from '../../hooks/useParam';
import { AUX_COUNT, FX_COUNT } from '../../statics/channelFeatures';
import OnButton from '../onButton';

const UNITY = DBToFaderValue(0);

function formatLevel(value: number) {
  const db = faderValueToDB(value);
  return (db === -Infinity) ? '-∞' : `${db.toFixed(1)}`;
}

function Send({ mixer, channelId, type, bus }: { mixer: SoundcraftUI, channelId: string, type: 'aux' | 'fx', bus: number }) {
  const path = `${channelId}.${type}.${bus}`;
  const [name] = useParam(mixer, `${type === 'aux' ? 'a' : 'f'}.${bus}.name`, '');
  const [value, setValue] = useParam(mixer, `${path}.value`, 0);
  const [muted, toggleMute] = useSwitch(mixer, `${path}.mute`);
  const [post, togglePost] = useSwitch(mixer, `${path}.post`);
  // the owner wants to see at a glance where a send is taken from
  const color = type === 'fx' ? 'var(--led-blue)' : post ? 'var(--led-yellow)' : 'var(--led-green)';
  const number = `${type.toUpperCase()} ${bus + 1}`;

  return (
    <div className='send' role='group' aria-label={number}>
      <small>{number}</small>
      <strong>{name || '-'}</strong>
      <Knob medium label={`${number} Send`} text={formatLevel(value)} value={value} resetValue={UNITY} color={color} onChange={setValue} />
      <div className='button-row'>
        <OnButton muteState={muted ? 'muted' : 'on'} onPress={toggleMute} />
        <Button lit={post} color='yellow' label={`${number} post fader`} onPress={togglePost}>{post ? 'POST' : 'PRE'}</Button>
      </div>
    </div>
  );
}

function SendsPanel({ mixer, channelId, aux, fx }: { mixer: SoundcraftUI, channelId: string, aux?: boolean, fx?: boolean }) {
  return (
    <section className='panel sends-panel' aria-label='Sends'>
      {aux && Array.from({ length: AUX_COUNT }, (_, bus) => <Send key={`a${bus}`} mixer={mixer} channelId={channelId} type='aux' bus={bus} />)}
      {fx && Array.from({ length: FX_COUNT }, (_, bus) => <Send key={`f${bus}`} mixer={mixer} channelId={channelId} type='fx' bus={bus} />)}
    </section>
  );
}

export default SendsPanel;
