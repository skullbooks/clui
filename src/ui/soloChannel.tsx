import { theme } from 'antd';
import { Knob } from 'primereact/knob';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { useObservable } from '../hooks/useObservable';
import { getEqById, getHwChannelById } from '../utils/channelFinder';
import EqControl from './eqControl';

function SoloChannel({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const { token } = theme.useToken();

  const hwChannel = getHwChannelById(channelId, mixer);
  const gain = useObservable(hwChannel?.gain$, 0) * 100;
  const gainDB = useObservable(hwChannel?.gainDB$, 0);

  return (
    <div className='flex-1' style={{ width: '-webkit-fill-available', display: 'flex', overflowX: 'auto', minHeight: '100vh', padding: '10px', columnGap: '10px' }}>
      <Knob value={gain} valueTemplate={hwChannel ? `${gainDB}` : '-'} size={60} min={0} max={100} disabled={!hwChannel}
        valueColor={token.colorPrimary} rangeColor={token.colorFillContentHover} textColor={token.colorTextDescription} strokeWidth={20}
        onChange={e => hwChannel?.setGain(e.value/100)} />
      <EqControl eq={getEqById(channelId, mixer)}/>
    </div>
  );
}

export default SoloChannel;
