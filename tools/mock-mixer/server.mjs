/**
 * Mock Soundcraft Ui24R for development without hardware.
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
import { WebSocketServer, WebSocket } from 'ws';

const PREFIX = '3:::';
const port = Number(process.argv[2] ?? 8088);
const state = JSON.parse(readFileSync(new URL('./state-ui24r.json', import.meta.url), 'utf8'));

const toMessage = ([path, value]) =>
  `${typeof value === 'number' ? 'SETD' : 'SETS'}^${path}^${value}`;

const server = new WebSocketServer({ port });

server.on('connection', socket => {
  console.log(`client connected (${server.clients.size} total)`);
  socket.send('1::');
  socket.send(PREFIX + Object.entries(state).map(toMessage).join('\n'));

  socket.on('message', data => {
    const raw = data.toString();
    if (!raw.startsWith(PREFIX)) return;

    const message = raw.slice(PREFIX.length);
    const [type, path, ...rest] = message.split('^');
    if (type !== 'SETD' && type !== 'SETS') return; // e.g. the ALIVE keepalive

    const value = rest.join('^');
    if (!(path in state)) console.warn(`unknown path: ${message}`);
    state[path] = type === 'SETD' ? Number(value) : value;
    console.log(message);

    for (const client of server.clients) {
      if (client !== socket && client.readyState === WebSocket.OPEN) client.send(raw);
    }
  });

  socket.on('close', () => console.log(`client disconnected (${server.clients.size} left)`));
});

server.on('listening', () => console.log(`Mock Ui24R listening on ws://localhost:${port}`));
