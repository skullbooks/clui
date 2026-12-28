import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';

/** Client without any library, to see exactly what a mixer sends */
export class TestClient {
  readonly state: Record<string, string | number> = {};
  /** Everything except meters and heartbeats */
  messages: string[] = [];
  meters = '';
  heartbeats = 0;
  private readonly socket: WebSocket;
  private readonly keepAlive: NodeJS.Timeout;

  /** @param replyTime ms to wait for replies */
  constructor(port: number, private readonly replyTime = 600) {
    this.socket = new WebSocket(`ws://localhost:${port}`);
    this.keepAlive = setInterval(() => this.send('ALIVE'), 1000);
    this.socket.onmessage = ({ data }) => String(data).split('\n').forEach(line => this.receive(line.replace(/^3:::/, '')));
  }

  private receive(message: string) {
    const [type, path, ...rest] = message.split('^');
    if (type === 'VU2') this.meters = path;
    else if (type === 'RTA') this.heartbeats++;
    else if (/^(\d::|VUA|$)/.test(type)) return;
    else this.messages.push(message);
    if (type === 'SETD') this.state[path] = Number(rest[0]);
    if (type === 'SETS') this.state[path] = rest.join('^');
  }

  send(message: string) {
    if (this.socket.readyState === WebSocket.OPEN) this.socket.send(`3:::${message}`);
  }

  /** Send a message and return everything that arrives in the next moment */
  async request(message: string, ms = this.replyTime) {
    this.messages = [];
    this.send(message);
    await wait(ms);
    return this.messages;
  }

  close() {
    clearInterval(this.keepAlive);
    this.socket.close();
  }
}

export const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** The mock and the real mixer must both pass this. Expects that the show CLUI with the snapshot Base is loaded. */
export function describeMixerContract(replyTime: number, start: () => Promise<{ port: number, stop: () => Promise<void> }>) {
  describe('mixer protocol', () => {
    let mixer: Awaited<ReturnType<typeof start>>;
    let client: TestClient;
    let other: TestClient;

    beforeAll(async () => {
      mixer = await start();
      client = new TestClient(mixer.port, replyTime);
      other = new TestClient(mixer.port, replyTime);
      await vi.waitFor(() => expect(Object.keys(client.state).length).toBeGreaterThan(6000), { timeout: 5000 });
      await wait(500);
    });

    afterAll(async () => {
      await client.request('LOADSNAPSHOT^CLUI^Base');
      await client.request('DELETESNAPSHOT^CLUI^test-contract');
      await client.request('DELETESNAPSHOT^CLUI^test-renamed');
      client.close();
      other.close();
      await mixer.stop();
    });

    test('is an Ui24R with the test show', () => {
      expect(client.state).toMatchObject({ model: 'ui24', 'var.currentShow': 'CLUI' });
    });

    test('sends meters and a constant heartbeat', async () => {
      const bytes = Buffer.from(client.meters, 'base64');
      expect([...bytes.subarray(0, 8)]).toEqual([24, 2, 6, 4, 10, 2, 2, 0]);
      expect(bytes).toHaveLength(306);
      const before = client.heartbeats;
      await wait(1000);
      expect(client.heartbeats - before).toBeGreaterThan(5);
    });

    test('sends changes to the other clients, but not back', async () => {
      other.messages = [];
      expect(await client.request('SETD^i.22.mix^0.31')).toEqual([]);
      expect(other.messages).toEqual(['SETD^i.22.mix^0.31']);
    });

    test('saves, lists, loads, renames and deletes snapshots', async () => {
      await client.request('SETD^i.22.mix^0.31');
      expect(await client.request('SAVESNAPSHOT^CLUI^test-contract')).toEqual(['UPDATE_SHOWS', 'SETS^var.currentSnapshot^test-contract']);
      expect(await client.request('SNAPSHOTLIST^CLUI')).toEqual(['SNAPSHOTLIST^CLUI^Base^test-contract']);

      await client.request('SETD^i.22.mix^0.62');
      other.messages = [];
      const loaded = await client.request('LOADSNAPSHOT^CLUI^test-contract', 2 * replyTime);
      expect(loaded).toContain('MSG^$SNAPLOAD^test-contract');
      expect(loaded.filter(message => message.startsWith('SETD'))).toEqual(['SETD^i.22.mix^0.31']);
      expect(other.messages).toContain('SETD^i.22.mix^0.31');

      await client.request('RENAMESNAPSHOT^CLUI^test-contract^CLUI^test-renamed');
      expect(await client.request('SNAPSHOTLIST^CLUI')).toEqual(['SNAPSHOTLIST^CLUI^Base^test-renamed']);
      await client.request('DELETESNAPSHOT^CLUI^test-renamed');
      expect(await client.request('SNAPSHOTLIST^CLUI')).toEqual(['SNAPSHOTLIST^CLUI^Base']);
    });
  });
}
