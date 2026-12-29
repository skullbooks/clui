import { useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import Knob from '../../components/knob';
import { useMixerAction } from '../../hooks/useMixerState';
import { useParam } from '../../hooks/useParam';
import { formatMs } from '../../utils/dynamics';
import { ALLOWED_EFFECTS, bpmToPosition, DELAY, DELAY_NOTES, EFFECT_NAMES, EFFECT_PARAMS, getDefault, getEffectChange, getNoteMs, isDelayNote, positionToBpm } from '../../utils/effects';
import { ConfirmDialog } from '../dialogs';
import { TapKey } from '../userKey';
import ParamKnob from './paramKnob';

/** Same colours as in the Soundcraft app, by type */
const COLORS = ['var(--led-blue)', 'var(--led-yellow)', '#ce93d8', 'var(--led-green)'];

function TempoKnob({ mixer, fx }: { mixer: SoundcraftUI, fx: number }) {
  const [bpm, setBpm] = useParam(mixer, `f.${fx}.bpm`, 120);
  return <Knob medium label='Effect Tempo' caption='Tempo' text={`${Math.round(bpm)}`} value={bpmToPosition(bpm)} leds='point' color={COLORS[DELAY]}
    onChange={position => setBpm(positionToBpm(position))} />;
}

/** Delay time as a part of the tempo. It is used while the time knob is at its lowest position. */
function DelayNotes({ mixer, fx }: { mixer: SoundcraftUI, fx: number }) {
  const [time] = useParam(mixer, `f.${fx}.par1`, 0);
  const [note] = useParam(mixer, `f.${fx}.par2`, 0);
  const run = useMixerAction(mixer);
  return (
    <div className='delay-notes' role='group' aria-label='Delay note'>
      {DELAY_NOTES.map(({ text, value }) => <Button key={text} lit={isDelayNote(time, note, value)} color='yellow'
        onPress={() => run(() => [[`f.${fx}.par2`, value], [`f.${fx}.par1`, 0]])}>{text}</Button>)}
      <TapKey mixer={mixer} fx={fx} text='TAP' />
    </div>
  );
}

/** Type and settings of an effect, on the channel view of the FX */
function EffectPanel({ mixer, fx }: { mixer: SoundcraftUI, fx: number }) {
  const [type] = useParam(mixer, `f.${fx}.fxtype`, -1);
  const [, setPreset] = useParam(mixer, `f.${fx}.prname`, '');
  const [nextType, setNextType] = useState<number | null>(null);
  const [note] = useParam(mixer, `f.${fx}.par2`, 0);
  const [bpm] = useParam(mixer, `f.${fx}.bpm`, 120);
  const run = useMixerAction(mixer);
  const name = EFFECT_NAMES[type] ?? 'Off';

  return (
    <section className='panel dynamics-panel' aria-label='Effect'>
      <header>
        <strong>FX {fx + 1}</strong>
        {ALLOWED_EFFECTS[fx].map(allowed => <Button key={allowed} lit={allowed === type} onPress={() => { if (allowed !== type) setNextType(allowed); }}>{EFFECT_NAMES[allowed]}</Button>)}
      </header>
      {/* the key resets the drag of a knob that gets another function */}
      <div className='knob-grid' key={type}>
        {EFFECT_PARAMS[type]?.map(({ number, caption, leds, format }) => <ParamKnob key={number} mixer={mixer} path={`f.${fx}.par${number}`} label={`Effect ${caption}`} caption={caption}
          format={value => type === DELAY && number === 1 && value === 0 ? formatMs(getNoteMs(note, bpm)) : format(value)} leds={leds} color={COLORS[type]} resetValue={getDefault(type, number)} />)}
        {type === DELAY && <TempoKnob mixer={mixer} fx={fx} />}
      </div>
      {type === DELAY && <DelayNotes mixer={mixer} fx={fx} />}
      {nextType !== null && <ConfirmDialog title={`FX ${fx + 1}`} text={`Change ${name} to ${EFFECT_NAMES[nextType]}? The settings of this effect are lost.`} action={`Change to ${EFFECT_NAMES[nextType]}`}
        onClose={() => setNextType(null)} onConfirm={() => { setPreset(''); run(() => getEffectChange(fx, nextType)); }} />}
    </section>
  );
}

export default EffectPanel;
