export interface LyricLine {
  time: number; // seconds
  text: string;
}

const TIMESTAMP_REGEX = /\[(\d{1,2}):(\d{2})(?:\.(\d{2,3}))?\]/g;

/**
 * Parse an LRC string into an ordered list of timed lines.
 * Lines without a timestamp are kept with time 0.
 */
export function parseLrc(input: string): LyricLine[] {
  if (!input) return [];
  const lines: LyricLine[] = [];
  const rawLines = input.split(/\r?\n/);
  for (const raw of rawLines) {
    const matches = [...raw.matchAll(TIMESTAMP_REGEX)];
    const text = raw.replace(TIMESTAMP_REGEX, '').trim();
    if (matches.length === 0) {
      if (text.length > 0) {
        lines.push({ time: 0, text });
      }
      continue;
    }
    for (const match of matches) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const fraction = match[3] ?? '0';
      const ms =
        fraction.length === 2
          ? parseInt(fraction, 10) * 10
          : fraction.length === 3
          ? parseInt(fraction, 10)
          : 0;
      const time = minutes * 60 + seconds + ms / 1000;
      lines.push({ time, text });
    }
  }
  lines.sort((a, b) => a.time - b.time);
  return lines;
}

/**
 * Returns true when the input contains at least one LRC timestamp marker.
 */
export function isSyncedLrc(input: string): boolean {
  if (!input) return false;
  return /\[\d{1,2}:\d{2}(?:\.\d{2,3})?\]/.test(input);
}

/**
 * Find the index of the lyric line that should be highlighted for the given
 * playback time. Returns -1 when there are no lines.
 */
export function findActiveLine(lines: LyricLine[], currentTime: number): number {
  if (!lines || lines.length === 0) return -1;
  let active = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].time <= currentTime) {
      active = i;
    } else {
      break;
    }
  }
  // If the first line starts after currentTime, nothing is active yet.
  if (lines[0].time > currentTime) return -1;
  return active;
}
