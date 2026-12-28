import { useEffect, useState } from 'react';
import { ConnectionStatus, SoundcraftUI } from 'soundcraft-ui-connection';

export type Connection = 'connecting' | 'online' | 'lost';

/** `online` as soon as the mixer sent its state, so that no control shows or changes an old value */
export function useConnection(mixer: SoundcraftUI): Connection {
  const [connection, setConnection] = useState<Connection>('connecting');

  useEffect(() => {
    const status = mixer.status$.subscribe(({ type }) => {
      if (type === ConnectionStatus.Close || type === ConnectionStatus.Error) {
        setConnection(current => current === 'online' ? 'lost' : current);
      }
    });
    const values = mixer.conn.inbound$.subscribe(message => {
      if (message.startsWith('SET')) setConnection('online');
    });
    return () => { status.unsubscribe(); values.unsubscribe(); };
  }, [mixer]);

  return connection;
}
