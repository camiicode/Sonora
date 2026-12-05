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
  fetchMetadata: (filePath: string) => Promise<any>;
  fetchLyrics: (params: {
    trackName: string;
    artistName?: string;
    albumName?: string;
    duration?: number;
  }) => Promise<{ lyrics: string; isSynced: boolean } | null>;
  writeTags: (filePath: string, metadata: any) => Promise<boolean>;
  updateTrack: (filePath: string, patch: any) => Promise<Track>;
  getSettings: () => Promise<Record<string, string>>;
  setSetting: (key: string, value: string) => Promise<boolean>;
  deleteSetting: (key: string) => Promise<boolean>;
  openExternal: (url: string) => Promise<boolean>;
  openFileDialog: (filters?: { name: string; extensions: string[] }[]) => Promise<string | null>;
  getLinkedTools: () => Promise<{ name: string; path: string }[]>;
  linkTool: (name: string, toolPath: string) => Promise<{ name: string; path: string }[]>;
  unlinkTool: (name: string) => Promise<{ name: string; path: string }[]>;
  launchTool: (toolPath: string) => Promise<{ ok: boolean; error?: string }>;
  getWatchStatus: () => Promise<{ folder: string | null; enabled: boolean; autoTag: boolean }>;
  setWatchFolder: () => Promise<string | null>;
  setWatchEnabled: (enabled: boolean) => Promise<boolean>;
  setWatchAutoTag: (enabled: boolean) => Promise<boolean>;
  onWatchedTrack: (callback: (track: Track) => void) => () => void;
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
  getAudioUrl: (filePath) => `sonora://local/${encodeURIComponent(filePath)}`,
  fetchMetadata: (filePath) => ipcRenderer.invoke('metadata:fetch', filePath),
  fetchLyrics: (params) => ipcRenderer.invoke('lyrics:fetch', params),
  writeTags: (filePath, metadata) => ipcRenderer.invoke('tags:write', filePath, metadata),
  updateTrack: (filePath, patch) => ipcRenderer.invoke('db:updateTrack', filePath, patch),
  getSettings: () => ipcRenderer.invoke('settings:getAll'),
  setSetting: (key, value) => ipcRenderer.invoke('settings:set', key, value),
  deleteSetting: (key) => ipcRenderer.invoke('settings:delete', key),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  openFileDialog: (filters) => ipcRenderer.invoke('dialog:openFile', filters),
  getLinkedTools: () => ipcRenderer.invoke('tool:getLinked'),
  linkTool: (name, toolPath) => ipcRenderer.invoke('tool:link', name, toolPath),
  unlinkTool: (name) => ipcRenderer.invoke('tool:unlink', name),
  launchTool: (toolPath) => ipcRenderer.invoke('tool:launch', toolPath),
  getWatchStatus: () => ipcRenderer.invoke('watch:getStatus'),
  setWatchFolder: () => ipcRenderer.invoke('watch:setFolder'),
  setWatchEnabled: (enabled) => ipcRenderer.invoke('watch:setEnabled', enabled),
  setWatchAutoTag: (enabled) => ipcRenderer.invoke('watch:setAutoTag', enabled),
  onWatchedTrack: (callback) => {
    const handler = (_event: any, track: Track) => callback(track);
    ipcRenderer.on('watcher:newTrack', handler);
    return () => ipcRenderer.removeListener('watcher:newTrack', handler);
  },
};

contextBridge.exposeInMainWorld('sonora', api);

declare global {
  interface Window {
    sonora: SonoraAPI;
  }
}
