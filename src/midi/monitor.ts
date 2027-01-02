import { decode, MackieEvent } from './mackie';

export interface MonitorLine {
  id: number;
  /** control and kind of message, e.g. touching and moving a fader are different ones */
  source: string;
  text: string;
  /** first message, and the last one if there were more */
  first: string;
  last: string;
  count: number;
}

const MAX_LINES = 500;

const toHex = (data: Iterable<number>) => Array.from(data, byte => byte.toString(16).padStart(2, '0').toUpperCase()).join(' ');

const getChannelName = (channel: number) => channel === 8 ? 'Master' : `${channel + 1}`;
const PRESSED = { true: 'pressed', false: 'released' };

/** Control and its value in words */
function describe(event: MackieEvent): [control: string, value: string] {
  switch (event.type) {
    case 'fader': return [`Fader ${getChannelName(event.channel)}`, `${(event.value * 100).toFixed(1)} %`];
    case 'touch': return [`Fader ${getChannelName(event.channel)}`, event.isPressed ? 'touched' : 'let go'];
    case 'knob': return [`Encoder ${event.channel + 1}`, `${event.steps > 0 ? '+' : ''}${event.steps}`];
    case 'jog': return ['Wheel', `${event.steps > 0 ? '+' : ''}${event.steps}`];
    case 'channelKey': {
      const name = { rec: 'Rec', solo: 'Solo', mute: 'Mute', select: 'Select', knob: 'Encoder key' }[event.key];
      return [`${name} ${event.channel + 1}`, PRESSED[`${event.isPressed}`]];
    }
    case 'key': return [event.name, PRESSED[`${event.isPressed}`]];
  }
}

/** Movements of one control are one line, otherwise a fader would fill the whole list */
const isMovement = (event: MackieEvent | null) => event === null || ['fader', 'knob', 'jog'].includes(event.type);

/** @returns a new list with the message at the end */
export function addMessage(lines: MonitorLine[], data: Uint8Array): MonitorLine[] {
  const event = decode(data);
  const [control, value] = event ? describe(event) : ['Unknown', ''];
  const hex = toHex(data);
  const last = lines.at(-1);
  // messages without a meaning only belong together when they come from the same control
  const source = event ? `${event.type} ${control}` : `Unknown ${toHex(data.slice(0, data[0] === 0xf0 ? undefined : 2))}`;
  if (last && last.source === source && isMovement(event)) {
    return [...lines.slice(0, -1), { ...last, text: [control, value].join(' ').trim(), last: hex, count: last.count + 1 }];
  }
  const line = { id: (last?.id ?? 0) + 1, source, text: [control, value].join(' ').trim(), first: hex, last: hex, count: 1 };
  return [...lines, line].slice(-MAX_LINES);
}

export const formatLine = ({ text, first, last, count }: MonitorLine) =>
  `${text.padEnd(24)} ${count > 1 ? `${first} ... ${last} (${count} messages)` : first}`;
