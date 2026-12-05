import { readdir } from 'node:fs/promises';
import path from 'node:path';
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
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const { parseFile } = require('music-metadata') as {
            parseFile: (filePath: string) => Promise<any>;
          };
          const metadata = await parseFile(fullPath);
          const common = metadata.common;
          const title =
            (common.title && common.title.trim().length > 0
              ? common.title.trim()
              : path.basename(fullPath, path.extname(fullPath)));
          results.push({
            filePath: fullPath,
            title,
            artist: common.artist ?? '',
            album: common.album ?? '',
            duration: metadata.format.duration ?? 0,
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
