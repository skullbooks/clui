/**
 * Decides what may be sent to the real mixer. It holds shows that are in use, so everything that is not
 * explicitly allowed is rejected.
 */
export const TEST_SHOW = 'CLUI';
/** Snapshots and cues created by tests must start with this */
export const TEST_PREFIX = 'test-';

/** Only read something. The replies are lists. */
const READ_COMMANDS = [
  'ALIVE', 'SHOWLIST', 'SNAPSHOTLIST', 'CUELIST', 'PRESETLIST',
  'MEDIA_GET_PLISTS', 'MEDIA_GET_PLIST_TRACKS', 'MTK_GET_SESSIONS', 'MTK_GET_FILES',
];

/** Not part of a snapshot, so loading one would not restore them */
const BLOCKED_PATHS = [/^settings\./, /^var\.(?!rta$|currentSnapshot$|currentCue$|unsaved\.mutegroups$)/, /^(firmware|model|type|flavour|schema)/, /^casc/];

/**
 * @param {string} message without the `3:::` prefix
 * @param {string | undefined} currentShow show that is loaded in the mixer
 * @param {{ allowPlayerStop?: boolean }} [options] stopping the player is only allowed when the owner agreed to it
 * @returns {string | null} reason for the rejection, or null if the message is allowed
 */
export function checkMessage(message, currentShow, { allowPlayerStop = false } = {}) {
  if (/[\r\n]/.test(message)) return 'more than one message';
  const [command, ...args] = message.split('^');
  if (READ_COMMANDS.includes(command)) return null;

  if (currentShow !== TEST_SHOW) return `show ${TEST_SHOW} is not loaded`;

  switch (command) {
    case 'MEDIA_STOP':
      return allowPlayerStop && args.length === 0 ? null : 'the player is in use';
    case 'SETD':
    case 'SETS':
      return BLOCKED_PATHS.some(path => path.test(args[0])) ? `path ${args[0]} is blocked` : null;
    case 'LOADSNAPSHOT':
    case 'LOADCUE':
      return args[0] === TEST_SHOW ? null : 'other show';
    case 'SAVESNAPSHOT':
    case 'SAVECUE':
    case 'DELETESNAPSHOT':
    case 'DELETECUE':
      if (args[0] !== TEST_SHOW) return 'other show';
      if (args.length !== 2 || !args[1].startsWith(TEST_PREFIX)) {
        return `name must start with ${TEST_PREFIX}`;
      }
      return null;
    // <show>^<old name>^<show>^<new name>
    case 'RENAMESNAPSHOT':
    case 'RENAMECUE':
      if (args.length !== 4 || args[0] !== TEST_SHOW || args[2] !== TEST_SHOW) return 'other show';
      return [args[1], args[3]].every(name => name.startsWith(TEST_PREFIX)) ? null : `name must start with ${TEST_PREFIX}`;
    default:
      return `command ${command} is not allowed`;
  }
}
