import { SoundcraftUI } from 'soundcraft-ui-connection';

/** ^ separates the parts of a protocol message */
export const cleanName = (name: string) => name.replace(/\^/g, '_').trim();

/** Snapshots of the mixer itself, like `* Init *`. They cannot be changed. */
export const isReserved = (name: string) => name.startsWith('*');

/**
 * Functions for shows that the library does not have. The commands are the ones of the Soundcraft app.
 * The mixer does not report changed shows, so the list is requested again.
 */
export const getShowCommands = (mixer: SoundcraftUI) => {
  const send = (...parts: string[]) => {
    mixer.conn.sendMessage(parts.join('^'));
    mixer.shows.refreshShows();
  };
  return {
    createShow: (name: string) => send('CREATESHOW', name),
    deleteShow: (name: string) => send('DELETESHOW', name),
    renameShow: (name: string, newName: string, isCurrent: boolean) => {
      send('RENAMESHOW', name, newName);
      if (isCurrent) mixer.conn.sets('var.currentShow', newName);
    },
    /** Stores what is not in a snapshot: members of the mute groups and the channels that are safe */
    saveShow: (name: string) => {
      send('SAVESHOW', name);
      mixer.conn.setd('var.unsaved.mutegroups', 0);
      mixer.conn.setd('var.unsaved.chsafes', 0);
    },
    loadSnapshot: (show: string, name: string, isShowLoaded: boolean) => {
      if (!isShowLoaded) mixer.shows.loadShow(show);
      mixer.shows.loadSnapshot(show, name);
    },
    deleteSnapshot: (show: string, name: string) => send('DELETESNAPSHOT', show, name),
    renameSnapshot: (show: string, name: string, newName: string, isCurrent: boolean) => {
      send('RENAMESNAPSHOT', show, name, show, newName);
      if (isCurrent) mixer.conn.sets('var.currentSnapshot', newName);
    },
  };
};
