import { useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import Dialog from '../../components/dialog';
import { useMixerAction } from '../../hooks/useMixerState';
import { useParam } from '../../hooks/useParam';
import { formatChannelId, getNeighbour } from '../../utils/channels';
import { getLinkChanges, getRightNeighbour, getUnlinkChanges } from '../../utils/stereoLink';
import { ConfirmDialog } from '../dialogs';

/** Links the channel with the next one to a stereo pair, or separates them */
function LinkButton({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const [side] = useParam(mixer, `${channelId}.stereoIndex`, -1);
  // decided when the dialog opens, so that its button never changes its function while it is visible
  const [dialog, setDialog] = useState<'link' | 'unlink' | null>(null);
  const run = useMixerAction(mixer);
  const close = () => setDialog(null);

  const left = (side === 1 && getNeighbour(channelId, -1)) || channelId;
  const right = getRightNeighbour(left);
  const [leftName] = useParam(mixer, `${left}.name`, '');
  const [rightName] = useParam(mixer, `${right}.name`, '');
  const [rightSide] = useParam(mixer, `${right}.stereoIndex`, -1);
  const describe = (id: string, name: string) => formatChannelId(id) + (name && ` "${name}"`);
  const isAux = channelId.startsWith('a.');

  const getProblem = () => {
    if (!right) return `${formatChannelId(channelId)} is the last one of its kind. A channel is always linked with the next one, so start with the channel before.`;
    if (dialog === 'link' && side === -1 && rightSide !== -1) return `The next channel, ${describe(right, rightName)}, already belongs to another stereo pair.`;
    return null;
  };
  const problem = dialog && getProblem();

  return <>
    <Button label='Stereo link' lit={side !== -1} color='teal' onPress={() => setDialog(side === -1 ? 'link' : 'unlink')}>Link</Button>
    {problem && <Dialog title='Stereo link' onClose={close}><p>{problem}</p></Dialog>}
    {!problem && right && dialog === 'link' && <ConfirmDialog title='Stereo link' action='Link' onClose={close} onConfirm={() => run(state => getLinkChanges(state, left))}
      text={`${describe(right, rightName)} gets all settings of ${describe(left, leftName)}, also the fader and the groups. ${isAux
        ? 'All sends to it change, too. Its name stays.'
        : 'Its name, colour, patch, gain, 48V and polarity stay. The pan of both goes to the left and to the right, also in the AUX sends.'}`} />}
    {!problem && right && dialog === 'unlink' && <ConfirmDialog title='Separate the stereo pair' action='Separate' onClose={close} onConfirm={() => run(state => getUnlinkChanges(state, left))}
      text={`${describe(left, leftName)} and ${describe(right, rightName)} keep their settings.${isAux ? '' : ' Their pan stays left and right, only the pan in the AUX sends goes to the centre.'}`} />}
  </>;
}

export default LinkButton;
