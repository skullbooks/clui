import { describeMixerContract } from '../mock-mixer/contract';
import { startGuardedProxy } from './proxy.mjs';

const PORT = 8093;
describeMixerContract(600, async () => ({ port: PORT, stop: (await startGuardedProxy(PORT, console.log)).stop }));
