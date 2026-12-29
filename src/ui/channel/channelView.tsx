import { SoundcraftUI } from 'soundcraft-ui-connection';
import { getChannelFeatures } from '../../statics/channelFeatures';
import { getEqById } from '../../utils/channelFinder';
import { CompressorPanel, GatePanel } from './dynamicsPanels';
import EffectPanel from './effectPanel';
import EqControl from './eqControl';
import GraphicEqPanel from './graphicEqPanel';
import GroupsPanel from './groupsPanel';
import PreampPanel from './preampPanel';
import SendsPanel from './sendsPanel';

/** Everything about the selected channel, in the order of an Allen & Heath iLive surface */
function ChannelView({ mixer, channelId, onSelect }: { mixer: SoundcraftUI, channelId: string, onSelect: (channelId: string) => void }) {
  if (!channelId) return <div className='channel-view empty'>Press SEL on a channel to edit it here.</div>;

  const features = getChannelFeatures(channelId);
  const eq = getEqById(channelId, mixer);
  const hasSends = features.auxSends || features.fxSends;
  const hasGroups = features.dca || features.subGroup || features.muteGroups;
  const groups = hasGroups && <GroupsPanel mixer={mixer} channelId={channelId} features={features} />;

  return (
    // the key resets everything that belongs to a channel, e.g. an open dialog
    <div className='channel-view' key={channelId}>
      <PreampPanel mixer={mixer} channelId={channelId} onSelect={onSelect} />
      <div className='channel-row'>
        {channelId.startsWith('f.') && <EffectPanel mixer={mixer} fx={Number(channelId.slice(2))} />}
        {features.gate && <GatePanel mixer={mixer} channelId={channelId} />}
        {eq && <EqControl mixer={mixer} channelId={channelId} eq={eq} hasLowPass={channelId.startsWith('i.')} />}
        {features.compressor && <CompressorPanel mixer={mixer} channelId={channelId} section={features.compressor} />}
        {!hasSends && groups}
      </div>
      {hasSends && <div className='channel-row bottom'>
        <SendsPanel mixer={mixer} channelId={channelId} aux={features.auxSends} fx={features.fxSends} />
        {groups}
      </div>}
      {features.eq === 'graphic' && <GraphicEqPanel mixer={mixer} channelId={channelId} />}
    </div>
  );
}

export default ChannelView;
