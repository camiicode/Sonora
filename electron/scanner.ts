import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { saveCover } from './coverCache';
import type { NewTrack } from './database';

const AUDIO_EXTENSIONS = new Set(['.mp3', '.flac', '.wav', '.ogg', '.m4a']);

export function isAudioFile(filePath: string): boolean {
  return AUDIO_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

export async function scanFolder(rootPath: string): Promise<NewTrack[]> {
  const results: NewTrack[] = [];

  async function walk(directory: string): Promise<void> {
    let entries;
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile() && isAudioFile(fullPath)) {
        try {
          // music-metadata v13 is ESM-only; load it dynamically so the CommonJS
          // Electron main bundle can consume it.
          const mmModule: any = await import('music-metadata');
          const mm: any =
            typeof mmModule.parseFile === 'function' ? mmModule : mmModule.default;
          const metadata = await mm.parseFile(fullPath);
          const common = metadata.common;
          // Extract any embedded lyrics (plain or synchronized) from the file.
          let lyrics: string | undefined;
          let isSyncedLyrics = false;
          const lyricsEntries = (common.lyrics ?? []) as any[];
          for (const entry of lyricsEntries) {
            if (entry && typeof entry.text === 'string' && entry.text.trim().length > 0) {
              lyrics = entry.text.trim();
              isSyncedLyrics = false;
              break;
            }
            if (entry && Array.isArray(entry.syncText) && entry.syncText.length > 0) {
              const lines = entry.syncText
                .filter((s: any) => s && typeof s.text === 'string')
                .map((s: any) => {
                  const ms = typeof s.timestamp === 'number' ? s.timestamp : 0;
                  const minutes = Math.floor(ms / 60000);
                  const seconds = ((ms % 60000) / 1000).toFixed(2).padStart(5, '0');
                  return `[${String(minutes).padStart(2, '0')}:${seconds}]${s.text}`;
                });
              if (lines.length > 0) {
                lyrics = lines.join('\n');
                isSyncedLyrics = true;
                break;
              }
            }
          }
          const title =
            common.title && common.title.trim().length > 0
              ? common.title.trim()
              : path.basename(fullPath, path.extname(fullPath));
          let coverPath: string | undefined;
          const pictures = common.picture ?? [];
          if (pictures.length > 0) {
            const picture = pictures[0];
            try {
              coverPath = saveCover(
                Buffer.from(picture.data),
                fullPath,
                picture.format
              );
            } catch {
              coverPath = undefined;
            }
          }
          results.push({
            filePath: fullPath,
            title,
            artist: common.artist ?? '',
            album: common.album ?? '',
            duration: metadata.format.duration ?? 0,
            coverPath,
            year: common.year ?? undefined,
            lyrics,
            isSyncedLyrics,
          });
        } catch {
          // Skip files that cannot be parsed.
        }
      }
    }
  }

  await walk(rootPath);
  return results;
}