import { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, MoreHorizontal, ListPlus, ListMinus, Wand2, Music } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/format';

interface Toast {
  id: number;
  message: string;
  kind: 'success' | 'error' | 'info';
}

export function TrackList() {
  const {
    tracks,
    playlists,
    activeView,
    searchQuery,
    setSearchQuery,
    currentTrack,
    isPlaying,
    playTrack,
    toggleFavorite,
    addToPlaylist,
    removeFromPlaylist,
    refreshCurrentView,
  } = usePlayerStore();

  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const [taggingAll, setTaggingAll] = useState(false);
  const [taggingTrackId, setTaggingTrackId] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const cancelRef = useRef(false);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    );
  }, [tracks, searchQuery]);

  const title =
    activeView === 'all'
      ? 'All Songs'
      : activeView === 'favorites'
      ? 'Favorites'
      : playlists.find((p) => p.id === activeView)?.name ?? 'Playlist';

  const isPlaylistView = typeof activeView === 'number';

  const showToast = (message: string, kind: Toast['kind'] = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, kind }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const autoTagTrack = async (track: (typeof tracks)[number]) => {
    if (taggingTrackId !== null) return;
    setTaggingTrackId(track.id);
    try {
      const meta = await window.sonora.fetchMetadata(track.filePath);
      if (!meta) {
        showToast('No match found', 'error');
        return;
      }
      await window.sonora.writeTags(track.filePath, {
        title: meta.title,
        artist: meta.artist,
        featured: meta.featured,
        album: meta.album,
        year: meta.year,
        coverPath: meta.coverPath,
      });
      await window.sonora.updateTrack(track.filePath, {
        title: meta.title,
        artist: meta.artist,
        album: meta.album,
        year: meta.year,
        featured: Array.isArray(meta.featured) ? meta.featured.join(', ') : meta.featured,
        coverPath: meta.coverPath,
      });
      showToast('Tagged successfully', 'success');
      await refreshCurrentView();
    } catch {
      showToast('Tagging failed', 'error');
    } finally {
      setTaggingTrackId(null);
    }
  };

  const autoTagMissing = async () => {
    const targets = tracks.filter(
      (t) => !t.coverPath || !t.artist.trim() || !t.album.trim()
    );
    if (targets.length === 0) {
      showToast('Nothing to tag', 'info');
      return;
    }
    cancelRef.current = false;
    setTaggingAll(true);
    setProgress(0);
    let done = 0;
    for (const track of targets) {
      if (cancelRef.current) break;
      try {
        const meta = await window.sonora.fetchMetadata(track.filePath);
        if (meta) {
          await window.sonora.writeTags(track.filePath, {
            title: meta.title,
            artist: meta.artist,
            featured: meta.featured,
            album: meta.album,
            year: meta.year,
            coverPath: meta.coverPath,
          });
          await window.sonora.updateTrack(track.filePath, {
            title: meta.title,
            artist: meta.artist,
            album: meta.album,
            year: meta.year,
            featured: Array.isArray(meta.featured)
              ? meta.featured.join(', ')
              : meta.featured,
            coverPath: meta.coverPath,
          });
        }
      } catch {
        // Continue with the next track.
      }
      done += 1;
      setProgress(Math.round((done / targets.length) * 100));
    }
    setTaggingAll(false);
    await refreshCurrentView();
    showToast(cancelRef.current ? 'Tagging cancelled' : 'Auto-tag complete', 'success');
  };

  const cancelTagging = () => {
    cancelRef.current = true;
  };

  return (
    <section className="flex h-full flex-1 flex-col overflow-hidden bg-neutral-900">
      <header className="flex items-center justify-between gap-4 border-b border-neutral-800 px-6 py-4">
        <h2 className="text-xl font-bold text-white">{title}</h2>
        <div className="flex items-center gap-3">
          {taggingAll ? (
            <div className="flex items-center gap-2">
              <div className="h-2 w-32 overflow-hidden rounded bg-neutral-800">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-xs text-neutral-400">{progress}%</span>
              <button
                onClick={cancelTagging}
                className="rounded-md border border-neutral-700 px-2 py-1 text-xs text-neutral-300 hover:bg-neutral-800"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={autoTagMissing}
              className="flex items-center gap-2 rounded-md bg-emerald-500 px-3 py-2 text-sm font-semibold text-black hover:bg-emerald-400"
            >
              <Wand2 className="h-4 w-4" />
              Auto-Tag Missing
            </button>
          )}
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search title, artist or album"
            className="w-72 rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </header>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-neutral-900 text-neutral-500">
            <tr>
              <th className="w-12 px-4 py-2 text-left font-medium">#</th>
              <th className="px-4 py-2 text-left font-medium">Title</th>
              <th className="px-4 py-2 text-left font-medium">Artist</th>
              <th className="px-4 py-2 text-left font-medium">Album</th>
              <th className="w-20 px-4 py-2 text-left font-medium">Duration</th>
              <th className="w-32 px-4 py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((track, index) => {
              const isCurrent = currentTrack?.id === track.id;
              const coverUrl = track.coverPath
                ? window.sonora.getAudioUrl(track.coverPath)
                : null;
              return (
                <tr
                  key={track.id}
                  onClick={() => playTrack(track, filtered)}
                  onDoubleClick={() => playTrack(track, filtered)}
                  className={`group cursor-pointer border-b border-neutral-800/50 transition-colors ${
                    isCurrent
                      ? 'bg-neutral-800/70 text-white'
                      : 'text-neutral-300 hover:bg-neutral-800/40'
                  }`}
                >
                  <td className="px-4 py-2 text-neutral-500">
                    {isCurrent && isPlaying ? (
                      <span className="text-emerald-400">♫</span>
                    ) : (
                      index + 1
                    )}
                  </td>
                  <td className="px-4 py-2 font-medium">
                    <div className="flex items-center gap-3">
                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt=""
                          className="h-10 w-10 rounded object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded bg-neutral-800 text-neutral-500">
                          <Music className="h-5 w-5" />
                        </div>
                      )}
                      <span className={isCurrent ? 'text-emerald-400' : ''}>
                        {track.title}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-2 text-neutral-400">{track.artist}</td>
                  <td className="px-4 py-2 text-neutral-400">{track.album}</td>
                  <td className="px-4 py-2 text-neutral-400">
                    {formatTime(track.duration)}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          autoTagTrack(track);
                        }}
                        disabled={taggingTrackId !== null}
                        className="rounded p-1.5 text-neutral-400 hover:text-emerald-400 disabled:opacity-50"
                        aria-label="Auto-tag"
                      >
                        <Wand2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(track.id);
                        }}
                        className="rounded p-1.5 text-neutral-400 hover:text-red-400"
                        aria-label="Toggle favorite"
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            track.isFavorite ? 'fill-red-500 text-red-500' : ''
                          }`}
                        />
                      </button>
                      <div className="relative" ref={openMenuId === track.id ? menuRef : null}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId((v) => (v === track.id ? null : track.id));
                          }}
                          className="rounded p-1.5 text-neutral-400 hover:text-white"
                          aria-label="More options"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                        {openMenuId === track.id && (
                          <div className="absolute right-0 z-20 mt-1 w-48 rounded-md border border-neutral-700 bg-neutral-800 py-1 shadow-lg">
                            {isPlaylistView && (
                              <button
                                onClick={() => {
                                  removeFromPlaylist(activeView as number, track.id);
                                  setOpenMenuId(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-neutral-200 hover:bg-neutral-700"
                              >
                                <ListMinus className="h-4 w-4" />
                                Remove from playlist
                              </button>
                            )}
                            {playlists.map((playlist) => (
                              <button
                                key={playlist.id}
                                onClick={() => {
                                  addToPlaylist(playlist.id, track.id);
                                  setOpenMenuId(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-neutral-200 hover:bg-neutral-700"
                              >
                                <ListPlus className="h-4 w-4" />
                                Add to {playlist.name}
                              </button>
                            ))}
                            {playlists.length === 0 && !isPlaylistView && (
                              <span className="block px-3 py-2 text-xs text-neutral-500">
                                No playlists yet
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="px-6 py-12 text-center text-sm text-neutral-500">
            No tracks found.
          </div>
        )}
      </div>

      {/* toasts */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rounded-md px-4 py-2 text-sm shadow-lg ${
              toast.kind === 'success'
                ? 'bg-emerald-600 text-white'
                : toast.kind === 'error'
                ? 'bg-red-600 text-white'
                : 'bg-neutral-800 text-white'
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </section>
  );
}