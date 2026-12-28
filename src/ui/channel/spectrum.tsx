import { useEffect, useRef } from 'react';
import { filter } from 'rxjs';
import { frequencyToFaderValue, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import { useParam } from '../../hooks/useParam';

const START = frequencyToFaderValue(20.6);

/** Points of the filled area, for a width and height of 1. The bands of the mixer have the same distance on the frequency axis. */
export function getSpectrumPoints(message: string): string {
  const levels = Array.from(atob(message), char => Math.min(1, char.charCodeAt(0) / 240));
  const points = levels.map((level, i) => `${(START + (1 - START) * i / (levels.length - 1)).toFixed(4)},${(1 - level).toFixed(4)}`);
  return `0,1 ${points.join(' ')} 1,1`;
}

/** Live spectrum behind an EQ. Empty while the mixer analyses another channel. */
export function Spectrum({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const area = useRef<SVGPolygonElement>(null);
  const [analysed] = useParam(mixer, 'var.rta', '');
  const isActive = analysed === channelId;

  useEffect(() => {
    if (!isActive) return;
    const polygon = area.current;
    const subscription = mixer.conn.inbound$.pipe(filter(message => message.startsWith('RTA^'))).subscribe(message =>
      polygon?.setAttribute('points', getSpectrumPoints(message.slice(4))));
    return () => { subscription.unsubscribe(); polygon?.setAttribute('points', ''); };
  }, [mixer, isActive]);

  return <svg className='spectrum' viewBox='0 0 1 1' preserveAspectRatio='none' aria-hidden><polygon ref={area} /></svg>;
}

/** The mixer has one analyser for all clients, so it is switched on by hand like in the Soundcraft app */
export function SpectrumButton({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [analysed, setAnalysed] = useParam(mixer, 'var.rta', '');
  const isActive = analysed === channelId;
  return <Button label='Spectrum' lit={isActive} color='teal' onPress={() => setAnalysed(isActive ? '' : channelId)}>RTA</Button>;
}

/** Once it is on, the spectrum follows the selection */
export function useFollowingSpectrum(mixer: SoundcraftUI, channelId: string) {
  const [analysed, setAnalysed] = useParam(mixer, 'var.rta', '');
  const previous = useRef(channelId);

  useEffect(() => {
    if (previous.current === channelId) return;
    const wasActive = previous.current !== '' && analysed === previous.current;
    previous.current = channelId;
    if (wasActive && !channelId.startsWith('v.')) setAnalysed(channelId);
  }, [channelId, analysed, setAnalysed]);
}
