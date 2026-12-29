import { describe, expect, test } from 'vitest';
import { checkMessage } from './guard.mjs';

const allowed = (message: string, show = 'CLUI') => checkMessage(message, show) === null;

describe('guard for the real mixer', () => {
  test('allows mix changes only while the test show is loaded', () => {
    expect(allowed('SETD^i.0.mix^0.5')).toBe(true);
    expect(allowed('SETD^var.unsaved.mutegroups^1')).toBe(true);
    expect(allowed('SETD^i.0.mix^0.5', 'Shows')).toBe(false);
    expect(checkMessage('SETD^i.0.mix^0.5', undefined)).not.toBeNull();
    expect(allowed('SHOWLIST', 'Shows')).toBe(true);
  });

  test('stops the player only if it is allowed explicitly', () => {
    expect(allowed('MEDIA_STOP')).toBe(false);
    expect(checkMessage('MEDIA_STOP', 'CLUI', { allowPlayerStop: true })).toBeNull();
    expect(checkMessage('MEDIA_STOP', 'Shows', { allowPlayerStop: true })).not.toBeNull();
    expect(checkMessage('MEDIA_PLAY', 'CLUI', { allowPlayerStop: true })).not.toBeNull();
  });

  test.each([
    'SAVESNAPSHOT^CLUI^test-a', 'LOADSNAPSHOT^CLUI^Base', 'DELETESNAPSHOT^CLUI^test-a',
    'RENAMESNAPSHOT^CLUI^test-a^CLUI^test-b', 'SAVECUE^CLUI^test-a',
  ])('allows %s', message => expect(allowed(message)).toBe(true));

  test.each([
    'SAVESNAPSHOT^CLUI^Base', 'DELETESNAPSHOT^CLUI^Base', 'RENAMESNAPSHOT^CLUI^Base^CLUI^test-a',
    'RENAMESNAPSHOT^CLUI^test-a^CLUI^Base', 'RENAMESNAPSHOT^CLUI^test-a^Shows^test-a',
    'SAVESNAPSHOT^CLUI', 'SAVESNAPSHOT^Shows^test-a', 'LOADSNAPSHOT^Shows^x', 'LOADSHOW^Shows', 'DELETESHOW^CLUI', 'CREATESHOW^x',
    'RENAMESHOW^CLUI^x', 'SAVESHOW^CLUI', 'MIXER_RESET', 'NETCONFIG^x', 'IMPORTSHOW^x', 'MTK_DELETE^x',
    'SETD^settings.block.pass^1', 'SETS^var.currentShow^Shows', 'SETD^i.0.mix^1\nDELETESHOW^CLUI',
  ])('rejects %j', message => expect(allowed(message)).toBe(false));
});
