import { expect, test } from 'vitest';
import { getLinkedPaths } from './linkedPaths';

const linkedInputs = { 'i.4.stereoIndex': 0, 'i.5.stereoIndex': 1 };
const linkedAux = { 'a.2.stereoIndex': 0, 'a.3.stereoIndex': 1 };

test.each<[string, Record<string, number>, string, string[]]>([
  ['not linked', { 'i.4.stereoIndex': -1 }, 'i.4.gate.thresh', ['i.4.gate.thresh']],
  ['left side', linkedInputs, 'i.4.gate.thresh', ['i.4.gate.thresh', 'i.5.gate.thresh']],
  ['right side', linkedInputs, 'i.5.gate.thresh', ['i.5.gate.thresh', 'i.4.gate.thresh']],
  ['delay stays separate', linkedInputs, 'i.4.delay', ['i.4.delay']],
  ['pan stays separate', linkedInputs, 'i.4.pan', ['i.4.pan']],
  ['linked AUX', linkedAux, 'i.0.aux.2.value', ['i.0.aux.2.value', 'i.0.aux.3.value']],
  ['linked channel and AUX', { ...linkedInputs, ...linkedAux }, 'i.4.aux.2.value', ['i.4.aux.2.value', 'i.4.aux.3.value', 'i.5.aux.2.value', 'i.5.aux.3.value']],
  ['master compressor', { 'm.dyn.linked': 1 }, 'm.dyn.l.ratio', ['m.dyn.l.ratio', 'm.dyn.r.ratio']],
  ['master EQ, not linked', { 'm.eq.linked': 0 }, 'm.eq.peak.l.3', ['m.eq.peak.l.3']],
  ['VCA', {}, 'v.0.mgmask', ['v.0.mgmask']],
  ['preamp', {}, 'hw.4.phantom', ['hw.4.phantom']],
])('%s', (_, state, path, expected) => expect(getLinkedPaths(state, path)).toEqual(expected));
