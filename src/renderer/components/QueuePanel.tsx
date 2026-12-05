import { X } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/format';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function QueuePanel({ open, onClose }: Props) {
  const { queue, currentIndex, currentTrack, playTrack, removeFromQueue } =
    usePlayerStore();

  if (!open) return null;

  const nowPlaying = currentTrack;
  const nextUp = queue
    .map((track, index) => ({ track, index }))
    .filter(({ index }) => index !== currentIndex);

  return (
    <div
      data-testid="queue-panel"
      className="fixed right-0 top-0 bottom-20 z-40 flex w-full max-w-md flex-col bg-neutral-950/95 backdrop-blur-md shadow-2xl"
    >
      <div className="flex items-center justify-between px-6 py-4">
        <h2 className="text-lg font-bold text-white">Queue</h2>
        <button
          onClick={onClose}
          className="rounded p-2 text-neutral-400 hover:text-white"
          aria-label="Close queue"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-auto px-6 pb-8">
        <div className="mb-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Now Playing
          </h3>
          {nowPlaying ? (
            <div className="flex items-center gap-3 rounded-md bg-neutral-800/60 p-3">
              {nowPlaying.coverPath ? (
                <img
                  src={window.sonora.getAudioUrl(nowPlaying.coverPath)}
                  alt=""
                  className="h-10 w-10 rounded object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded bg-neutral-800 text-neutral-500">
                  ♪
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-white">
                  {nowPlaying.title}
                </div>
                <div className="truncate text-xs text-neutral-400">
                  {nowPlaying.artist}
                </div>
              </div>
              <span className="text-xs text-neutral-500">
                {formatTime(nowPlaying.duration)}
              </span>
            </div>
          ) : (
            <div className="text-sm text-neutral-500">Nothing playing</div>
          )}
        </div>

        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Next Up
          </h3>
          {nextUp.length === 0 && (
            <div className="text-sm text-neutral-500">Queue is empty.</div>
          )}
          <ul className="flex flex-col gap-1">
            {nextUp.map(({ track, index }) => (
              <li
                key={`${track.id}-${index}`}
                className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-neutral-800/40"
              >
                <button
                  onClick={() => playTrack(track, queue)}
                  className="flex flex-1 items-center gap-3 text-left"
                >
                  {track.coverPath ? (
                    <img
                      src={window.sonora.getAudioUrl(track.coverPath)}
                      alt=""
                      className="h-8 w-8 rounded object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded bg-neutral-800 text-neutral-500">
                      ♪
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm text-white">{track.title}</div>
                    <div className="truncate text-xs text-neutral-400">
                      {track.artist}
                    </div>
                  </div>
                  <span className="text-xs text-neutral-500">
                    {formatTime(track.duration)}
                  </span>
                </button>
                <button
                  onClick={() => removeFromQueue(index)}
                  className="rounded p-1 text-neutral-500 hover:text-red-400"
                  aria-label="Remove from queue"
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
