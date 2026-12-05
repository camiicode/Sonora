import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';

export function getCoverCacheDir(): string {
  if (process.env.SONORA_COVERS_DIR) {
    return process.env.SONORA_COVERS_DIR;
  }
  try {
    // Lazy require keeps this module testable outside Electron.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { app } = require('electron');
    return path.join(app.getPath('userData'), 'covers');
  } catch {
    return path.join(os.tmpdir(), 'sonora-covers');
  }
}

function extensionForFormat(format?: string): string {
  if (!format) return '.jpg';
  const lower = format.toLowerCase();
  if (lower.includes('png')) return '.png';
  if (lower.includes('webp')) return '.webp';
  if (lower.includes('gif')) return '.gif';
  return '.jpg';
}

export function saveCover(data: Buffer | Uint8Array, seed: string, format?: string): string {
  const dir = getCoverCacheDir();
  fs.mkdirSync(dir, { recursive: true });
  const hash = crypto.createHash('sha1').update(seed).digest('hex');
  const ext = extensionForFormat(format);
  const filePath = path.join(dir, `${hash}${ext}`);
  fs.writeFileSync(filePath, data);
  return filePath;
}