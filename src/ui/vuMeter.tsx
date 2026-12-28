import { useEffect, useRef } from 'react';
import { filter, map, Observable, shareReplay } from 'rxjs';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { Meter, parseMeters, toMeterPosition } from '../utils/meters';

const PEAK_HOLD_MS = 2000;
/** Full height of the gain reduction bar in dB */
const REDUCTION_RANGE = 20;

const cache = new WeakMap<SoundcraftUI, Observable<Record<string, Meter>>>();

/** The mixer sends meters only when they change, so new subscribers get the last ones */
function getMeters$(mixer: SoundcraftUI) {
  let meters$ = cache.get(mixer);
  if (!meters$) {
    meters$ = mixer.conn.inbound$.pipe(
      filter(message => message.startsWith('VU2^')),
      map(message => parseMeters(message.slice(4))),
      shareReplay(1)
    );
    cache.set(mixer, meters$);
  }
  return meters$;
}

/**
 * Level, gain reduction and gate of a channel. Sources show the level before the fader, so that you see a
 * signal before you open the channel. Mixes show what goes out.
 *
 * It writes to the DOM directly, because rendering 18 strips 30 times per second with React is too slow.
 */
function VuMeter({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const root = useRef<HTMLDivElement>(null);
  const level = useRef<HTMLDivElement>(null);
  const reduction = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isSource = /^[ilp]/.test(channelId);
    let peakTimer: ReturnType<typeof setTimeout>;

    const subscription = getMeters$(mixer).subscribe(meters => {
      const meter = meters[channelId];
      if (!meter || !root.current || !level.current || !reduction.current) return;
      const db = isSource ? meter.pre : meter.post;
      level.current.style.clipPath = `inset(${(1 - toMeterPosition(db)) * 100}% 0 0 0)`;
      reduction.current.style.height = `${Math.min(1, meter.reduction / REDUCTION_RANGE) * 100}%`;
      root.current.setAttribute('aria-valuenow', `${Math.round(db)}`);
      root.current.classList.toggle('gate-closed', !meter.gateOpen);
      if (db > -0.5) {
        root.current.classList.add('peak');
        clearTimeout(peakTimer);
        peakTimer = setTimeout(() => root.current?.classList.remove('peak'), PEAK_HOLD_MS);
      }
    });
    return () => { subscription.unsubscribe(); clearTimeout(peakTimer); };
  }, [mixer, channelId]);

  return (
    <div className='meter' ref={root} role='meter' aria-label='Level' aria-valuemin={-80} aria-valuemax={0} aria-valuenow={-80}>
      <div className='meter-gate' title='Gate closed' />
      <div className='meter-peak' title='Peak' />
      <div className='meter-reduction'><div ref={reduction} /></div>
      <div className='meter-level'><div ref={level} /></div>
    </div>
  );
}

export default VuMeter;
