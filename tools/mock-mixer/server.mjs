/**
 * Mock Soundcraft Ui24R for development and tests without hardware.
 *
 * Usage: pnpm mock-mixer [<port>] (default port: 8088)
 *
 * It speaks the part of the mixer protocol that soundcraft-ui-connection needs:
 * - on connect, the client gets the complete mixer state as SETD/SETS lines
 * - SETD/SETS messages from a client update the state and go to all OTHER clients
 *   (like the real mixer, the sender gets no echo)
 * It does not simulate audio, VU meters, shows or players.
 *
 * state-ui24r.json is a state dump of a real Ui24R, taken from
 * https://github.com/fmalcher/soundcraft-ui (MIT license).
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

const PREFIX = '3:::';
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

  /** @param {string} message @param {WebSocket} [sender] */
  const broadcast = (message, sender) => {
    for (const client of server.clients) {
      if (client !== sender && client.readyState === WebSocket.OPEN) client.send(PREFIX + message);
    }
  };

  server.on('connection', socket => {
    log(`client connected (${server.clients.size} total)`);
    socket.send('1::');
    socket.send(PREFIX + Object.entries(state).map(([path, value]) => toMessage(path, value)).join('\n'));

    socket.on('message', data => {
      const raw = data.toString();
      if (!raw.startsWith(PREFIX)) return;

      const message = raw.slice(PREFIX.length);
      const [type, path, ...rest] = message.split('^');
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
    /** Disconnects all clients */
    async stop() {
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
