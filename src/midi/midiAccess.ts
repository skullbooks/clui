/** Access to the MIDI devices of this computer, by the Web MIDI API of the browser */

export interface MidiDevice {
  name: string;
  input?: MIDIInput;
  output?: MIDIOutput;
}

export type MidiStatus =
  /** not asked for yet */
  | 'off'
  /** the browser asks the user */
  | 'asking'
  | 'ready'
  /** the page has another address than https or localhost */
  | 'insecure'
  | 'unsupported'
  | 'denied'
  | 'failed';

export interface MidiState { status: MidiStatus; devices: MidiDevice[] }

/**
 * Windows calls the ports of a second unit "MIDIIN2 (D 700)" and "MIDIOUT2 (D 700)", and Linux adds the word
 * in or out, so both sides of one device can have different names.
 */
const getPortKey = (name: string) => name.toLowerCase().replace(/midi(in|out)/g, 'midi').replace(/\b(in|out|input|output)\b/g, '').replace(/\s+/g, ' ').trim();

/** One entry for the input and output of a device. Devices of the same name are numbered. */
export function toDevices(inputs: Iterable<MIDIInput>, outputs: Iterable<MIDIOutput>): MidiDevice[] {
  const devices: (MidiDevice & { key: string })[] = [];
  for (const input of inputs) {
    const name = input.name || 'Unknown device';
    devices.push({ name, key: getPortKey(name), input });
  }
  for (const output of outputs) {
    const name = output.name || 'Unknown device';
    const key = getPortKey(name);
    const device = devices.find(other => other.key === key && !other.output);
    if (device) device.output = output;
    else devices.push({ name, key, output });
  }
  const counts = new Map<string, number>();
  return devices.map(({ name, input, output }) => {
    const count = (counts.get(name) ?? 0) + 1;
    counts.set(name, count);
    return { name: count > 1 ? `${name} (${count})` : name, input, output };
  });
}

let state: MidiState = { status: 'off', devices: [] };
const listeners = new Set<() => void>();

function setState(next: MidiState) {
  state = next;
  listeners.forEach(listener => listener());
}

export const getMidiState = () => state;

export function subscribeMidi(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The browser asks the user the first time */
export async function startMidi() {
  if (state.status === 'asking' || state.status === 'ready') return;
  if (!window.isSecureContext) return setState({ status: 'insecure', devices: [] });
  if (!('requestMIDIAccess' in navigator)) return setState({ status: 'unsupported', devices: [] });
  setState({ status: 'asking', devices: [] });
  try {
    // the text on the display of a controller needs sysex
    const access = await navigator.requestMIDIAccess({ sysex: true });
    const update = () => {
      const isConnected = (port: MIDIPort) => port.state === 'connected';
      setState({
        status: 'ready',
        devices: toDevices([...access.inputs.values()].filter(isConnected), [...access.outputs.values()].filter(isConnected)),
      });
    };
    // a device is plugged in or removed
    access.onstatechange = update;
    update();
  } catch (error) {
    const isDenied = error instanceof DOMException && ['NotAllowedError', 'SecurityError'].includes(error.name);
    setState({ status: isDenied ? 'denied' : 'failed', devices: [] });
  }
}

/** Starts without a question when the user agreed before */
export async function startMidiIfAllowed() {
  if (!window.isSecureContext || !('requestMIDIAccess' in navigator)) return startMidi();
  try {
    const { state: permission } = await navigator.permissions.query({ name: 'midi', sysex: true } as unknown as PermissionDescriptor);
    if (permission === 'granted') await startMidi();
  } catch {
    // the browser does not know this permission, the user has to press "Allow MIDI"
  }
}
