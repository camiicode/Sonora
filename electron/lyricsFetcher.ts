export interface LyricsResult {
  lyrics: string;
  isSynced: boolean;
}

const USER_AGENT = 'Sonora/0.3.0 (https://github.com)';

let lastRequestTime = 0;

async function throttle(): Promise<void> {
  const now = Date.now();
  const wait = 1000 - (now - lastRequestTime);
  if (wait > 0) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  lastRequestTime = Date.now();
}

function clean(value: string | undefined): string {
  return (value ?? '').trim();
}

export async function fetchLyrics(params: {
  trackName: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
}): Promise<LyricsResult | null> {
  const title = clean(params.trackName);
  const artist = clean(params.artistName);
  const album = clean(params.albumName);
  const duration = params.duration;

  if (!title) return null;

  // 1. Try exact match first.
  try {
    await throttle();
    const qs = new URLSearchParams();
    qs.set('track_name', title);
    if (artist) qs.set('artist_name', artist);
    if (album) qs.set('album_name', album);
    if (duration && duration > 0) qs.set('duration', String(Math.round(duration)));
    const url = `https://lrclib.net/api/get?${qs.toString()}`;
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });
    if (response.ok) {
      const data = (await response.json()) as {
        syncedLyrics?: string;
        plainLyrics?: string;
      };
      const synced = (data.syncedLyrics ?? '').trim();
      const plain = (data.plainLyrics ?? '').trim();
      if (synced) return { lyrics: synced, isSynced: true };
      if (plain) return { lyrics: plain, isSynced: false };
    }
  } catch {
    // Fall through to search.
  }

  // 2. Fall back to general search.
  try {
    await throttle();
    const qs = new URLSearchParams();
    if (title && artist) {
      qs.set('track_name', title);
      qs.set('artist_name', artist);
    } else {
      qs.set('q', `${title} ${artist}`.trim());
    }
    if (album) qs.set('album_name', album);
    const url = `https://lrclib.net/api/search?${qs.toString()}`;
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });
    if (response.ok) {
      const data = (await response.json()) as Array<{
        syncedLyrics?: string;
        plainLyrics?: string;
      }>;
      const first = Array.isArray(data) ? data[0] : null;
      if (first) {
        const synced = (first.syncedLyrics ?? '').trim();
        const plain = (first.plainLyrics ?? '').trim();
        if (synced) return { lyrics: synced, isSynced: true };
        if (plain) return { lyrics: plain, isSynced: false };
      }
    }
  } catch {
    // Network or parse error.
  }

  return null;
}

