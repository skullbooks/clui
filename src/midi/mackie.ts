/**
 * Messages of the Mackie Control protocol (MCU), which most controllers with motor faders speak. Nothing here
 * belongs to one device. A controller has 8 channels (0-7) and maybe a master fader (8).
 *
 * References: http://www.midibox.org/dokuwiki/doku.php?id=mc_protocol_mappings,
 * https://github.com/Do-sth-sharp/libMackieControl/blob/main/doc/MackieControl.md
 */
export const CHANNELS = 8;

/** Keys that every channel has, with the note of the first channel. `knob` is a press on the encoder. */
export const CHANNEL_KEYS = { rec: 0x00, solo: 0x08, mute: 0x10, select: 0x18, knob: 0x20 };
export type ChannelKey = keyof typeof CHANNEL_KEYS;

const FIRST_TOUCH = 0x68;
/** Names as printed on a Mackie Control, by note */
const KEY_NAMES: Record<number, string> = {
  0x28: 'Track', 0x29: 'Send', 0x2a: 'Pan', 0x2b: 'Plug-in', 0x2c: 'EQ', 0x2d: 'Instrument',
  0x2e: 'Bank left', 0x2f: 'Bank right', 0x30: 'Channel left', 0x31: 'Channel right', 0x32: 'Flip', 0x33: 'Global view',
  0x34: 'Name/Value', 0x35: 'SMPTE/Beats',
  0x3e: 'MIDI tracks', 0x3f: 'Inputs', 0x40: 'Audio tracks', 0x41: 'Audio instrument', 0x42: 'Aux', 0x43: 'Busses', 0x44: 'Outputs', 0x45: 'User',
  0x46: 'Shift', 0x47: 'Option', 0x48: 'Control', 0x49: 'Alt',
  0x4a: 'Read', 0x4b: 'Write', 0x4c: 'Trim', 0x4d: 'Touch', 0x4e: 'Latch', 0x4f: 'Group',
  0x50: 'Save', 0x51: 'Undo', 0x52: 'Cancel', 0x53: 'Enter',
  0x54: 'Marker', 0x55: 'Nudge', 0x56: 'Cycle', 0x57: 'Drop', 0x58: 'Replace', 0x59: 'Click', 0x5a: 'Solo',
  0x5b: 'Rewind', 0x5c: 'Forward', 0x5d: 'Stop', 0x5e: 'Play', 0x5f: 'Record',
  0x60: 'Up', 0x61: 'Down', 0x62: 'Left', 0x63: 'Right', 0x64: 'Zoom', 0x65: 'Scrub', 0x66: 'User switch A', 0x67: 'User switch B',
};
for (let i = 0; i < 8; i++) KEY_NAMES[0x36 + i] = `F${i + 1}`;

export type MackieEvent =
  /** value from 0 to 1 */
  | { type: 'fader', channel: number, value: number }
  | { type: 'touch', channel: number, isPressed: boolean }
  /** steps to the right, negative to the left */
  | { type: 'knob', channel: number, steps: number }
  | { type: 'jog', steps: number }
  | { type: 'channelKey', key: ChannelKey, channel: number, isPressed: boolean }
  | { type: 'key', name: string, note: number, isPressed: boolean };

/** A fader sends 10 bits or more in a 14 bit number. This is its top position with 10 bits. */
const FADER_TOP = 0x3ff0;

const toSteps = (value: number) => value & 0x40 ? -(value & 0x3f) : value & 0x3f;

