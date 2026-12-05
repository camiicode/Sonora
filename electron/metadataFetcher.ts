import path from 'node:path';
import { saveCover } from './coverCache';

export interface FetchedMetadata {
  title: string;
  artist: string;
  featured: string[];
  album: string;
  year?: number;
  releaseId?: string;
  coverPath?: string;
}

const USER_AGENT = 'Sonora/0.2.0 (https://github.com)';

let lastRequestTime = 0;

async function throttle(): Promise<void> {
  const now = Date.now();
  const wait = 1000 - (now - lastRequestTime);
  if (wait > 0) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  lastRequestTime = Date.now();
}


export function cleanFileName(input: string): string {
  let name = path.basename(input);
  name = name.replace(/\.[^.]+$/, '');
  // Remove square-bracketed junk (often lyrics/video markers).
  name = name.replace(/\[[^\]]*\]/g, '');
  // Remove parenthesized junk tokens while keeping useful ones like (feat. ...).
  name = name.replace(
    /\(([^)]*)\)/g,
    (_match, inner: string) => {
      const lower = inner.toLowerCase();
      const junk = ['official', 'video', 'lyrics', 'audio', 'hd', 'hq', '4k', 'kbps', 'mv', 'pv', 'lyric'];
      if (junk.some((token) => lower.includes(token))) {
        return '';
      }
      return `(${inner})`;
    }
  );
  // Remove bitrate tokens that are not bracketed.
  name = name.replace(/\b\d{2,4}\s*kbps\b/gi, '');
  name = name.replace(/_/g, ' ');
  name = name.replace(/\s+/g, ' ').trim();
  return name;
}

function parseName(cleaned: string): { artist: string; title: string } {
  const parts = cleaned.split(/\s*-\s*/);
  if (parts.length >= 2) {
    return { artist: parts[0].trim(), title: parts.slice(1).join(' - ').trim() };
  }
  return { artist: '', title: cleaned };
}

export async function fetchMetadata(input: string): Promise<FetchedMetadata | null> {
  try {
    const cleaned = cleanFileName(input);
    if (!cleaned) return null;
    const { artist, title } = parseName(cleaned);

    await throttle();
    const query =
      artist && title
        ? `recording:"${title}" AND artist:"${artist}"`
        : `recording:"${cleaned}"`;
    const url = `https://musicbrainz.org/ws/2/recording?query=${encodeURIComponent(
      query
    )}&fmt=json&limit=1`;
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      recordings?: Array<{
        title?: string;
        'artist-credit'?: Array<{ name?: string }>;
        releases?: Array<{ title?: string; id?: string; date?: string }>;
      }>;
    };
    const recording = data.recordings?.[0];
    if (!recording) return null;

    const mbTitle = (recording.title ?? title ?? cleaned).trim();
    const credits = recording['artist-credit'] ?? [];
    const mbArtist = (credits[0]?.name ?? artist ?? '').trim();
    const featured = credits
      .slice(1)
      .map((c) => (c.name ?? '').trim())
      .filter((name) => name.length > 0);
    const release = recording.releases?.[0];
    const album = (release?.title ?? '').trim();
    const releaseId = release?.id;
    const year = release?.date ? parseInt(release.date.slice(0, 4), 10) : undefined;

    let coverPath: string | undefined;
    if (releaseId) {
      await throttle();
      const coverUrl = `https://coverartarchive.org/release/${releaseId}/front-500`;
      try {
        const coverResponse = await fetch(coverUrl, {
          headers: { 'User-Agent': USER_AGENT },
        });
        if (coverResponse.ok) {
          const buffer = Buffer.from(await coverResponse.arrayBuffer());
          const contentType = coverResponse.headers.get('content-type') ?? '';
          const format = contentType.includes('png')
            ? 'image/png'
            : contentType.includes('webp')
            ? 'image/webp'
            : 'image/jpeg';
          coverPath = saveCover(buffer, releaseId, format);
        }
      } catch {
        coverPath = undefined;
      }
    }

    return {
      title: mbTitle,
      artist: mbArtist,
      featured,
      album,
      year: Number.isNaN(year) ? undefined : year,
      releaseId,
      coverPath,
    };
  } catch {
    return null;
  }
}