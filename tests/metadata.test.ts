import { describe, it, expect } from 'vitest';
import { cleanFileName } from '../electron/metadataFetcher';

describe('metadataFetcher.cleanFileName', () => {
  it('removes extension and normalizes underscores', () => {
    expect(cleanFileName('my_song.mp3')).toBe('my song');
  });

  it('strips bracketed junk and bitrate tokens', () => {
    expect(cleanFileName('Artist - Title [Lyrics] (Official Video) 128kbps.wav')).toBe(
      'Artist - Title'
    );
  });

  it('keeps featuring parentheses', () => {
    expect(cleanFileName('Artist - Title (feat. Guest).flac')).toBe(
      'Artist - Title (feat. Guest)'
    );
  });

  it('collapses extra spaces', () => {
    expect(cleanFileName('  a   b   .ogg')).toBe('a b');
  });
});