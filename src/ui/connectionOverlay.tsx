import { Connection } from '../hooks/useConnection';
import { getMixerAddress } from '../utils/settings';
import AddressForm from './addressForm';

/** Covers the controls while there is no connection, because they would show and change old values */
function ConnectionOverlay({ connection }: { connection: Connection }) {
  if (connection === 'online') return null;

  return (
    <div className={`overlay connection ${connection}`} role='alert'>
      <section className='panel'>
        <h1>{connection === 'lost' ? 'Connection lost' : 'Connecting'}</h1>
        <p>{connection === 'lost'
          ? 'The mixer keeps playing with its last settings. Controls are locked until it answers again.'
          : `Waiting for the mixer at ${getMixerAddress()}`}</p>
        <AddressForm />
      </section>
    </div>
  );
}

export default ConnectionOverlay;
