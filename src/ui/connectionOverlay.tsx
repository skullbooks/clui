import { Connection } from '../hooks/useConnection';
import { formatMixer } from '../utils/settings';
import AddressForm from './addressForm';

/** Covers the controls while there is no connection, because they would show and change old values */
function ConnectionOverlay({ connection, address }: { connection: Connection, address: string }) {
  if (connection === 'online') return null;

  return (
    <div className={`overlay connection ${connection}`} role='alert'>
      <section className='panel'>
        {!address ? <>
          <h1>Connect to a mixer</h1>
          <p>Enter the IP address of the Ui24R. This device must be in the same network.</p>
        </> : connection === 'lost' ? <>
          <h1>Connection lost</h1>
          <p>The mixer keeps playing with its last settings. Controls are locked until it answers again.</p>
        </> : <>
          <h1>Connecting</h1>
          <p>Waiting for the mixer at {formatMixer(address)}</p>
        </>}
        <AddressForm />
      </section>
    </div>
  );
}

export default ConnectionOverlay;
