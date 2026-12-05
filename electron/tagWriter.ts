import fs from 'node:fs';
import path from 'node:path';
import type { FetchedMetadata } from './metadataFetcher';

export interface TagPatchInput {
  title?: string;
  artist?: string;
  featured?: string[];
  album?: string;
  year?: number;
  coverPath?: string;
  lyrics?: string;
}

export async function writeTags(filePath: string, metadata: TagPatchInput): Promise<void> {
  const backupPath = `${filePath}.sonora.bak`;
  fs.copyFileSync(filePath, backupPath);
  try {
    const { updateFile } = (await import('music-metadata')) as any;
    const patch: Record<string, unknown> = {};
    if (metadata.title !== undefined) patch.title = metadata.title;
    if (metadata.artist !== undefined) patch.artist = metadata.artist;
    if (metadata.album !== undefined) patch.album = metadata.album;
    if (metadata.year !== undefined) patch.year = metadata.year;
    if (metadata.featured && metadata.featured.length > 0) {
      patch.artists = [metadata.artist ?? '', ...metadata.featured].filter(Boolean);
    }
    if (metadata.lyrics !== undefined) {
      patch.lyrics = metadata.lyrics;
    }
    if (metadata.coverPath && fs.existsSync(metadata.coverPath)) {
      const data = fs.readFileSync(metadata.coverPath);
      const format = metadata.coverPath.toLowerCase().endsWith('.png')
        ? 'image/png'
        : metadata.coverPath.toLowerCase().endsWith('.webp')
        ? 'image/webp'
        : 'image/jpeg';
      patch.picture = [{ format, data, type: 'Cover (front)' }];
    }
    await updateFile(filePath, patch as any);
  } catch (error) {
    // Restore the original file if anything fails.
    try {
      fs.copyFileSync(backupPath, filePath);
    } catch {
      // Ignore restore errors.
    }
    throw error;
  } finally {
    try {
      fs.unlinkSync(backupPath);
    } catch {
      // Ignore cleanup errors.
    }
  }
}

// Re-export for convenience.
export type { FetchedMetadata };