/** What a message of the controller means, `null` if it is not part of the protocol */
export function decode([status, data1 = 0, data2 = 0]: ArrayLike<number> & Iterable<number>): MackieEvent | null {
  const midiChannel = status & 0x0f;
  switch (status & 0xf0) {
    case 0xe0:
      return midiChannel <= CHANNELS ? { type: 'fader', channel: midiChannel, value: Math.min(1, (data2 << 7 | data1) / FADER_TOP) } : null;
    case 0xb0:
      if (midiChannel !== 0) return null;
      if (data1 >= 0x10 && data1 < 0x18) return { type: 'knob', channel: data1 - 0x10, steps: toSteps(data2) };
      return data1 === 0x3c ? { type: 'jog', steps: toSteps(data2) } : null;
    case 0x80:
    case 0x90: {
      if (midiChannel !== 0) return null;
      const isPressed = (status & 0xf0) === 0x90 && data2 > 0;
      if (data1 >= FIRST_TOUCH && data1 <= FIRST_TOUCH + CHANNELS) return { type: 'touch', channel: data1 - FIRST_TOUCH, isPressed };
      for (const key of Object.keys(CHANNEL_KEYS) as ChannelKey[]) {
        const channel = data1 - CHANNEL_KEYS[key];
        if (channel >= 0 && channel < CHANNELS) return { type: 'channelKey', key, channel, isPressed };
      }
      return KEY_NAMES[data1] ? { type: 'key', name: KEY_NAMES[data1], note: data1, isPressed } : null;
    }
    default:
      return null;
  }
}

/** Moves a motor fader, @param value from 0 to 1 */
export function faderMessage(channel: number, value: number): number[] {
  const position = Math.round(Math.min(1, Math.max(0, value)) * FADER_TOP);
  return [0xe0 | channel, position & 0x7f, position >> 7];
}

/** LED of a key */
export const ledMessage = (note: number, isOn: boolean): number[] => [0x90, note, isOn ? 0x7f : 0];

/** LED ring of an encoder as a single dot, @param position from 1 to 11, 0 is off */
export const ringMessage = (channel: number, position: number): number[] => [0xb0, 0x30 + channel, position];

/** The first unit, and an extender, which is a second unit without the keys for the whole desk */
export type DeviceId = 0x14 | 0x15;

const toSysex = (deviceId: DeviceId, ...data: number[]) => [0xf0, 0x00, 0x00, 0x66, deviceId, ...data, 0xf7];

/** Width of the display for each channel */
export const TEXT_WIDTH = 7;

/** Text on the display of a channel, @param line 0 is the upper one */
export function textMessage(deviceId: DeviceId, line: 0 | 1, channel: number, text: string): number[] {
  // the display only knows ASCII
  const plain = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^ -~]/g, '?');
  const characters = plain.slice(0, TEXT_WIDTH).padEnd(TEXT_WIDTH);
  return toSysex(deviceId, 0x12, (line * CHANNELS + channel) * TEXT_WIDTH, ...Array.from(characters, c => c.charCodeAt(0)));
}

/** Asks the controller for its type and serial number */
export const queryMessage = (deviceId: DeviceId) => toSysex(deviceId, 0x00);

const LED_KEYS = ['rec', 'solo', 'mute', 'select'] as const;
const DEVICE_IDS: DeviceId[] = [0x14, 0x15];

/** To see if a controller understands this app: faders as stairs, all keys of the channels lit, and the channel numbers on the display */
export const getTestMessages = (): number[][] => Array.from({ length: CHANNELS }, (_, channel) => [
  faderMessage(channel, (channel + 1) / (CHANNELS + 1)),
  ...LED_KEYS.map(key => ledMessage(CHANNEL_KEYS[key] + channel, true)),
  ringMessage(channel, channel + 2),
  // a unit only shows the text for its own ID
  ...DEVICE_IDS.flatMap(id => [textMessage(id, 0, channel, `CL Ui ${channel + 1}`), textMessage(id, 1, channel, `ID ${id.toString(16)}`)]),
]).flat();

/** Everything off, and the faders down */
export const getResetMessages = (): number[][] => Array.from({ length: CHANNELS }, (_, channel) => [
  faderMessage(channel, 0),
  ...LED_KEYS.map(key => ledMessage(CHANNEL_KEYS[key] + channel, false)),
  ringMessage(channel, 0),
  ...DEVICE_IDS.flatMap(id => [textMessage(id, 0, channel, ''), textMessage(id, 1, channel, '')]),
]).flat();
