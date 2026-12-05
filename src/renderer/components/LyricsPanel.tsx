import { useEffect, useRef, useState } from 'react';
import { X, RefreshCw } from 'lucide-react';
import type { Track } from '../../../electron/database';
import { parseLrc, findActiveLine } from '../utils/lrcParser';
import { extractDominantColor, FALLBACK_ACCENT } from '../utils/colorExtractor';

interface Props {
  open: boolean;
  track: Track | null;
  currentTime: number;
  onSeek: (time: number) => void;
  onClose: () => void;
}

export function LyricsPanel({ open, track, currentTime, onSeek, onClose }: Props) {
  const [lyrics, setLyrics] = useState<string>('');
  const [isSynced, setIsSynced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [accent, setAccent] = useState(FALLBACK_ACCENT);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!track?.coverPath) {
      setAccent(FALLBACK_ACCENT);
      return;
    }
    const src = window.sonora.getAudioUrl(track.coverPath);
    let cancelled = false;
    extractDominantColor(src).then((color) => {
      if (!cancelled) setAccent(color);
    });
    return () => {
      cancelled = true;
    };
  }, [track]);

  useEffect(() => {
    if (!open || !track) return;
    const t = track;
    let cancelled = false;
    async function load() {
      setLoading(true);
      if (t.lyrics) {
        if (!cancelled) {
          setLyrics(t.lyrics);
          setIsSynced(!!t.isSyncedLyrics);
          setLoading(false);
        }
        return;
      }
      const result = await window.sonora.fetchLyrics({
        trackName: t.title,
        artistName: t.artist,
        albumName: t.album,
        duration: t.duration,
      });
      if (cancelled) return;
      if (result) {
        setLyrics(result.lyrics);
        setIsSynced(result.isSynced);
        try {
          await window.sonora.writeTags(t.filePath, { lyrics: result.lyrics });
          await window.sonora.updateTrack(t.filePath, {
            lyrics: result.lyrics,
            isSyncedLyrics: result.isSynced,
          });
        } catch {
          // Ignore persistence errors; lyrics still shown.
        }
      } else {
        setLyrics('');
        setIsSynced(false);
      }
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [open, track?.id]);

  const lines = isSynced ? parseLrc(lyrics) : [];
  const activeIndex = isSynced ? findActiveLine(lines, currentTime) : -1;

  useEffect(() => {
    if (activeRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIndex]);

  const refresh = async () => {
    if (!track) return;
    const t = track;
    setLoading(true);
    const result = await window.sonora.fetchLyrics({
      trackName: t.title,
      artistName: t.artist,
      albumName: t.album,
      duration: t.duration,
    });
    if (result) {
      setLyrics(result.lyrics);
      setIsSynced(result.isSynced);
      try {
        await window.sonora.writeTags(t.filePath, { lyrics: result.lyrics });
        await window.sonora.updateTrack(t.filePath, {
          lyrics: result.lyrics,
          isSyncedLyrics: result.isSynced,
        });
      } catch {
        // Ignore persistence errors.
      }
    } else {
      setLyrics('');
      setIsSynced(false);
    }
    setLoading(false);
  };

  if (!open) return null;

  const coverUrl = track?.coverPath
    ? window.sonora.getAudioUrl(track.coverPath)
    : null;

  return (
    <div
      data-testid="lyrics-panel"
      className="fixed right-0 top-0 bottom-20 z-40 flex w-full max-w-md flex-col backdrop-blur-md shadow-2xl transition-all duration-700"
      style={{ background: `linear-gradient(180deg, ${accent}33 0%, #0a0a0a 60%)` }}
    >
      <div className="flex items-center justify-between px-6 py-4">
        <h2 className="text-lg font-bold text-white">Lyrics</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={refresh}
            className="rounded p-2 text-neutral-400 hover:text-white"
            aria-label="Refresh lyrics"
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={onClose}
            className="rounded p-2 text-neutral-400 hover:text-white"
            aria-label="Close lyrics"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {track && (
        <div className="flex items-center gap-3 px-6 pb-4">
          {coverUrl ? (
            <img src={coverUrl} alt="" className="h-14 w-14 rounded object-cover" />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded bg-neutral-800 text-neutral-500">
              ♪
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">
              {track.title}
            </div>
            <div className="truncate text-xs text-neutral-400">
              {track.artist}
            </div>
          </div>
        </div>
      )}

      <div ref={containerRef} className="flex-1 overflow-auto px-6 pb-8">
        {loading && (
          <div className="py-12 text-center text-sm text-neutral-500">
            Loading lyrics...
          </div>
        )}
        {!loading && !lyrics && (
          <div className="py-12 text-center text-sm text-neutral-500">
            No lyrics found.
          </div>
        )}
        {!loading && lyrics && isSynced && (
          <div className="flex flex-col gap-2">
            {lines.map((line, index) => {
              const isActive = index === activeIndex;
              const isPast = index < activeIndex;
              return (
                <div
                  key={`${line.time}-${index}`}
                  ref={isActive ? activeRef : undefined}
                  onClick={() => onSeek(line.time)}
                  className={`cursor-pointer transition-all duration-300 ${
                    isActive
                      ? 'text-2xl font-bold text-white'
                      : isPast
                      ? 'text-base text-neutral-500'
                      : 'text-base text-neutral-400'
                  }`}
                >
                  {line.text || '♪'}
                </div>
              );
            })}
          </div>
        )}
        {!loading && lyrics && !isSynced && (
          <div className="whitespace-pre-wrap text-base leading-relaxed text-neutral-200">
            {lyrics}
          </div>
        )}
      </div>
    </div>
  );
}
