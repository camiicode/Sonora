import { create } from 'zustand';
import type { Track, Playlist } from '../../../electron/database';

export type ActiveView = 'all' | 'favorites' | 'artists' | 'albums' | 'externalTools' | number;
export type RepeatMode = 'off' | 'all' | 'one';

interface PlayerState {
  tracks: Track[];
  playlists: Playlist[];
  activeView: ActiveView;
  searchQuery: string;
  currentTrack: Track | null;
  isPlaying: boolean;
  queue: Track[];
  currentIndex: number;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  volume: number;
  isMuted: boolean;

  loadAllTracks: () => Promise<void>;
  loadFavorites: () => Promise<void>;
  loadPlaylistTracks: (playlistId: number) => Promise<void>;
  loadPlaylists: () => Promise<void>;
  refreshCurrentView: () => Promise<void>;
  scanFolder: () => Promise<void>;
  setActiveView: (view: ActiveView) => Promise<void>;
  setSearchQuery: (query: string) => void;
  playTrack: (track: Track, queue?: Track[]) => void;
  togglePlay: () => void;
  setIsPlaying: (value: boolean) => void;
  next: () => void;
  prev: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  removeFromQueue: (index: number) => void;
  toggleFavorite: (trackId: number) => Promise<void>;
  createPlaylist: (name: string) => Promise<void>;
  deletePlaylist: (playlistId: number) => Promise<void>;
  addToPlaylist: (playlistId: number, trackId: number) => Promise<void>;
  removeFromPlaylist: (playlistId: number, trackId: number) => Promise<void>;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  tracks: [],
  playlists: [],
  activeView: 'all',
  searchQuery: '',
  currentTrack: null,
  isPlaying: false,
  queue: [],
  currentIndex: -1,
  isShuffle: false,
  repeatMode: 'off',
  volume: 0.8,
  isMuted: false,

  loadAllTracks: async () => {
    const tracks = await window.sonora.getTracks();
    set({ tracks });
  },

  loadFavorites: async () => {
    const tracks = await window.sonora.getFavorites();
    set({ tracks });
  },

  loadPlaylistTracks: async (playlistId) => {
    const tracks = await window.sonora.getPlaylistTracks(playlistId);
    set({ tracks });
  },

  loadPlaylists: async () => {
    const playlists = await window.sonora.getPlaylists();
    set({ playlists });
  },

  refreshCurrentView: async () => {
    const view = get().activeView;
    if (
      view === 'all' ||
      view === 'artists' ||
      view === 'albums' ||
      view === 'externalTools'
    )
      await get().loadAllTracks();
    else if (view === 'favorites') await get().loadFavorites();
    else await get().loadPlaylistTracks(view);
  },

  scanFolder: async () => {
    const folder = await window.sonora.openFolderDialog();
    if (!folder) return;
    await window.sonora.scanFolder(folder);
    await get().loadPlaylists();
    await get().refreshCurrentView();
  },

  setActiveView: async (view) => {
    set({ activeView: view, searchQuery: '' });
    if (
      view === 'all' ||
      view === 'artists' ||
      view === 'albums' ||
      view === 'externalTools'
    )
      await get().loadAllTracks();
    else if (view === 'favorites') await get().loadFavorites();
    else await get().loadPlaylistTracks(view);
  },

  setSearchQuery: (query) => set({ searchQuery: query }),

  playTrack: (track, queue) => {
    const q = queue && queue.length > 0 ? queue : get().tracks;
    const index = q.findIndex((t) => t.id === track.id);
    set({
      currentTrack: track,
      queue: q,
      currentIndex: index >= 0 ? index : 0,
      isPlaying: true,
    });
  },

  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),

  setIsPlaying: (value) => set({ isPlaying: value }),

  next: () => {
    const { queue, currentTrack, isShuffle, repeatMode } = get();
    if (queue.length === 0 || !currentTrack) return;
    const index = queue.findIndex((t) => t.id === currentTrack.id);
    let nextIndex: number;
    if (isShuffle) {
      nextIndex = Math.floor(Math.random() * queue.length);
    } else {
      nextIndex = index + 1;
      if (nextIndex >= queue.length) {
        if (repeatMode === 'all') nextIndex = 0;
        else {
          set({ isPlaying: false });
          return;
        }
      }
    }
    set({
      currentTrack: queue[nextIndex],
      currentIndex: nextIndex,
      isPlaying: true,
    });
  },

  prev: () => {
    const { queue, currentTrack } = get();
    if (queue.length === 0 || !currentTrack) return;
    const index = queue.findIndex((t) => t.id === currentTrack.id);
    const prevIndex = index <= 0 ? queue.length - 1 : index - 1;
    set({
      currentTrack: queue[prevIndex],
      currentIndex: prevIndex,
      isPlaying: true,
    });
  },

  toggleShuffle: () => set((state) => ({ isShuffle: !state.isShuffle })),

  cycleRepeat: () =>
    set((state) => {
      const modes: RepeatMode[] = ['off', 'all', 'one'];
      const idx = modes.indexOf(state.repeatMode);
      return { repeatMode: modes[(idx + 1) % modes.length] };
    }),

  setVolume: (value) => set({ volume: Math.min(1, Math.max(0, value)), isMuted: false }),

  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),

  removeFromQueue: (index) =>
    set((state) => {
      const queue = [...state.queue];
      queue.splice(index, 1);
      let currentIndex = state.currentIndex;
      if (index < currentIndex) currentIndex = Math.max(0, currentIndex - 1);
      if (index === currentIndex) currentIndex = Math.min(currentIndex, queue.length - 1);
      return { queue, currentIndex };
    }),

  toggleFavorite: async (trackId) => {
    await window.sonora.toggleFavorite(trackId);
    set((state) => {
      const update = (t: Track) =>
        t.id === trackId ? { ...t, isFavorite: !t.isFavorite } : t;
      return {
        tracks: state.tracks.map(update),
        currentTrack:
          state.currentTrack && state.currentTrack.id === trackId
            ? update(state.currentTrack)
            : state.currentTrack,
        queue: state.queue.map(update),
      };
    });
  },

  createPlaylist: async (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const playlist = await window.sonora.createPlaylist(trimmed);
    set((state) => ({ playlists: [...state.playlists, playlist] }));
  },

  deletePlaylist: async (playlistId) => {
    await window.sonora.deletePlaylist(playlistId);
    const wasActive = get().activeView === playlistId;
    set((state) => ({
      playlists: state.playlists.filter((p) => p.id !== playlistId),
      activeView: state.activeView === playlistId ? 'all' : state.activeView,
    }));
    if (wasActive) {
      await get().loadAllTracks();
    }
  },

  addToPlaylist: async (playlistId, trackId) => {
    await window.sonora.addTrackToPlaylist(playlistId, trackId);
  },

  removeFromPlaylist: async (playlistId, trackId) => {
    await window.sonora.removeTrackFromPlaylist(playlistId, trackId);
    set((state) => ({
      tracks: state.tracks.filter((t) => t.id !== trackId),
    }));
  },
}));