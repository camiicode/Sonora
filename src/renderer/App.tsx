import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TrackList } from './components/TrackList';
import { AlbumsView } from './components/AlbumsView';
import { ArtistsView } from './components/ArtistsView';
import { ExternalToolsView } from './components/ExternalToolsView';
import { PlayerBar } from './components/PlayerBar';
import { usePlayerStore } from './store/usePlayerStore';
import { extractDominantColor, FALLBACK_ACCENT } from './utils/colorExtractor';

export default function App() {
  const { loadAllTracks, loadPlaylists, activeView, currentTrack } =
    usePlayerStore();

  useEffect(() => {
    const unsubscribe = window.sonora.onWatchedTrack(() => {
      usePlayerStore.getState().refreshCurrentView();
    });
    return unsubscribe;
  }, []);

  const [accent, setAccent] = useState(FALLBACK_ACCENT);

  useEffect(() => {
    loadAllTracks();
    loadPlaylists();
  }, [loadAllTracks, loadPlaylists]);

  useEffect(() => {
    if (!currentTrack?.coverPath) {
      setAccent(FALLBACK_ACCENT);
      return;
    }
    const src = window.sonora.getAudioUrl(currentTrack.coverPath);
    let cancelled = false;
    extractDominantColor(src).then((color) => {
      if (!cancelled) setAccent(color);
    });
    return () => {
      cancelled = true;
    };
  }, [currentTrack]);

  // Global keyboard shortcuts.
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isInput =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (event.code === 'Space' && !isInput) {
        event.preventDefault();
        usePlayerStore.getState().togglePlay();
      }
      if (event.altKey && event.key === 'ArrowLeft') {
        event.preventDefault();
        usePlayerStore.getState().prev();
      }
      if (event.altKey && event.key === 'ArrowRight') {
        event.preventDefault();
        usePlayerStore.getState().next();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Media Session API for OS-level controls.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const track = currentTrack;
    if (!track) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album,
        artwork: track.coverPath
          ? [{ src: window.sonora.getAudioUrl(track.coverPath) }]
          : [],
      });
    } catch {
      // Ignore unsupported metadata.
    }
    navigator.mediaSession.setActionHandler('play', () =>
      usePlayerStore.getState().setIsPlaying(true)
    );
    navigator.mediaSession.setActionHandler('pause', () =>
      usePlayerStore.getState().setIsPlaying(false)
    );
    navigator.mediaSession.setActionHandler('previoustrack', () =>
      usePlayerStore.getState().prev()
    );
    navigator.mediaSession.setActionHandler('nexttrack', () =>
      usePlayerStore.getState().next()
    );
  }, [currentTrack]);

  const mainView =
    activeView === 'albums' ? (
      <AlbumsView />
    ) :     activeView === 'artists' ? (
      <ArtistsView />
    ) : activeView === 'externalTools' ? (
      <ExternalToolsView />
    ) : (
      <TrackList />
    );

  return (
    <div
      className="flex h-screen flex-col text-neutral-100 transition-all duration-700"
      style={{
        background: `linear-gradient(180deg, ${accent}22 0%, #0a0a0a 45%)`,
      }}
    >
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        {mainView}
      </div>
      <PlayerBar />
    </div>
  );
}
