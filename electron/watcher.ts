import fs from 'node:fs';
import path from 'node:path';
import { isAudioFile } from './scanner';
import { upsertTrack, getSetting, setSetting } from './database';
import { fetchMetadata } from './metadataFetcher';
import { writeTags } from './tagWriter';
import { updateTrack } from './database';

export interface WatchOptions {
  folderPath: string;
  autoTag?: boolean;
  onNewTrack?: (track: any) => void;
}

let watcher: fs.FSWatcher | null = null;
let watchFolder: string | null = null;
const timers = new Map<string, NodeJS.Timeout>();
let notifyCallback: ((track: any) => void) | null = null;

export function setNotifyCallback(callback: ((track: any) => void) | null): void {
  notifyCallback = callback;
}

export function isWatchActive(): boolean {
  return watcher !== null;
}

export function getWatchFolder(): string | null {
  return watchFolder;
}

async function waitForStable(filePath: string, timeoutMs = 5000): Promise<void> {
  const start = Date.now();
  let lastSize = -1;
  let stableCount = 0;
  while (Date.now() - start < timeoutMs) {
    try {
      const stat = fs.statSync(filePath);
      if (stat.size === lastSize) {
        stableCount += 1;
        if (stableCount >= 2) return;
      } else {
        stableCount = 0;
        lastSize = stat.size;
      }
    } catch {
      // File not ready yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

export async function processNewFile(
  filePath: string,
  options: { autoTag?: boolean; onNewTrack?: (track: any) => void } = {}
): Promise<any | null> {
  if (!isAudioFile(filePath)) return null;
  if (!fs.existsSync(filePath)) return null;

  await waitForStable(filePath);

  // Re-scan the containing directory and pick the matching file.
  const { scanFolder } = await import('./scanner');
  const scanned = await scanFolder(path.dirname(filePath));
  const item = scanned.find((entry) => entry.filePath === filePath);
  if (!item) return null;

  let track = upsertTrack(item);

  const autoTag = options.autoTag ?? getSetting('auto_tag_watched') === '1';
  if (autoTag) {
    try {
      const metadata = await fetchMetadata(filePath);
      if (metadata) {
        await writeTags(filePath, {
          title: metadata.title,
          artist: metadata.artist,
          album: metadata.album,
          year: metadata.year,
          featured: metadata.featured,
          coverPath: metadata.coverPath,
        });
        track = updateTrack(filePath, {
          title: metadata.title,
          artist: metadata.artist,
          album: metadata.album,
          year: metadata.year,
          featured: metadata.featured.join(', '),
          coverPath: metadata.coverPath,
        });
      }
    } catch {
      // Ignore auto-tag failures.
    }
  }

  const callback = options.onNewTrack ?? notifyCallback;
  if (callback) callback(track);
  return track;
}

export function startWatchFolder(
  folderPath: string,
  options: { autoTag?: boolean; onNewTrack?: (track: any) => void } = {}
): void {
  stopWatchFolder();
  watchFolder = folderPath;
  setSetting('watch_folder', folderPath);

  try {
    watcher = fs.watch(folderPath, { recursive: true }, (_eventType, filename) => {
      if (!filename) return;
      const fullPath = path.join(folderPath, filename.toString());
      if (!isAudioFile(fullPath)) return;

      const existing = timers.get(fullPath);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => {
        timers.delete(fullPath);
        fs.stat(fullPath, (err) => {
          if (err) return;
          processNewFile(fullPath, {
            autoTag: options.autoTag ?? getSetting('auto_tag_watched') === '1',
            onNewTrack: options.onNewTrack ?? notifyCallback ?? undefined,
          }).catch(() => {});
        });
      }, 800);
      timers.set(fullPath, timer);
    });
  } catch {
    watcher = null;
    watchFolder = null;
  }
}

export function stopWatchFolder(): void {
  if (watcher) {
    try {
      watcher.close();
    } catch {
      // Ignore.
    }
    watcher = null;
  }
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  watchFolder = null;
}

export function applyWatchSettings(): void {
  const folder = getSetting('watch_folder');
  const enabled = getSetting('watch_enabled') === '1';
  if (folder && enabled) {
    startWatchFolder(folder);
  }
}