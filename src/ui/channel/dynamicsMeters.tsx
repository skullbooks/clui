import { useEffect, useRef } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { getMeters$ } from '../../utils/meterStream';

/** LEDs for the gain reduction in dB, from right to left like on the iLive */
const STEPS = [45, 30, 20, 14, 10, 7, 5, 3, 2, 1];

export function ReductionMeter({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const subscription = getMeters$(mixer).subscribe(meters => {
      const reduction = meters[channelId]?.reduction ?? 0;
      root.current?.setAttribute('aria-valuenow', reduction.toFixed(1));
      root.current?.querySelectorAll('span').forEach((led, i) => led.classList.toggle('lit', reduction >= STEPS[i]));
    });
    return () => subscription.unsubscribe();
  }, [mixer, channelId]);

  return (
    <div className='reduction-meter' ref={root} role='meter' aria-label='Gain reduction' aria-valuemin={0} aria-valuemax={80} aria-valuenow={0}>
      {STEPS.map(step => <span key={step}>{step}</span>)}
      <small>GR</small>
    </div>
  );
}

export function GateLed({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const led = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const subscription = getMeters$(mixer).subscribe(meters => {
      const isOpen = meters[channelId]?.gateOpen ?? true;
      if (!led.current) return;
      led.current.classList.toggle('open', isOpen);
      led.current.textContent = isOpen ? 'OPEN' : 'CLOSED';
    });
    return () => subscription.unsubscribe();
  }, [mixer, channelId]);

  return <span className='gate-led open' role='status' aria-label='Gate state' ref={led}>OPEN</span>;
}
