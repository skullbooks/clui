/**
 * Mock Soundcraft Ui24R for development and tests without hardware.
 *
 * Usage: pnpm mock-mixer [<port>] (default port: 8088)
 *
 * It speaks the part of the mixer protocol that soundcraft-ui-connection needs:
 * - on connect, the client gets the complete mixer state as SETD/SETS lines
 * - SETD/SETS messages from a client update the state and go to all OTHER clients
 *   (like the real mixer, the sender gets no echo)
 * - snapshots and cues can be saved, loaded, renamed and deleted
 * - meters stay silent until a test calls setMeter()
 * It does not simulate audio, shows other than the loaded one, or players.
 * contract.ts checks that the mock and the real mixer behave the same.
 *
 * state-ui24r.json is a state dump of a real Ui24R, taken from
 * https://github.com/fmalcher/soundcraft-ui (MIT license).
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

const PREFIX = '3:::';
const HEARTBEAT_MS = 100;
/** Channels per type in a VU2 message: input, player, sub, fx, aux, master, line, and the bytes per channel */
const METER_LAYOUT = [['i', 24, 6], ['p', 2, 6], ['s', 6, 7], ['f', 4, 7], ['a', 10, 5], ['m', 2, 5], ['l', 2, 6]];
/** No gain reduction and gate open */
const IDLE_DYNAMICS = 247;
const STATE_FILE = new URL('./state-ui24r.json', import.meta.url);

/**
 * @param {string} path
 * @param {string | number} value
 */
const toMessage = (path, value) => `${typeof value === 'number' ? 'SETD' : 'SETS'}^${path}^${value}`;

/**
 * Start a mock mixer with a fresh state.
 * @param {number} port
 * @param {(line: string) => void} [log]
 */
