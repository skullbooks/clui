import { useState } from 'react';
import Button from '../components/button';
import { useKnownMixers } from '../hooks/useKnownMixers';
import { getMixerAddress, saveMixerAddress, toHost } from '../utils/settings';

export function connectTo(address: string) {
  saveMixerAddress(address);
  // the connection is created once at the start
  window.location.reload();
}

/** Address of the mixer, typed in or picked from the ones that this browser was connected to */
function AddressForm() {
  const [address, setAddress] = useState(getMixerAddress);
  const [isOpen, setIsOpen] = useState(false);
  const mixers = useKnownMixers();
  const canConnect = !!toHost(address);
  return (
    <form className='address-form' onSubmit={e => { e.preventDefault(); if (canConnect) connectTo(address); }}
      onKeyDown={e => { if (e.key === 'Escape') setIsOpen(false); }}>
      <label>Mixer address <input className='text-field' placeholder='192.168.1.50' autoComplete='off' autoCapitalize='off' spellCheck={false}
        value={address} onChange={e => { setAddress(e.target.value); setIsOpen(false); }} /></label>
      {mixers.length > 0 && <Button label='Known mixers' className='dropdown-button' lit={isOpen} onPress={() => setIsOpen(!isOpen)}>▾</Button>}
      <Button disabled={!canConnect} onPress={() => connectTo(address)}>Connect</Button>
      {isOpen && <>
        <div className='dropdown-backdrop' onPointerDown={() => setIsOpen(false)} />
        <div className='dropdown list-items' role='group' aria-label='Known mixers'>
          {mixers.map(mixer => <Button key={mixer.address} onPress={() => { setAddress(mixer.address); setIsOpen(false); }}>
            <span>{mixer.name || mixer.address}</span>{mixer.name && <small>{mixer.address}</small>}
          </Button>)}
        </div>
      </>}
    </form>
  );
}

export default AddressForm;
