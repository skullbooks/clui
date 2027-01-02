import { ComponentType, useState } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import { openChannelWindow } from '../../hooks/useLinkedState';
import { AppState } from '../../interfaces/states';
import NamesPanel from './namesPanel';
import PatchPanel from './patchPanel';
import RecorderPanel from './recorderPanel';
import SettingsPanel from './settingsPanel';
import ShowsPanel from './showsPanel';

const PAGES: { title: string, Page: ComponentType<{ mixer: SoundcraftUI, appState: AppState }> }[] = [
  { title: 'Shows', Page: ShowsPanel },
  { title: 'Patch', Page: PatchPanel },
  { title: 'Names', Page: NamesPanel },
  { title: 'Recorder', Page: RecorderPanel },
  { title: 'Settings', Page: SettingsPanel },
];

/** Needed most often, so the system view starts with it */
const FIRST_PAGE = PAGES.findIndex(({ Page }) => Page === RecorderPanel);

/** Everything that is prepared before a show */
function SystemView({ mixer, appState }: { mixer: SoundcraftUI, appState: AppState }) {
  const [page, setPage] = useState(FIRST_PAGE);
  const { Page } = PAGES[page];
  return (
    <div className='system-view'>
      <nav className='toolbar' aria-label='System pages'>
        {PAGES.map(({ title }, i) => <Button key={title} lit={i === page} onPress={() => setPage(i)}>{title}</Button>)}
        <span className='toolbar-space' />
        <Button onPress={openChannelWindow}>Open channel window</Button>
      </nav>
      <Page mixer={mixer} appState={appState} />
    </div>
  );
}

export default SystemView;
