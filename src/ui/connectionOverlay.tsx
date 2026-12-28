import { useState } from 'react';
import Button from '../components/button';
import { Connection } from '../hooks/useConnection';
import { getMixerAddress, saveMixerAddress } from '../utils/settings';

/** Covers the controls while there is no connection, because they would show and change old values */
function ConnectionOverlay({ connection }: { connection: Connection }) {
  const [address, setAddress] = useState(getMixerAddress);
  if (connection === 'online') return null;

  const save = () => {
    saveMixerAddress(address);
    // the connection is created once at the start
    window.location.reload();
  };

  return (
    <div className={`overlay ${connection}`} role='alert'>
      <section className='panel'>
        <h1>{connection === 'lost' ? 'Connection lost' : 'Connecting'}</h1>
        <p>{connection === 'lost'
          ? 'The mixer keeps playing with its last settings. Controls are locked until it answers again.'
          : `Waiting for the mixer at ${getMixerAddress()}`}</p>
        <form onSubmit={e => { e.preventDefault(); save(); }}>
          <label>Mixer address <input className='text-field' value={address} onChange={e => setAddress(e.target.value)} /></label>
          <Button onPress={save}>Connect</Button>
        </form>
      </section>
    </div>
  );
}

export default ConnectionOverlay;
