import { useState } from 'react';
import Button from '../components/button';
import { getMixerAddress, saveMixerAddress } from '../utils/settings';

function AddressForm() {
  const [address, setAddress] = useState(getMixerAddress);
  const save = () => {
    saveMixerAddress(address);
    // the connection is created once at the start
    window.location.reload();
  };
  return (
    <form onSubmit={e => { e.preventDefault(); save(); }}>
      <label>Mixer address <input className='text-field' value={address} onChange={e => setAddress(e.target.value)} /></label>
      <Button onPress={save}>Connect</Button>
    </form>
  );
}

export default AddressForm;
