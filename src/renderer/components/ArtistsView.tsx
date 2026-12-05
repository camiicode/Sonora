import { useMemo, useState } from 'react';
import { Music } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { groupArtists } from '../utils/grouping';
import { formatTime } from '../utils/format';

export function ArtistsView() {
  const { tracks, playTrack } = usePlayerStore();
  const artists = useMemo(() => groupArtists(tracks), [tracks]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const selected = artists.find((a) => a.key === selectedKey) ?? null;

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
                className="h-16 w-16 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-neutral-800 text-neutral-500">
                <Music className="h-6 w-6" />
              </div>
            )}
            <div>
              <h2 className="text-xl font-bold text-white">{selected.name}</h2>
              <p className="text-sm text-neutral-400">
                {selected.tracks.length} tracks
              </p>
            </div>
          </div>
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
                  <td className="px-4 py-2 text-neutral-400">{track.album}</td>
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
        <h2 className="text-xl font-bold text-white">Artists</h2>
      </header>
      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {artists.map((artist) => (
            <button
              key={artist.key}
              onClick={() => setSelectedKey(artist.key)}
              className="flex flex-col items-center gap-2 rounded-lg bg-neutral-800/40 p-4 text-center transition-colors hover:bg-neutral-800"
            >
              {artist.coverPath ? (
                <img
                  src={window.sonora.getAudioUrl(artist.coverPath)}
                  alt=""
                  className="h-24 w-24 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-neutral-800 text-neutral-500">
                  <Music className="h-8 w-8" />
                </div>
              )}
              <div className="w-full">
                <div className="truncate text-sm font-medium text-white">
                  {artist.name}
                </div>
                <div className="text-xs text-neutral-400">
                  {artist.tracks.length} tracks
                </div>
              </div>
            </button>
          ))}
        </div>
        {artists.length === 0 && (
          <div className="py-12 text-center text-sm text-neutral-500">
            No artists found.
          </div>
        )}
      </div>
    </section>
  );
}
