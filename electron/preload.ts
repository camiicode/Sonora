import { contextBridge, ipcRenderer } from 'electron';
import type { Track, Playlist, NewTrack } from './database';

export interface SonoraAPI {
  openFolderDialog: () => Promise<string | null>;
  scanFolder: (folderPath: string) => Promise<Track[]>;
  getTracks: () => Promise<Track[]>;
  getFavorites: () => Promise<Track[]>;
  searchTracks: (query: string) => Promise<Track[]>;
  toggleFavorite: (trackId: number) => Promise<void>;
  createPlaylist: (name: string) => Promise<Playlist>;
  getPlaylists: () => Promise<Playlist[]>;
  deletePlaylist: (playlistId: number) => Promise<void>;
  addTrackToPlaylist: (playlistId: number, trackId: number) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: number, trackId: number) => Promise<void>;
  getPlaylistTracks: (playlistId: number) => Promise<Track[]>;
  getAudioUrl: (filePath: string) => string;
}

const api: SonoraAPI = {
  openFolderDialog: () => ipcRenderer.invoke('dialog:openFolder'),
  scanFolder: (folderPath) => ipcRenderer.invoke('scan:folder', folderPath),
  getTracks: () => ipcRenderer.invoke('db:getTracks'),
  getFavorites: () => ipcRenderer.invoke('db:getFavorites'),
  searchTracks: (query) => ipcRenderer.invoke('db:searchTracks', query),
  toggleFavorite: (trackId) => ipcRenderer.invoke('db:toggleFavorite', trackId),
  createPlaylist: (name) => ipcRenderer.invoke('db:createPlaylist', name),
  getPlaylists: () => ipcRenderer.invoke('db:getPlaylists'),
  deletePlaylist: (playlistId) => ipcRenderer.invoke('db:deletePlaylist', playlistId),
  addTrackToPlaylist: (playlistId, trackId) =>
    ipcRenderer.invoke('db:addTrackToPlaylist', playlistId, trackId),
  removeTrackFromPlaylist: (playlistId, trackId) =>
    ipcRenderer.invoke('db:removeTrackFromPlaylist', playlistId, trackId),
  getPlaylistTracks: (playlistId) => ipcRenderer.invoke('db:getPlaylistTracks', playlistId),
  getAudioUrl: (filePath) => `sonora://${encodeURIComponent(filePath)}`,
};

contextBridge.exposeInMainWorld('sonora', api);

declare global {
  interface Window {
    sonora: SonoraAPI;
  }
}
