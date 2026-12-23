import React from 'react';
import ReactDOM from 'react-dom/client';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import App from './App';

const mixer = new SoundcraftUI(import.meta.env.VITE_MIXER_IP);

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App mixer={mixer} />
  </React.StrictMode>
);
