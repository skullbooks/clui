import { SoundcraftUI } from 'soundcraft-ui-connection';
import Knob from '../components/knob';
import { useObservable } from '../hooks/useObservable';
import { useParam } from '../hooks/useParam';

/** Preamp gain. It belongs to the patched socket, so it is disabled for channels without a preamp. */
function GainKnob({ mixer, channelId, small }: { mixer: SoundcraftUI, channelId: string, small?: boolean }) {
  const [source] = useParam(mixer, `${channelId}.src`, '');
  const preamp = source.startsWith('hw.') ? mixer.hw(Number(source.slice(3)) + 1) : null;
  const gain = useObservable(preamp?.gain$, 0);
  const gainDB = useObservable(preamp?.gainDB$, 0);

  return <Knob label='Gain' caption={small ? undefined : 'Gain'} small={small} medium={!small} color='var(--led-red)'
    text={!preamp ? '-' : small ? `${gainDB}` : `${gainDB} dB`} value={gain} disabled={!preamp}
    onChange={value => preamp?.setGain(value)} />;
}

export default GainKnob;
