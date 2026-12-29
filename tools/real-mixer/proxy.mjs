/**
 * Guarded access to the real mixer: a websocket proxy that only forwards what guard.mjs allows.
 * Everything that is not a person using the app connects here, never to the mixer itself.
 *
 * Usage: pnpm real-mixer [<port>] (default port: 8098). The address of the mixer is VITE_MIXER_IP in
 * .env.development.local, like for the app. MIXER_IP in the environment wins.
 */
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';
import { WebSocket, WebSocketServer } from 'ws';
import { checkMessage } from './guard.mjs';

const PREFIX = '3:::';
const ENV_FILE = new URL('../../.env.development.local', import.meta.url);

function getMixerIp() {
  const address = process.env.MIXER_IP || (existsSync(ENV_FILE) && parseEnv(readFileSync(ENV_FILE, 'utf8')).VITE_MIXER_IP);
  if (!address) throw new Error('No address of the real mixer. Set VITE_MIXER_IP in .env.development.local, or MIXER_IP in the environment.');
  return address;
}

/**
 * @param {number} port
 * @param {(line: string) => void} [log]
 * @param {{ allowPlayerStop?: boolean }} [options] see `checkMessage()`
 */
export async function startGuardedProxy(port, log = () => {}, options = {}) {
  const mixerIp = getMixerIp();
  /** @type {string[]} */
  const rejected = [];
  const server = new WebSocketServer({ port, host: '127.0.0.1' });

  server.on('connection', (client, request) => {
    /** @type {string | undefined} */
    let currentShow;
    /** @type {string[]} messages sent before the mixer connection is open */
    const waiting = [];
    const mixer = new WebSocket(`ws://${mixerIp}${request.url}`);

    /** @param {string} raw */
    const forward = raw => {
      if (raw.startsWith(PREFIX)) {
        const message = raw.slice(PREFIX.length);
        const reason = checkMessage(message, currentShow, options);
        if (reason) {
          rejected.push(message);
          log(`REJECTED ${message}: ${reason}`);
          return;
        }
        if (message !== 'ALIVE') log(message);
      } else if (!/^\d::$/.test(raw)) {
        return;
      }
      mixer.send(raw);
    };

    mixer.on('open', () => waiting.splice(0).forEach(forward));
    mixer.on('message', data => {
      const raw = data.toString();
      if (raw.includes('var.currentShow^')) {
        currentShow = raw.split('\n').findLast(line => line.includes('SETS^var.currentShow^'))?.split('^')[2];
      }
      client.send(raw);
    });
    client.on('message', data => (mixer.readyState === WebSocket.OPEN) ? forward(data.toString()) : waiting.push(data.toString()));
    client.on('close', () => mixer.close());
    mixer.on('close', () => client.close());
    mixer.on('error', error => { log(`mixer: ${error.message}`); client.close(); });
  });

  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  return {
    /** Messages that were not forwarded */
    rejected,
    async stop() {
      for (const client of server.clients) client.terminate();
      await new Promise(resolve => server.close(resolve));
    },
  };
}

// started from the command line
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv[2] ?? 8098);
  try {
    await startGuardedProxy(port, console.log);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
  console.log(`Guarded access to ${getMixerIp()} on ws://localhost:${port}`);
}
