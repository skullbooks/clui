import { afterAll, beforeAll, expect, test } from 'vitest';
import { parseMeters } from '../../src/utils/meters';
import { getMuteState } from '../../src/utils/muteState';
import { TestClient, wait } from '../mock-mixer/contract';
import { startGuardedProxy } from './proxy.mjs';

/*
 * Compares src/utils/muteState.ts with what the mixer really does. The signal is the noise of an open preamp:
 * input 1 goes to sub 1, AUX 1 and FX 1, and the meters after the faders show what is muted.
 */
const PORT = 8092;
const UNITY = 0.7647058824;
const SILENT = -80;

let proxy: Awaited<ReturnType<typeof startGuardedProxy>>;
let mixer: TestClient;

const set = (values: Record<string, number>) => {
  Object.assign(mixer.state, values);
  Object.entries(values).forEach(([path, value]) => mixer.send(`SETD^${path}^${value}`));
};

beforeAll(async () => {
  proxy = await startGuardedProxy(PORT, console.log);
  mixer = new TestClient(PORT);
  await wait(1500);
  set({
    mgmask: 0, 'hw.0.gain': 1, 'i.0.gate.enabled': 0, 'i.0.mix': UNITY, 'i.0.mgmask': 1, 'i.0.vca': 0, 'i.0.subgroup': 0,
    'v.0.mix': UNITY, 'v.0.mgmask': 2, 's.0.mix': UNITY, 'a.0.mix': 1, 'f.0.mix': 1,
    'i.0.aux.0.value': 1, 'i.0.aux.0.post': 0, 'i.0.fx.0.value': 1,
  });
});

afterAll(async () => {
  await mixer.request('LOADSNAPSHOT^CLUI^Base', 1000);
  mixer.close();
  await proxy.stop();
});

const FORCE_ALL = { 'i.0.forceunmute': 1, 's.0.forceunmute': 1, 'a.0.forceunmute': 1, 'f.0.forceunmute': 1 };

test.each<[string, Record<string, number>]>([
  ['nothing', {}],
  ['channel mute', { 'i.0.mute': 1 }],
  ['channel mute, forced open', { 'i.0.mute': 1, 'i.0.forceunmute': 1 }],
  ['mute group', { mgmask: 1 }],
  ['mute group, forced open', { mgmask: 1, 'i.0.forceunmute': 1 }],
  ['VCA', { 'v.0.mute': 1 }],
  ['VCA in a mute group', { mgmask: 2 }],
  ['VCA in a mute group, VCA forced open', { mgmask: 2, 'v.0.forceunmute': 1 }],
  ['MUTE FX', { mgmask: 1 << 22 }],
  ['MUTE ALL', { mgmask: 1 << 23 }],
  ['MUTE ALL, only input forced open', { mgmask: 1 << 23, 'i.0.forceunmute': 1 }],
  ['MUTE ALL, all forced open', { mgmask: 1 << 23, ...FORCE_ALL }],
])('%s', async (_, values) => {
  set({ mgmask: 0, 'i.0.mute': 0, 'v.0.mute': 0, 'v.0.forceunmute': 0, 'i.0.forceunmute': 0, 's.0.forceunmute': 0, 'a.0.forceunmute': 0, 'f.0.forceunmute': 0, ...values });
  await wait(1300); // until the tail of the reverb is gone
  const meters = parseMeters(mixer.meters);
  const isOn = (id: string) => getMuteState(mixer.state, id) === 'on';

  const expected = { 'i.0': isOn('i.0'), 's.0': isOn('i.0') && isOn('s.0'), 'a.0': isOn('i.0') && isOn('a.0'), 'f.0': isOn('i.0') && isOn('f.0') };
  expect(Object.fromEntries(Object.keys(expected).map(id => [id, meters[id].post > SILENT]))).toEqual(expected);
});
