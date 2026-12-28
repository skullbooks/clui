// @vitest-environment node
import { expect, test } from 'vitest';
import { describeMixerContract, TestClient, wait } from './contract';
import { startMockMixer } from './server.mjs';

const PORT = 8090;
describeMixerContract(50, async () => ({ port: PORT, stop: (await startMockMixer(PORT)).stop }));

test('checks do not start and change nothing while somebody uses the mixer', async () => {
  const mixer = await startMockMixer(PORT + 1);
  mixer.state['var.currentState'] = 2; // the player is running
  const client = new TestClient(PORT + 1, 50);
  await wait(300);
  await expect(client.remember()).rejects.toThrow('Somebody is using the mixer');
  await client.restore();
  expect(mixer.messages).toEqual([]);
  client.close();
  await mixer.stop();
});
