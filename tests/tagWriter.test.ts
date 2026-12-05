import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseFile } from 'music-metadata';
import { writeTags } from '../electron/tagWriter';
import { saveCover } from '../electron/coverCache';

function writeWav(filePath: string): void {
  const sampleRate = 44100;
  const numChannels = 1;
  const bitsPerSample = 16;
  const numSamples = Math.floor(sampleRate * 0.5);
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE((sampleRate * numChannels * bitsPerSample) / 8, 28);
  buffer.writeUInt16LE((numChannels * bitsPerSample) / 8, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  writeFileSync(filePath, buffer);
}

function writeMp3(filePath: string): void {
  const buf = Buffer.alloc(417);
  buf[0] = 0xff;
  buf[1] = 0xfb;
  buf[2] = 0x90;
  buf[3] = 0x00;
  writeFileSync(filePath, buf);
}

describe('tagWriter', () => {
  it('writes tags to a wav file and keeps it readable', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sonora-tag-'));
    const filePath = join(dir, 'test.wav');
    writeWav(filePath);

    const coverPath = saveCover(Buffer.from([1, 2, 3]), 'seed', 'image/png');
    // Replace placeholder bytes with a minimal valid PNG header-ish? music-metadata only checks format string.
    // Write a real tiny PNG buffer.
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64'
    );
    writeFileSync(coverPath, png);

    await writeTags(filePath, {
      title: 'Tagged Title',
      artist: 'Tagged Artist',
      album: 'Tagged Album',
      year: 2024,
      coverPath,
    });

    const metadata = await parseFile(filePath);
    expect(metadata.common.title).toBe('Tagged Title');
    expect(metadata.common.artist).toBe('Tagged Artist');
    expect(metadata.common.album).toBe('Tagged Album');
    expect(metadata.common.year).toBe(2024);
    expect(metadata.common.picture?.length).toBeGreaterThan(0);

    rmSync(dir, { recursive: true, force: true });
  });

  it('writes tags to an mp3 file and keeps it readable', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sonora-tag-'));
    const filePath = join(dir, 'test.mp3');
    writeMp3(filePath);

    await writeTags(filePath, {
      title: 'MP3 Title',
      artist: 'MP3 Artist',
      album: 'MP3 Album',
    });

    const metadata = await parseFile(filePath);
    expect(metadata.common.title).toBe('MP3 Title');
    expect(metadata.common.artist).toBe('MP3 Artist');

    rmSync(dir, { recursive: true, force: true });
  });
});