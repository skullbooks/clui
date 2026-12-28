import { useEffect, useRef } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { hasStereoMeter, Level, toMeterPosition } from '../utils/meters';
import { getMeters$ } from '../utils/meterStream';

const PEAK_HOLD_MS = 2000;
/** Full height of the gain reduction bar in dB */
const REDUCTION_RANGE = 20;

/**
 * Level, gain reduction and gate of a channel. The grey bar is the level before the fader, so that you see a signal
 * before you open the channel. The coloured bar is what passes the fader and the mutes. Stereo channels have one bar
 * for each side.
 *
 * It writes to the DOM directly, because rendering 18 strips 30 times per second with React is too slow.
 */
function VuMeter({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const root = useRef<HTMLDivElement>(null);
  const level = useRef<HTMLDivElement>(null);
  const reduction = useRef<HTMLDivElement>(null);
  const isStereo = hasStereoMeter(channelId);

  useEffect(() => {
    let peakTimer: ReturnType<typeof setTimeout>;
    const showLevel = (bar: Element, db: number) => {
      (bar as HTMLElement).style.clipPath = `inset(${(1 - toMeterPosition(db)) * 100}% 0 0 0)`;
    };
    const toText = (sides: Level[], position: keyof Level) => sides
      .map((side, i) => `${sides.length > 1 ? ['left ', 'right '][i] : ''}${Math.round(side[position])} dB`).join(', ');

    const subscription = getMeters$(mixer).subscribe(meters => {
      const meter = meters[channelId];
      if (!meter || !root.current) return;
      meter.sides.forEach((side, i) => {
        const bars = level.current?.children[i]?.children;
        if (!bars) return;
        showLevel(bars[0], side.pre);
        showLevel(bars[1], side.post);
      });
      if (reduction.current) reduction.current.style.height = `${Math.min(1, meter.reduction / REDUCTION_RANGE) * 100}%`;
      root.current.setAttribute('aria-valuenow', `${Math.round(meter.post)}`);
      root.current.setAttribute('aria-valuetext', `${toText(meter.sides, 'post')}, before the fader ${toText(meter.sides, 'pre')}`);
      root.current.classList.toggle('gate-closed', !meter.gateOpen);
      if (Math.max(meter.pre, meter.post) > -0.5) {
        root.current.classList.add('peak');
        clearTimeout(peakTimer);
        peakTimer = setTimeout(() => root.current?.classList.remove('peak'), PEAK_HOLD_MS);
      }
    });
    return () => { subscription.unsubscribe(); clearTimeout(peakTimer); };
  }, [mixer, channelId]);

  return (
    <div className={isStereo ? 'meter stereo' : 'meter'} ref={root} role='meter' aria-label='Level' aria-valuemin={-80} aria-valuemax={0} aria-valuenow={-80}>
      <div className='meter-gate' title='Gate closed' />
      <div className='meter-peak' title='Peak' />
      <div className='meter-reduction'><div ref={reduction} /></div>
      <div className='meter-level' ref={level}>
        <div><div className='meter-pre' /><div className='meter-post' /></div>
        {isStereo && <div><div className='meter-pre' /><div className='meter-post' /></div>}
      </div>
    </div>
  );
}

export default VuMeter;
