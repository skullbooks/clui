import Button from '../components/button';
import { MuteState } from '../utils/muteState';

/** ON of a channel or send: green text while it is on, red when it is muted, blinking when only a mute group or VCA mutes it */
function OnButton({ muteState, disabled, onPress }: { muteState: MuteState, disabled?: boolean, onPress: () => void }) {
  return <Button className='on-button' lit={muteState !== 'on'} blink={muteState === 'indirect'} color='red' disabled={disabled} onPress={onPress}>ON</Button>;
}

export default OnButton;
