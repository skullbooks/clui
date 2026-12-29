import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import { useSwitch } from '../../hooks/useParam';
import { formatDB, formatRatio, toDeEsserFrequency, toRatio, toThresholdDB } from '../../utils/dynamics';
import { formatFrequency } from '../../utils/format';
import ParamKnob from './paramKnob';

/** Not used by the bands, the filter or the spectrum */
export const DE_ESSER_COLOR = '#d4e157';

/** Compresses only the high frequencies of a voice. The mixer has it on the inputs only. */
function DeEsserColumn({ mixer, channelId }: { mixer: SoundcraftUI, channelId: string }) {
  const path = `${channelId}.deesser`;
  const [enabled, toggle] = useSwitch(mixer, `${path}.enabled`);
  return (
    <div className='eq-column' style={{ borderTopColor: DE_ESSER_COLOR }} role='group' aria-label='De-esser'>
      <strong>De-esser</strong>
      <div className='button-row'>
        <ParamKnob mixer={mixer} path={`${path}.freq`} label='De-esser Frequency' caption='Freq' leds='point' color={DE_ESSER_COLOR} format={value => formatFrequency(toDeEsserFrequency(value))} />
        <ParamKnob mixer={mixer} path={`${path}.threshold`} label='De-esser Threshold' caption='Thresh' color={DE_ESSER_COLOR} format={value => formatDB(toThresholdDB(value))} />
      </div>
      <div className='button-row de-esser-row'>
        <Button label='De-esser ON' lit={enabled} color='green' onPress={toggle}>IN</Button>
        <ParamKnob mixer={mixer} path={`${path}.ratio`} label='De-esser Ratio' caption='Ratio' reversed color={DE_ESSER_COLOR} format={value => formatRatio(toRatio(value))} />
      </div>
    </div>
  );
}

export default DeEsserColumn;
