import { useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import { openChannelWindow } from '../../hooks/useLinkedState';
import NamesPanel from './namesPanel';
import PatchPanel from './patchPanel';
import RecorderPanel from './recorderPanel';
import SettingsPanel from './settingsPanel';
import ShowsPanel from './showsPanel';

const PAGES = [
  { title: 'Shows', Page: ShowsPanel },
  { title: 'Patch', Page: PatchPanel },
  { title: 'Names', Page: NamesPanel },
  { title: 'Recorder', Page: RecorderPanel },
  { title: 'Settings', Page: SettingsPanel },
];

/** Everything that is prepared before a show */
function SystemView({ mixer }: { mixer: SoundcraftUI }) {
  const [page, setPage] = useState(0);
  const { Page } = PAGES[page];
  return (
    <div className='channel-view'>
      <nav className='toolbar' aria-label='System pages'>
        {PAGES.map(({ title }, i) => <Button key={title} lit={i === page} onPress={() => setPage(i)}>{title}</Button>)}
        <span className='toolbar-space' />
        <Button onPress={openChannelWindow}>Open channel window</Button>
      </nav>
      <Page mixer={mixer} />
    </div>
  );
}

export default SystemView;
