import { SoundcraftUI } from 'soundcraft-ui-connection';
import Knob from '../../components/knob';
import { useParam } from '../../hooks/useParam';
import { LedMode } from '../../utils/knobLeds';

interface ParamKnobProps {
  mixer: SoundcraftUI;
  path: string;
  label: string;
  caption: string;
  format: (value: number) => string;
  leds?: LedMode;
  /** turning right lowers the value of the mixer */
  reversed?: boolean;
  resetValue?: number;
  color?: string;
}

/** Knob for a value of the mixer between 0 and 1 */
function ParamKnob({ mixer, path, format, reversed, color = 'var(--led-yellow)', ...knob }: ParamKnobProps) {
  const [value, setValue] = useParam(mixer, path, 0);
  const flip = (position: number) => reversed ? 1 - position : position;
  return <Knob medium {...knob} color={color} text={format(value)} value={flip(value)} onChange={position => setValue(flip(position))} />;
}

export default ParamKnob;
