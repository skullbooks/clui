import { useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import Dialog from '../../components/dialog';
import { useMixerAction } from '../../hooks/useMixerState';
import { useParam } from '../../hooks/useParam';
import { getChannelFeatures } from '../../statics/channelFeatures';
import { formatChannelId, getNeighbour } from '../../utils/channels';
import { getLinkChanges, getRightNeighbour, getUnlinkChanges } from '../../utils/stereoLink';
import { ChannelTransfer, Facts } from '../channelTransfer';
import { ConfirmDialog } from '../dialogs';

function getLinkFacts(left: string, right: string) {
  const { isInput, maxDelay } = getChannelFeatures(left);
  const isAux = left.startsWith('a.');
  const [leftId, rightId] = [left, right].map(formatChannelId);
  return [
    { title: `Overwritten in ${rightId}`, text: ['Fader', 'ON', 'EQ', 'dynamics', ...(maxDelay ? ['delay'] : []), isAux ? 'all sends to it' : 'sends', 'groups'].join(', '), isLost: true },
    { title: `${rightId} keeps`, text: ['Name', ...(left.startsWith('i.') ? ['colour'] : []), ...(isInput ? ['patch', 'gain', '48V', 'polarity'] : [])].join(', ') },
    ...(isAux ? [] : [{ title: 'Pan', text: `${leftId} left, ${rightId} right` }]),
  ];
}

/** Links the channel with the next one to a stereo pair, or separates them */
function LinkButton({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [side] = useParam(mixer, `${channelId}.stereoIndex`, -1);
  // decided when the dialog opens, so that its button never changes its function while it is visible
  const [dialog, setDialog] = useState<'link' | 'unlink' | null>(null);
  const run = useMixerAction(mixer);
  const close = () => setDialog(null);

  const left = (side === 1 && getNeighbour(channelId, -1)) || channelId;
  const right = getRightNeighbour(left);
  const [rightSide] = useParam(mixer, `${right}.stereoIndex`, -1);

  const getDialog = () => {
    if (!dialog) return null;
    if (!right) return <Dialog title='Stereo link' onClose={close}><p>{formatChannelId(channelId)} is the last one of its kind. Start with the left channel of the pair.</p></Dialog>;
    if (dialog === 'link' && side === -1 && rightSide !== -1) return <Dialog title='Stereo link' onClose={close}><p>{formatChannelId(right)} already belongs to another stereo pair.</p></Dialog>;

    const pair = `${formatChannelId(left)} + ${formatChannelId(right)}`;
    return dialog === 'link'
      ? <ConfirmDialog title='Stereo link' action={`Link ${pair}`} onClose={close} onConfirm={() => run(state => getLinkChanges(state, left))} text={<>
        <ChannelTransfer mixer={mixer} from={left} to={right} />
        <Facts facts={getLinkFacts(left, right)} />
      </>} />
      : <ConfirmDialog title='Separate stereo pair' action={`Separate ${pair}`} onClose={close} onConfirm={() => run(state => getUnlinkChanges(state, left))} text={<>
        <ChannelTransfer mixer={mixer} from={left} to={right} symbol='|' />
        <Facts facts={[
          { title: 'Both keep', text: left.startsWith('a.') ? 'All settings' : 'All settings, also the pan' },
          ...(left.startsWith('a.') ? [] : [{ title: 'Pan of the AUX sends', text: 'Back to the centre', isLost: true }]),
        ]} />
      </>} />;
  };

  return <>
    <Button label='Stereo link' lit={side !== -1} color='teal' onPress={() => setDialog(side === -1 ? 'link' : 'unlink')}>Link</Button>
    {getDialog()}
  </>;
}

export default LinkButton;
