import { theme } from 'antd';
import { Knob } from 'primereact/knob';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { useObservable } from '../hooks/useObservable';
import { getChannelById, getEqById, getHwChannelById } from '../utils/channelFinder';
import EqControl from './eqControl';

function SoloChannel({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const { token } = theme.useToken();

  const channelName = useObservable(getChannelById(channelId, mixer)?.name$, '');
  const hwChannel = getHwChannelById(channelId, mixer);
  const gain = useObservable(hwChannel?.gain$, 0) * 100;
  const gainDB = useObservable(hwChannel?.gainDB$, 0);

  const eq = getEqById(channelId, mixer);

  if (!channelId) return <div className='flex-1' style={{ padding: '20px' }}>Press SEL on a channel to edit it here.</div>;

  return (
    <div className='flex-1' style={{ width: '-webkit-fill-available', display: 'flex', overflowX: 'auto', minHeight: '100vh', padding: '10px', columnGap: '10px' }}>
      <div style={{ width: '90px', textAlign: 'center' }}>
      <div className='channel-label' style={{ background: token.colorInfoBg, borderColor: token.colorInfoBorder, color: token.colorInfoText, padding: '5px 2px', marginBottom: '10px' }}>{channelName}</div>
      <Knob value={gain} valueTemplate={hwChannel ? `${gainDB}` : '-'} size={60} min={0} max={100} disabled={!hwChannel}
        valueColor={token.colorPrimary} rangeColor={token.colorFillContentHover} textColor={token.colorTextDescription} strokeWidth={20}
        onChange={e => hwChannel?.setGain(e.value/100)} />
      </div>
      {eq ? <EqControl eq={eq} hasLowPass={channelId.startsWith('i.')} /> : <section className='console-panel'>This channel has no parametric EQ.</section>}
    </div>
  );
}

export default SoloChannel;
