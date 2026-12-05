import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { _electron as electron } from 'playwright';
import { test, expect, type ElectronApplication, type Page } from '@playwright/test';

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
  fs.writeFileSync(filePath, buffer);
}

test.describe('Sonora', () => {
  let tempDir: string;
  let dbPath: string;
  let musicDir: string;
  let app: ElectronApplication | null = null;
  let page: Page | null = null;

  test.beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sonora-e2e-'));
    dbPath = path.join(tempDir, 'sonora.db');
    musicDir = path.join(tempDir, 'music');
    fs.mkdirSync(musicDir, { recursive: true });
    writeWav(path.join(musicDir, 'test-track.wav'));
  });

  test.afterEach(async () => {
    if (app) {
      await app.close();
      app = null;
      page = null;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  async function launchApp() {
    app = await electron.launch({
      args: ['.'],
      env: {
        ...process.env,
        SONORA_DB_PATH: dbPath,
        SONORA_TEST_MUSIC_DIR: musicDir,
      },
    });
    page = await app.firstWindow();
    await page.waitForLoadState('domcontentloaded');
    return { app, page };
  }

  test('opens main window with title Sonora and All Songs section', async () => {
    const { page: p } = await launchApp();
    await expect(p).toHaveTitle('Sonora');
    await expect(p.getByRole('heading', { name: 'All Songs' })).toBeVisible();
  });

  test('creates a new playlist from sidebar', async () => {
    const { page: p } = await launchApp();
    await p.getByRole('button', { name: 'Create playlist' }).click();
    await p.getByPlaceholder('Playlist name').fill('My Test Playlist');
    await p.getByRole('button', { name: 'OK' }).click();
    await expect(p.getByText('My Test Playlist')).toBeVisible();
    await p.getByText('My Test Playlist').click();
    await expect(p.getByRole('heading', { name: 'My Test Playlist' })).toBeVisible();
  });

  test('navigates between All Songs, Favorites and playlist', async () => {
    const { page: p } = await launchApp();
    await p.getByRole('button', { name: 'Create playlist' }).click();
    await p.getByPlaceholder('Playlist name').fill('Nav Playlist');
    await p.getByRole('button', { name: 'OK' }).click();

    await p.getByRole('button', { name: 'Favorites' }).click();
    await expect(p.getByRole('heading', { name: 'Favorites' })).toBeVisible();

    await p.getByRole('button', { name: 'All Songs' }).click();
    await expect(p.getByRole('heading', { name: 'All Songs' })).toBeVisible();

    await p.getByText('Nav Playlist').click();
    await expect(p.getByRole('heading', { name: 'Nav Playlist' })).toBeVisible();
  });

  test('search input filters tracks', async () => {
    const { page: p } = await launchApp();
    await p.getByRole('button', { name: 'Add Music Folder' }).click();
    await expect(p.getByText('test-track')).toBeVisible({ timeout: 15_000 });

    const search = p.getByPlaceholder('Search title, artist or album');
    await search.fill('zzzz-no-match');
    await expect(p.getByText('No tracks found.')).toBeVisible();
    await search.fill('test');
    await expect(p.getByText('test-track')).toBeVisible();
  });

  test('scans audio file, toggles favorite and updates player bar', async () => {
    const { page: p } = await launchApp();
    await p.getByRole('button', { name: 'Add Music Folder' }).click();
    await expect(p.getByText('test-track')).toBeVisible({ timeout: 15_000 });

    await p.getByRole('button', { name: 'Toggle favorite' }).first().click();

    await p.getByText('test-track').first().click();
    const playerBar = p.locator('footer');
    await expect(playerBar.getByText('test-track')).toBeVisible();

    // Audio should load successfully from the sonora:// protocol.
    await expect
      .poll(
        async () =>
          p.evaluate(() => {
            const audio = document.querySelector('audio') as HTMLAudioElement | null;
            return audio ? audio.readyState : 0;
          }),
        { timeout: 15_000 }
      )
      .toBeGreaterThanOrEqual(2);

    const audioError = await p.evaluate(() => {
      const audio = document.querySelector('audio') as HTMLAudioElement | null;
      return audio && audio.error ? audio.error.code : null;
    });
    expect(audioError).toBeNull();

    const duration = await p.evaluate(() => {
      const audio = document.querySelector('audio') as HTMLAudioElement | null;
      return audio ? audio.duration : 0;
    });
    expect(duration).toBeGreaterThan(0);
    expect(Number.isNaN(duration)).toBe(false);

    await p.waitForTimeout(500);
    const currentTime = await p.evaluate(() => {
      const audio = document.querySelector('audio') as HTMLAudioElement | null;
      return audio ? audio.currentTime : 0;
    });
    expect(currentTime).toBeGreaterThan(0);

    // v0.2.0 controls are present.
    await expect(p.getByRole('button', { name: 'Auto-Tag Missing' })).toBeVisible();
    await expect(p.getByRole('button', { name: 'Auto-tag' }).first()).toBeVisible();
  });

  test('lyrics button opens and closes the lyrics panel', async () => {
    const { page: p } = await launchApp();
    await p.getByRole('button', { name: 'Add Music Folder' }).click();
    await expect(p.getByText('test-track')).toBeVisible({ timeout: 15_000 });

    await p.getByText('test-track').first().click();
    const lyricsButton = p.getByRole('button', { name: 'Lyrics', exact: true });
    await expect(lyricsButton).toBeVisible();
    await lyricsButton.click();
    await expect(p.getByTestId('lyrics-panel')).toBeVisible();
    await lyricsButton.click();
    await expect(p.getByTestId('lyrics-panel')).toBeHidden();
  });

  test('navigates to Albums and Artists views', async () => {
    const { page: p } = await launchApp();
    await p.getByRole('button', { name: 'Albums' }).click();
    await expect(p.getByRole('heading', { name: 'Albums' })).toBeVisible();
    await p.getByRole('button', { name: 'Artists' }).click();
    await expect(p.getByRole('heading', { name: 'Artists' })).toBeVisible();
  });

  test('external tools view shows catalog and watch controls', async () => {
    const { page: p } = await launchApp();
    await p.getByRole('button', { name: 'External Tools' }).click();
    await expect(p.getByTestId('external-tools-view')).toBeVisible();
    await expect(p.getByText('yt-dlp', { exact: true })).toBeVisible();
    await expect(p.getByText('Open Official Website').first()).toBeVisible();
    await expect(p.getByText('Set Watch Folder')).toBeVisible();
  });

  test('queue button opens and closes the queue panel', async () => {
    const { page: p } = await launchApp();
    await p.getByRole('button', { name: 'Add Music Folder' }).click();
    await expect(p.getByText('test-track')).toBeVisible({ timeout: 15_000 });
    await p.getByText('test-track').first().click();
    await p.getByRole('button', { name: 'Queue', exact: true }).click();
    await expect(p.getByTestId('queue-panel')).toBeVisible();
    await p.getByRole('button', { name: 'Queue', exact: true }).click();
    await expect(p.getByTestId('queue-panel')).toBeHidden();
  });
});