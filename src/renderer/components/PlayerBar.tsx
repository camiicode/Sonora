import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Mic,
  ListMusic,
} from 'lucide-react';
import { LyricsPanel } from './LyricsPanel';
import { QueuePanel } from './QueuePanel';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/format';

export function PlayerBar() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const {
    currentTrack,
    isPlaying,
    setIsPlaying,
    next,
    prev,
    isShuffle,
    toggleShuffle,
    repeatMode,
    cycleRepeat,
    volume,
    isMuted,
    setVolume,
    toggleMute,
  } = usePlayerStore();

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);

  // play/pause sync
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      if (audio.src) {
        audio.play().catch(() => setIsPlaying(false));
      }
    } else {
      audio.pause();
    }
  }, [isPlaying, setIsPlaying]);

  // volume sync
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  // load new track
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    const url = window.sonora.getAudioUrl(currentTrack.filePath);
    audio.src = url;
    audio.load();
    if (isPlaying) {
      audio.play().catch(() => setIsPlaying(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack]);

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTime(audio.currentTime);
  };

  const handleLoadedMetadata = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setDuration(audio.duration || 0);
  };

  const handleEnded = () => {
    const { repeatMode } = usePlayerStore.getState();
    const audio = audioRef.current;
    if (repeatMode === 'one' && audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
      return;
    }
    next();
  };

  const seek = (value: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setCurrentTime(value);
  };

  if (!currentTrack) {
    return (
      <footer className="flex h-20 items-center justify-center border-t border-neutral-800 bg-neutral-950 text-sm text-neutral-500">
        Select a track to play
      </footer>
    );
  }

  return (
    <>
    <footer className="flex h-20 items-center gap-4 border-t border-neutral-800 bg-neutral-950 px-4">
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
      />

      {/* track info */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {currentTrack.coverPath ? (
          <img
            src={window.sonora.getAudioUrl(currentTrack.coverPath)}
            alt=""
            className="h-12 w-12 rounded object-cover"
          />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded bg-neutral-800 text-neutral-500">
            ♪
          </div>
        )}
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-white">
            {currentTrack.title}
          </div>
          <div className="truncate text-xs text-neutral-400">
            {currentTrack.artist}
          </div>
        </div>
      </div>

      {/* controls */}
      <div className="flex flex-1 flex-col items-center gap-1">
        <div className="flex items-center gap-4">
          <button
            onClick={toggleShuffle}
            className={`text-neutral-400 hover:text-white ${
              isShuffle ? 'text-emerald-400' : ''
            }`}
            aria-label="Shuffle"
          >
            <Shuffle className="h-4 w-4" />
          </button>
          <button onClick={prev} className="text-neutral-300 hover:text-white" aria-label="Previous">
            <SkipBack className="h-5 w-5" />
          </button>
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black hover:scale-105"
            aria-label="Play pause"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button onClick={next} className="text-neutral-300 hover:text-white" aria-label="Next">
            <SkipForward className="h-5 w-5" />
          </button>
          <button
            onClick={cycleRepeat}
            className={`text-neutral-400 hover:text-white ${
              repeatMode !== 'off' ? 'text-emerald-400' : ''
            }`}
            aria-label="Repeat"
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="h-4 w-4" />
            ) : (
              <Repeat className="h-4 w-4" />
            )}
          </button>
        </div>
        <div className="flex w-full max-w-md items-center gap-2">
          <span className="w-10 text-right text-xs text-neutral-400">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={currentTime}
            onChange={(e) => seek(Number(e.target.value))}
            className="flex-1 accent-emerald-500"
          />
          <span className="w-10 text-xs text-neutral-400">{formatTime(duration)}</span>
        </div>
      </div>

      {/* volume */}
      <div className="flex flex-1 items-center justify-end gap-2">
        <button
          onClick={() => setQueueOpen((v) => !v)}
          className={`text-neutral-400 hover:text-white ${queueOpen ? 'text-emerald-400' : ''}`}
          aria-label="Queue"
        >
          <ListMusic className="h-4 w-4" />
        </button>
        <button
          onClick={() => setLyricsOpen((v) => !v)}
          className={`text-neutral-400 hover:text-white ${lyricsOpen ? 'text-emerald-400' : ''}`}
          aria-label="Lyrics"
        >
          <Mic className="h-4 w-4" />
        </button>
        <button
          onClick={toggleMute}
          className="text-neutral-400 hover:text-white"
          aria-label="Mute"
        >
          {isMuted || volume === 0 ? (
            <VolumeX className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={isMuted ? 0 : volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          className="w-24 accent-emerald-500"
        />
      </div>
    </footer>
    <>
      <LyricsPanel
        open={lyricsOpen}
        track={currentTrack}
        currentTime={currentTime}
        onSeek={seek}
        onClose={() => setLyricsOpen(false)}
      />
      <QueuePanel open={queueOpen} onClose={() => setQueueOpen(false)} />
    </>
    </>
  );
}
