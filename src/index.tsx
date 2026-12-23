import React from 'react';
import ReactDOM from 'react-dom/client';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import 'primereact/resources/themes/lara-light-indigo/theme.css';
import 'primereact/resources/primereact.min.css';
import './index.css';
import App from './App';

const mixer = new SoundcraftUI(import.meta.env.VITE_MIXER_IP);

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App mixer={mixer} />
  </React.StrictMode>
);
