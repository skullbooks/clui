import React from 'react';
import ReactDOM from 'react-dom/client';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import App from './App';
import { getMixerAddress } from './utils/settings';
import { WatchdogWebSocket } from './utils/watchdogWebSocket';

const mixer = new SoundcraftUI({
  targetIP: getMixerAddress(),
  webSocketCtor: WatchdogWebSocket as unknown as typeof WebSocket,
});

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App mixer={mixer} />
  </React.StrictMode>
);
