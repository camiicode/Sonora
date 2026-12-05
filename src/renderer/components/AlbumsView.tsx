import { useMemo, useState } from 'react';
import { Play, Music } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { groupAlbums } from '../utils/grouping';
import { formatTime } from '../utils/format';

export function AlbumsView() {
  const { tracks, playTrack } = usePlayerStore();
  const albums = useMemo(() => groupAlbums(tracks), [tracks]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const selected = albums.find((a) => a.key === selectedKey) ?? null;

  if (selected) {
    return (
      <section className="flex h-full flex-1 flex-col overflow-hidden bg-neutral-900">
        <header className="flex items-center gap-4 border-b border-neutral-800 px-6 py-4">
          <button
            onClick={() => setSelectedKey(null)}
            className="text-sm text-neutral-400 hover:text-white"
          >
            ← Back
          </button>
          <div className="flex items-center gap-3">
            {selected.coverPath ? (
              <img
                src={window.sonora.getAudioUrl(selected.coverPath)}
                alt=""
                className="h-16 w-16 rounded object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded bg-neutral-800 text-neutral-500">
                <Music className="h-6 w-6" />
              </div>
            )}
            <div>
              <h2 className="text-xl font-bold text-white">{selected.title}</h2>
              <p className="text-sm text-neutral-400">
                {selected.artist}
                {selected.year ? ` · ${selected.year}` : ''}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              if (selected.tracks.length > 0) {
                playTrack(selected.tracks[0], selected.tracks);
              }
            }}
            className="ml-auto flex items-center gap-2 rounded-md bg-emerald-500 px-3 py-2 text-sm font-semibold text-black hover:bg-emerald-400"
          >
            <Play className="h-4 w-4" />
            Play Album
          </button>
        </header>
        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm">
            <tbody>
              {selected.tracks.map((track, index) => (
                <tr
                  key={track.id}
                  onClick={() => playTrack(track, selected.tracks)}
                  className="cursor-pointer border-b border-neutral-800/50 text-neutral-300 hover:bg-neutral-800/40"
                >
                  <td className="w-12 px-4 py-2 text-neutral-500">{index + 1}</td>
                  <td className="px-4 py-2 font-medium text-white">{track.title}</td>
                  <td className="px-4 py-2 text-neutral-400">{track.artist}</td>
                  <td className="w-20 px-4 py-2 text-neutral-400">
                    {formatTime(track.duration)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <section className="flex h-full flex-1 flex-col overflow-hidden bg-neutral-900">
      <header className="border-b border-neutral-800 px-6 py-4">
        <h2 className="text-xl font-bold text-white">Albums</h2>
      </header>
      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {albums.map((album) => (
            <button
              key={album.key}
              onClick={() => setSelectedKey(album.key)}
              className="flex flex-col items-start gap-2 rounded-lg bg-neutral-800/40 p-3 text-left transition-colors hover:bg-neutral-800"
            >
              {album.coverPath ? (
                <img
                  src={window.sonora.getAudioUrl(album.coverPath)}
                  alt=""
                  className="aspect-square w-full rounded object-cover"
                />
              ) : (
                <div className="flex aspect-square w-full items-center justify-center rounded bg-neutral-800 text-neutral-500">
                  <Music className="h-8 w-8" />
                </div>
              )}
              <div className="w-full">
                <div className="truncate text-sm font-medium text-white">
                  {album.title}
                </div>
                <div className="truncate text-xs text-neutral-400">
                  {album.artist}
                  {album.year ? ` · ${album.year}` : ''}
                </div>
              </div>
            </button>
          ))}
        </div>
        {albums.length === 0 && (
          <div className="py-12 text-center text-sm text-neutral-500">
            No albums found.
          </div>
        )}
      </div>
    </section>
  );
}
