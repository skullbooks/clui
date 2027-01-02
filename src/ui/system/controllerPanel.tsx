import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { version } from '../../../package.json';
import Button from '../../components/button';
import { getResetMessages, getTestMessages, queryMessage } from '../../midi/mackie';
import { getMidiState, MidiDevice, MidiStatus, startMidi, startMidiIfAllowed, subscribeMidi } from '../../midi/midiAccess';
import { addMessage, formatLine, MonitorLine } from '../../midi/monitor';

const TEST_MS = 3000;
const IN_USE = 'The browser cannot open this device. Is it in use by another program?';

const STATUS: Record<Exclude<MidiStatus, 'ready'>, string> = {
  off: 'Press "Allow MIDI". The browser then asks for the permission.',
  asking: 'Allow the access in the browser.',
  insecure: 'MIDI only works when the address of this page is http://localhost or starts with https.',
  unsupported: 'This browser has no MIDI. Use Chrome or Edge.',
  denied: 'The access is blocked. Allow MIDI for this page with the icon beside the address in the browser, then reload.',
  failed: 'The MIDI system of this computer does not respond.',
};

const formatPort = (port?: MIDIPort) => port ? [port.name, port.manufacturer, port.version].filter(Boolean).join(', ') : 'none';

/** Everything that a device sends, to find out how it works. Nothing of it reaches the mixer. */
function Monitor({ device: { name, input, output } }: { device: MidiDevice }) {
  const [lines, setLines] = useState<MonitorLine[]>([]);
  const [message, setMessage] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const list = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (!input) return;
    const onMessage = ({ data }: MIDIMessageEvent) => { if (data) setLines(current => addMessage(current, data)); };
    input.addEventListener('midimessage', onMessage);
    input.open().catch(() => setMessage(IN_USE));
    return () => input.removeEventListener('midimessage', onMessage);
  }, [input]);

  // with braces: scrollTo() returns a promise in new browsers, which React would take for a cleanup function
  useEffect(() => { list.current?.scrollTo(0, list.current.scrollHeight); }, [lines]);

  const test = async () => {
    if (!output) return;
    setMessage('');
    setIsTesting(true);
    try {
      await output.open();
      [queryMessage(0x14), queryMessage(0x15), ...getTestMessages()].forEach(data => output.send(data));
      await new Promise(resolve => setTimeout(resolve, TEST_MS));
      getResetMessages().forEach(data => output.send(data));
    } catch {
      setMessage(IN_USE);
    }
    setIsTesting(false);
  };

  const copy = async () => {
    const header = [`clui ${version}`, navigator.userAgent, `Input: ${formatPort(input)}`, `Output: ${formatPort(output)}`, ''];
    try {
      await navigator.clipboard.writeText([...header, ...lines.map(formatLine)].join('\n'));
      setMessage('Copied');
    } catch {
      setMessage('The browser does not allow to copy');
    }
  };

  return (
    <div className='shows-lists'>
      <div className='list monitor'>
        <div className='picker-title'>Messages of {name}</div>
        <pre ref={list} role='log' aria-label='MIDI messages'>
          {lines.length ? lines.map(line => <div key={line.id}>{formatLine(line)}</div>) : 'Move a fader or press a key on the controller.'}
        </pre>
      </div>
      <div className='list-actions' role='group' aria-label='Controller actions'>
        <Button disabled={!output || isTesting} onPress={() => void test()}>Test</Button>
        <Button disabled={!lines.length} onPress={() => void copy()}>Copy list</Button>
        <Button disabled={!lines.length} onPress={() => setLines([])}>Clear</Button>
        <small role='status'>{message}</small>
      </div>
    </div>
  );
}

/** Controller with motor faders. It cannot control the mixer yet, this finds out if both understand each other. */
function ControllerPanel() {
  const { status, devices } = useSyncExternalStore(subscribeMidi, getMidiState);
  useEffect(() => void startMidiIfAllowed(), []);
  const [picked, setPicked] = useState<string | null>(null);
  const device = devices.find(({ name }) => name === picked) ?? devices.at(0);

  return (
    <section aria-label='MIDI controller'>
      <h2>MIDI controller</h2>
      {status === 'ready' ? <>
        <p>
          For controllers with the Mackie Control protocol. Select the one to check. "Test" moves its faders and lights its keys for a moment.
          The controller has no effect on the mixer yet.
        </p>
        <div className='toolbar' role='group' aria-label='MIDI devices'>
          {devices.map(({ name }) => <Button key={name} lit={name === device?.name} color='teal' onPress={() => setPicked(name)}>{name}</Button>)}
          {!devices.length && 'No MIDI device found. Switch the controller on, it then appears here.'}
        </div>
        {device && <Monitor key={device.name} device={device} />}
      </> : <>
        <p role='status'>{STATUS[status]}</p>
        {status !== 'insecure' && status !== 'unsupported' && <Button disabled={status === 'asking'} onPress={() => void startMidi()}>Allow MIDI</Button>}
      </>}
    </section>
  );
}

export default ControllerPanel;
