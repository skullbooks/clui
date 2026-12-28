// @vitest-environment node
import { describeMixerContract } from './contract';
import { startMockMixer } from './server.mjs';

const PORT = 8094;
describeMixerContract(50, async () => ({ port: PORT, stop: (await startMockMixer(PORT)).stop }));
