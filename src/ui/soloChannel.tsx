import { SoundcraftUI } from 'soundcraft-ui-connection';
import { useObservable } from '../hooks/useObservable';
import { getChannelById, getEqById, getHwChannelById } from '../utils/channelFinder';
import EqControl from './eqControl';
import GainKnob from './gainKnob';

function SoloChannel({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const channelName = useObservable(getChannelById(channelId, mixer)?.name$, '');
  const eq = getEqById(channelId, mixer);

  if (!channelId) return <div className='channel-view'>Press SEL on a channel to edit it here.</div>;

  return (
    <div className='channel-view'>
      <section className='panel preamp-panel'>
        <div className='channel-label'>{channelName}</div>
        <GainKnob hwChannel={getHwChannelById(channelId, mixer)} />
      </section>
      {eq ? <EqControl eq={eq} hasLowPass={channelId.startsWith('i.')} /> : <section className='panel eq-panel'>This channel has no parametric EQ.</section>}
    </div>
  );
}

export default SoloChannel;
