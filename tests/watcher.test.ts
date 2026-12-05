import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { isAudioFile } from '../electron/scanner';
import { processNewFile } from '../electron/watcher';
import { initDatabase, closeDatabase } from '../electron/database';

beforeEach(() => {
  initDatabase(':memory:');
});

afterEach(() => {
  closeDatabase();
});

describe('watcher', () => {
  it('identifies supported audio files', () => {
    expect(isAudioFile('track.mp3')).toBe(true);
    expect(isAudioFile('track.flac')).toBe(true);
    expect(isAudioFile('track.txt')).toBe(false);
  });

  it('returns null for non-audio files', async () => {
    const result = await processNewFile('/tmp/not-audio.txt');
    expect(result).toBeNull();
  });

  it('returns null for missing files', async () => {
    const result = await processNewFile('/tmp/definitely-missing-sonora.mp3');
    expect(result).toBeNull();
  });
});