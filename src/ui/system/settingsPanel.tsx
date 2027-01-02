import { ChangeEvent, useState, useSyncExternalStore } from 'react';
import { SoundcraftUI } from 'soundcraft-ui-connection';
import { version } from '../../../package.json';
import Button from '../../components/button';
import List from '../../components/list';
import { AppState } from '../../interfaces/states';
import { CONFIGS_KEY, deleteConfig, loadConfig, parseConfigFile, parseConfigs, saveConfig, toConfigFile } from '../../utils/configStore';
import { getLayout, saveLayout } from '../../utils/layoutStore';
import { readText, subscribeStorage } from '../../utils/storage';
import { ConfirmDialog, NameDialog } from '../dialogs';
import { UserKeys } from '../userKey';
import ControllerPanel from './controllerPanel';
import MixersPanel from './mixersPanel';

function download(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

/** Banks, bank names and user keys of this app. The mixer does not know them. */
function SettingsPanel({ mixer, appState }: { mixer: SoundcraftUI, appState: AppState }) {
  const text = useSyncExternalStore(subscribeStorage, () => readText(CONFIGS_KEY));
  const names = Object.keys(parseConfigs(text));
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked !== null && names.includes(picked) ? picked : null;
  const [dialog, setDialog] = useState<'load' | 'replace' | 'delete' | 'saveAs' | 'reset' | null>(null);
  const [message, setMessage] = useState('');
  const close = () => setDialog(null);

  const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const layout = parseConfigFile(await file.text());
    // the same file can be selected again
    input.value = '';
    if (layout) saveLayout(layout);
    setMessage(layout ? `Loaded ${file.name}` : `${file.name} is not a layout of this app`);
  };

  return (
    <section className='panel settings-panel' aria-label='Settings'>
      <div className='settings-columns'>
        <div className='settings-column'>
          <div>
            <h2>Layouts</h2>
            <p>Banks, bank names and user keys. They are stored in this browser, not in the mixer. Use a file to move them to another computer.</p>
            <div className='shows-lists'>
              <List title='Saved layouts' items={names} selected={selected} onSelect={setPicked} />
              <div className='list-actions' role='group' aria-label='Layout actions'>
                <Button disabled={!selected} onPress={() => setDialog('load')}>Load</Button>
                <Button disabled={!selected} onPress={() => setDialog('replace')}>Save</Button>
                <Button onPress={() => setDialog('saveAs')}>Save as</Button>
                <Button disabled={!selected} onPress={() => setDialog('delete')}>Delete</Button>
                <Button onPress={() => setDialog('reset')}>Reset</Button>
                <Button onPress={() => download(toConfigFile(getLayout()), 'clui-layout.json')}>Export file</Button>
                <label className='button file-button'>Import file<input type='file' accept='.json,application/json' onChange={e => void importFile(e)} /></label>
                <small role='status'>{message}</small>
              </div>
            </div>
          </div>
          <div>
            <h2>User keys</h2>
            <p>Press a key to choose what it does.</p>
            {([['Fader view', 'userKeys'], ['Channel view', 'channelKeys']] as const).map(([title, set]) =>
              <div key={set} className='key-row' role='group' aria-label={`User keys of the ${title.toLowerCase()}`}>
                <span>{title}</span>
                <UserKeys mixer={mixer} set={set} appState={appState} isSetup />
              </div>)}
          </div>
        </div>
        <div className='settings-column'>
          <MixersPanel current={mixer.options.targetIP} />
          <ControllerPanel />
        </div>
      </div>
      <small>clui {version}</small>
      {dialog === 'saveAs' && <NameDialog title='Save layout as' onClose={close} check={name => names.includes(name) ? 'This name exists already' : null}
        onSave={name => { saveConfig(name, getLayout()); setPicked(name); }} />}
      {dialog === 'reset' && <ConfirmDialog title='Reset layout' text='Replace the current banks and user keys with the default ones? Saved layouts stay.' action='Reset' onClose={close} onConfirm={() => saveLayout(null)} />}
      {selected && dialog === 'load' && <ConfirmDialog title='Load layout' text={`Replace the current banks and user keys with "${selected}"?`} action='Load' onClose={close} onConfirm={() => saveLayout(loadConfig(selected))} />}
      {selected && dialog === 'replace' && <ConfirmDialog title='Save layout' text={`Replace "${selected}" with the current banks and user keys?`} action='Replace' onClose={close} onConfirm={() => saveConfig(selected, getLayout())} />}
      {selected && dialog === 'delete' && <ConfirmDialog title='Delete layout' text={`Delete "${selected}"?`} action='Delete' onClose={close} onConfirm={() => deleteConfig(selected)} />}
    </section>
  );
}

export default SettingsPanel;
