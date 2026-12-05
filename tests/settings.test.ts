import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  initDatabase,
  closeDatabase,
  getSetting,
  setSetting,
  deleteSetting,
  getAllSettings,
} from '../electron/database';

beforeEach(() => {
  initDatabase(':memory:');
});

afterEach(() => {
  closeDatabase();
});

describe('settings', () => {
  it('returns null for missing key', () => {
    expect(getSetting('missing')).toBeNull();
  });

  it('sets and gets a value', () => {
    setSetting('watch_folder', '/tmp/music');
    expect(getSetting('watch_folder')).toBe('/tmp/music');
  });

  it('updates existing value', () => {
    setSetting('watch_enabled', '0');
    setSetting('watch_enabled', '1');
    expect(getSetting('watch_enabled')).toBe('1');
  });

  it('deletes a key', () => {
    setSetting('auto_tag_watched', '1');
    deleteSetting('auto_tag_watched');
    expect(getSetting('auto_tag_watched')).toBeNull();
  });

  it('returns all settings', () => {
    setSetting('a', '1');
    setSetting('b', '2');
    expect(getAllSettings()).toEqual({ a: '1', b: '2' });
  });
});