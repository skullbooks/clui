import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../components/button';
import { useParam } from '../hooks/useParam';

/** Button for a channel, bus or group: number, and below the name from the mixer */
function NamedButton({ mixer, namePath, text, label, lit, color, onPress }: {
  mixer: SoundcraftUI,
  namePath: string,
  text: string,
  /** full name without the one from the mixer, if the text is not clear enough */
  label?: string,
  lit: boolean,
  color: 'teal' | 'red' | 'yellow' | 'green',
  onPress: () => void
}) {
  const [name] = useParam(mixer, namePath, '');
  return (
    <Button className='named-button' label={label} lit={lit} color={color} onPress={onPress}>
      <span>{text}</span>
      {name && <small>{name}</small>}
    </Button>
  );
}

export default NamedButton;
