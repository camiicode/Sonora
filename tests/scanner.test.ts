import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { isAudioFile, scanFolder } from '../electron/scanner';

describe('scanner', () => {
  it('identifies audio extensions', () => {
    expect(isAudioFile('a.mp3')).toBe(true);
    expect(isAudioFile('a.FLAC')).toBe(true);
    expect(isAudioFile('a.txt')).toBe(false);
    expect(isAudioFile('a')).toBe(false);
  });

  it('scans a folder and skips non-audio files', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sonora-'));
    writeFileSync(join(dir, 'readme.txt'), 'hello');
    writeFileSync(join(dir, 'note.md'), 'note');
    const results = await scanFolder(dir);
    expect(results).toHaveLength(0);
    rmSync(dir, { recursive: true, force: true });
  });

  it('returns empty for missing folder', async () => {
    const results = await scanFolder('/this/path/does/not/exist/sonora');
    expect(results).toHaveLength(0);
  });
});