export async function startMockMixer(port, log = () => {}) {
  /** @type {Record<string, string | number>} */
  const state = JSON.parse(readFileSync(STATE_FILE, 'utf8'));
  /** All SETD/SETS messages received from clients
   * @type {string[]} */
  const messages = [];
  const server = new WebSocketServer({ port });
  state['var.currentShow'] = 'CLUI';
  state['var.currentSnapshot'] = 'Base';
  state['var.currentCue'] = '';
  /** @type {Record<'SNAPSHOT' | 'CUE', Map<string, Record<string, string | number>>>} */
  const saved = { SNAPSHOT: new Map([['Base', { ...state }]]), CUE: new Map() };

  // header with the channel counts, then the channels
  const meters = Buffer.alloc(8 + METER_LAYOUT.reduce((sum, [, count, length]) => sum + Number(count) * Number(length), 0));
  /** @type {Record<string, [offset: number, length: number]>} */
  const meterOffsets = {};
  let nextOffset = 8;
  METER_LAYOUT.forEach(([type, count, length], position) => {
    meters[position] = Number(count);
    for (let i = 0; i < Number(count); i++, nextOffset += Number(length)) {
      meterOffsets[`${type}.${i}`] = [nextOffset, Number(length)];
      meters[nextOffset + Number(length) - 1] = IDLE_DYNAMICS;
    }
  });
  const meterMessage = () => `VU2^${meters.toString('base64')}`;

  /** @param {string} message @param {WebSocket} [sender] */
  const broadcast = (message, sender) => {
    for (const client of server.clients) {
      if (client !== sender && client.readyState === WebSocket.OPEN) client.send(PREFIX + message);
    }
  };

  /** @param {string} path @param {string | number} value */
  const change = (path, value) => {
    if (state[path] === value) return;
    state[path] = value;
    broadcast(toMessage(path, value));
  };

  /**
   * @param {'SNAPSHOT' | 'CUE'} type
   * @param {string} action
   * @param {string[]} args
   * @param {WebSocket} socket
   */
  const handleShowCommand = (type, action, [show, name, , newName], socket) => {
    const list = saved[type];
    const current = type === 'CUE' ? 'var.currentCue' : 'var.currentSnapshot';
    if (show !== state['var.currentShow']) return;

    if (action === 'SAVE') {
      list.set(name, { ...state });
      broadcast('UPDATE_SHOWS');
      change(current, name);
    } else if (!list.has(name)) {
      socket.send(`${PREFIX}MSG^$ERR_${action}${type}`);
    } else if (action === 'LOAD') {
      socket.send(`${PREFIX}MSG^$SNAPLOAD^${name}`);
      // Only the differences are sent. Settings, mute group assignments and "safe" are not part of a snapshot.
      for (const [path, value] of Object.entries(list.get(name) ?? {})) {
        if (/^(var|settings)\.|\.(mgmask|safe)$/.test(path)) continue;
        const isSafe = state[`${path.split('.').slice(0, 2).join('.')}.safe`] === 1;
        if (!isSafe) change(path, value);
      }
      change('var.currentCue', '');
      change(current, name);
      broadcast('UPDATE_SHOWS');
    } else if (action === 'DELETE') {
      list.delete(name);
      broadcast('UPDATE_SHOWS');
    } else if (action === 'RENAME') {
      list.set(newName, /** @type {Record<string, string | number>} */ (list.get(name)));
      list.delete(name);
      broadcast('UPDATE_SHOWS');
    }
  };

  // the real mixer always sends something, clients use that to notice a lost connection
  const heartbeat = setInterval(() => broadcast('RTA^AAAA'), HEARTBEAT_MS);

  server.on('connection', socket => {
    log(`client connected (${server.clients.size} total)`);
    socket.send('1::');
    socket.send(PREFIX + Object.entries(state).map(([path, value]) => toMessage(path, value)).join('\n'));
    socket.send(PREFIX + meterMessage());

    socket.on('message', data => {
      const raw = data.toString();
      if (!raw.startsWith(PREFIX)) return;

      const message = raw.slice(PREFIX.length);
      const [type, path, ...rest] = message.split('^');
      const showCommand = /^(SAVE|LOAD|DELETE|RENAME)(SNAPSHOT|CUE)$/.exec(type);
      if (showCommand) {
        messages.push(message);
        log(message);
        handleShowCommand(/** @type {'SNAPSHOT' | 'CUE'} */ (showCommand[2]), showCommand[1], [path, ...rest], socket);
        return;
      }
      if (type === 'SHOWLIST') socket.send(`${PREFIX}SHOWLIST^${state['var.currentShow']}`);
      if (type === 'SNAPSHOTLIST' || type === 'CUELIST') {
        const names = path === state['var.currentShow'] ? [...saved[type === 'CUELIST' ? 'CUE' : 'SNAPSHOT'].keys()] : [];
        socket.send(`${PREFIX}${type}^${path}^${names.join('^')}`);
      }
      if (type !== 'SETD' && type !== 'SETS') return; // e.g. the ALIVE keepalive

      const value = rest.join('^');
      if (!(path in state)) log(`unknown path: ${message}`);
      state[path] = type === 'SETD' ? Number(value) : value;
      messages.push(message);
      log(message);
      broadcast(message, socket);
    });

    socket.on('close', () => log(`client disconnected (${server.clients.size} left)`));
  });

  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  return {
    state,
    messages,
    /**
     * Change a value like another client would do it
     * @param {string} path
     * @param {string | number} value
     */
    set(path, value) {
      state[path] = value;
      broadcast(toMessage(path, value));
    },
    /**
     * Set the bytes of a channel in the meter message, see src/utils/meters.ts
     * @param {string} channelId
     * @param {number[]} values
     */
    setMeter(channelId, values) {
      const [offset, length] = meterOffsets[channelId];
      values.slice(0, length).forEach((value, i) => { meters[offset + i] = value; });
      broadcast(meterMessage());
    },
    /** Like a pulled network cable: the connections stay open, but nothing arrives any more */
    freeze() {
      clearInterval(heartbeat);
    },
    /** Disconnects all clients */
    async stop() {
      clearInterval(heartbeat);
      for (const client of server.clients) client.terminate();
      await new Promise(resolve => server.close(resolve));
    },
  };
}

// started from the command line
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv[2] ?? 8088);
  await startMockMixer(port, console.log);
  console.log(`Mock Ui24R listening on ws://localhost:${port}`);
}
