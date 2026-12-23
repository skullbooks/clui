import { HwChannel } from 'soundcraft-ui-connection';
import Knob from '../components/knob';
import { useObservable } from '../hooks/useObservable';

/** Preamp gain. Disabled for channels without a preamp. */
function GainKnob({ hwChannel, small }: { hwChannel: HwChannel | null, small?: boolean }) {
  const gain = useObservable(hwChannel?.gain$, 0);
  const gainDB = useObservable(hwChannel?.gainDB$, 0);

  return <Knob label='Gain' caption={small ? undefined : 'Gain'} small={small} color='var(--led-red)'
    text={!hwChannel ? '-' : small ? `${gainDB}` : `${gainDB} dB`} value={gain} disabled={!hwChannel}
    onChange={value => hwChannel?.setGain(value)} />;
}

export default GainKnob;
