import { ReactNode, useEffect, useState } from 'react';
import { MtkState, PlayerState, SoundcraftUI } from 'soundcraft-ui-connection';
import Button from '../../components/button';
import List from '../../components/list';
import { useObservable } from '../../hooks/useObservable';
import { useParam, useSwitch } from '../../hooks/useParam';
import { ALL_CHANNELS, formatChannelId } from '../../utils/channels';
import { formatTime } from '../../utils/format';

function Time({ elapsed, length }: { elapsed: number, length: number }) {
  return (
    <div className='time'>
      <span>{formatTime(elapsed)}</span>
      <progress max={Math.max(length, 1)} value={Math.max(0, Math.min(elapsed, length))} aria-label='Position' />
      <span>{formatTime(length)}</span>
    </div>
  );
}

function Transport({ isPlaying, isPaused, disabled, player, children }: {
  isPlaying: boolean, isPaused: boolean, disabled?: boolean, player: { play: () => void, pause: () => void, stop: () => void }, children?: ReactNode
}) {
  return (
    <div className='toolbar'>
      <Button label='Play' lit={isPlaying} color='green' disabled={disabled} onPress={() => player.play()}>▶</Button>
      <Button label='Pause' lit={isPaused} color='yellow' disabled={disabled} onPress={() => player.pause()}>❚❚</Button>
      <Button label='Stop' disabled={disabled} onPress={() => player.stop()}>■</Button>
      {children}
    </div>
  );
}

function StereoPanel({ mixer }: { mixer: SoundcraftUI }) {
  const { player, recorderDualTrack: recorder } = mixer;
  const state = useObservable(player.state$, PlayerState.Stopped);
  const playlist = useObservable(player.playlist$, '');
  const track = useObservable(player.track$, '');
  const elapsed = useObservable(player.elapsedTime$, 0);
  const length = useObservable(player.length$, 0);
  const playlists = useObservable(player.playlistsWithTracks$, {});
  const isRecording = useObservable(recorder.recording$, false);
  const isBusy = useObservable(recorder.busy$, false);
  const [hasDrive] = useParam(mixer, 'var.present', 1);
  const [picked, setPicked] = useState<string | null>(null);
  const shown = picked !== null && picked in playlists ? picked : (playlist in playlists) ? playlist : Object.keys(playlists)[0] ?? '';
  useEffect(() => player.refreshPlaylists(), [player]);

  return (
    <section className='panel recorder-panel' aria-label='Stereo player and recorder'>
      <h2>Stereo USB</h2>
      <div className='track-name'>{hasDrive ? track || 'No track' : 'No USB drive'}</div>
      <Time elapsed={elapsed} length={length} />
      <Transport isPlaying={state === PlayerState.Playing} isPaused={state === PlayerState.Paused} player={player}>
        <Button label='Previous track' onPress={() => player.prev()}>|◀</Button>
        <Button label='Next track' onPress={() => player.next()}>▶|</Button>
        <Button label='Record stereo' lit={isRecording} color='red' disabled={isBusy || !hasDrive} onPress={() => recorder.recordToggle()}>● REC</Button>
      </Transport>
      <div className='shows-lists'>
        <List title='Playlists' items={Object.keys(playlists)} selected={shown} current={playlist} onSelect={setPicked} />
        <List title='Tracks' items={playlists[shown] ?? []} selected={shown === playlist ? track : null} onSelect={name => player.loadTrack(shown, name)} />
      </div>
    </section>
  );
}

function ArmButton({ mixer, channelId, disabled }: { mixer: SoundcraftUI, channelId: string, disabled: boolean }) {
  const [isArmed, toggle] = useSwitch(mixer, `${channelId}.mtkrec`);
  const [name] = useParam(mixer, `${channelId}.name`, '');
  const text = formatChannelId(channelId);
  return <Button className='named-button' label={`Record ${text}`} lit={isArmed} color='red' disabled={disabled} onPress={toggle}><span>{text}</span>{name && <small>{name}</small>}</Button>;
}

/** The multitrack recorder has 22 tracks: channels 1 to 20 and the line input */
const TRACKS = ALL_CHANNELS.filter(id => /^i\.(1?\d)$|^l\./.test(id));

function MultitrackPanel({ mixer }: { mixer: SoundcraftUI }) {
  const recorder = mixer.recorderMultiTrack;
  const state = useObservable(recorder.state$, MtkState.Stopped);
  const session = useObservable(recorder.session$, '');
  const elapsed = useObservable(recorder.elapsedTime$, 0);
  const length = useObservable(recorder.length$, 0);
  const isRecording = useObservable(recorder.recording$, false);
  const isBusy = useObservable(recorder.busy$, false);
  const recordingTime = useObservable(recorder.recordingTime$, 0);
  const [hasDrive] = useParam(mixer, 'var.mtk.present', 1);

  return (
    <section className='panel recorder-panel' aria-label='Multitrack recorder'>
      <h2>Multitrack USB</h2>
      <div className='track-name'>{!hasDrive ? 'No USB drive' : isRecording ? `Recording ${formatTime(recordingTime)}` : `Session ${session || '-'}`}</div>
      <Time elapsed={elapsed} length={length} />
      <Transport isPlaying={state === MtkState.Playing} isPaused={state === MtkState.Paused} disabled={isRecording || !hasDrive} player={recorder}>
        <Button label='Record multitrack' lit={isRecording} color='red' disabled={isBusy || !hasDrive || state !== MtkState.Stopped} onPress={() => recorder.recordToggle()}>● REC</Button>
      </Transport>
      <div className='picker-title'>Tracks to record</div>
      <div className='track-grid'>{TRACKS.map(id => <ArmButton key={id} mixer={mixer} channelId={id} disabled={isRecording} />)}</div>
    </section>
  );
}

function RecorderPanel({ mixer }: { mixer: SoundcraftUI }) {
  return <div className='recorder-row'><StereoPanel mixer={mixer} /><MultitrackPanel mixer={mixer} /></div>;
}

export default RecorderPanel;
