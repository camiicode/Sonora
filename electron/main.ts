import { app, BrowserWindow, dialog, ipcMain, net, protocol, shell } from 'electron';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import {
  initDatabase,
  closeDatabase,
  getAllTracks,
  upsertTrack,
  getFavoriteTracks,
  searchTracks,
  toggleFavorite,
  createPlaylist,
  getPlaylists,
  deletePlaylist,
  addTrackToPlaylist,
  removeTrackFromPlaylist,
  getPlaylistTracks,
  updateTrack,
} from './database';
import { scanFolder } from './scanner';
import { fetchMetadata } from './metadataFetcher';
import { writeTags } from './tagWriter';
import { fetchLyrics } from './lyricsFetcher';
import {
  getSetting,
  setSetting,
  deleteSetting,
  getAllSettings,
} from './database';
import {
  startWatchFolder,
  stopWatchFolder,
  isWatchActive,
  getWatchFolder,
  applyWatchSettings,
  setNotifyCallback,
  processNewFile,
} from './watcher';

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'sonora',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      bypassCSP: true,
    },
  },
]);

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 600,
    title: 'Sonora',
    backgroundColor: '#0a0a0a',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.setMenuBarVisibility(false);

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }
}

app.whenReady().then(() => {
  initDatabase(process.env.SONORA_DB_PATH);
  protocol.handle('sonora', (request) => {
    const rawUrl = request.url;
    let filePath = '';
    try {
      const parsed = new URL(rawUrl);
      if (parsed.hostname === 'local' || parsed.host === 'local') {
        filePath = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
      } else if (/^[a-zA-Z]:$/.test(parsed.host)) {
        filePath = decodeURIComponent(parsed.host + parsed.pathname);
      } else if (parsed.pathname && parsed.pathname !== '/') {
        filePath = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
      } else {
        filePath = decodeURIComponent(parsed.host + parsed.pathname);
      }
    } catch {
      filePath = decodeURIComponent(rawUrl.replace(/^sonora:\/\/+/, ''));
    }
    // Normalize Windows drive letter if a leading slash slipped through.
    if (/^\/[a-zA-Z]:/.test(filePath)) {
      filePath = filePath.slice(1);
    }
    return net.fetch(pathToFileURL(filePath).href);
  });

  createWindow();

  setNotifyCallback((track) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('watcher:newTrack', track);
    }
  });

  // Restore watch folder from settings.
  applyWatchSettings();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  closeDatabase();
  if (process.platform !== 'darwin') app.quit();
});

// ---------- IPC handlers ----------

ipcMain.handle('dialog:openFolder', async () => {
  // Allow E2E tests to bypass the native directory picker.
  if (process.env.SONORA_TEST_MUSIC_DIR) {
    return process.env.SONORA_TEST_MUSIC_DIR;
  }
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select music folder',
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle('scan:folder', async (_event, folderPath: string) => {
  const scanned = await scanFolder(folderPath);
  const tracks = [];
  for (const item of scanned) {
    tracks.push(upsertTrack(item));
  }
  return tracks;
});

ipcMain.handle('metadata:fetch', async (_event, filePath: string) => {
  return fetchMetadata(filePath);
});

ipcMain.handle('lyrics:fetch', async (_event, params: any) => {
  return fetchLyrics(params);
});

ipcMain.handle('tags:write', async (_event, filePath: string, metadata: any) => {
  await writeTags(filePath, metadata);
  updateTrack(filePath, {
    title: metadata.title,
    artist: metadata.artist,
    album: metadata.album,
    year: metadata.year,
    featured: Array.isArray(metadata.featured)
      ? metadata.featured.join(', ')
      : metadata.featured,
    coverPath: metadata.coverPath,
  });
  return true;
});

ipcMain.handle('db:getTracks', () => getAllTracks());
ipcMain.handle('db:getFavorites', () => getFavoriteTracks());
ipcMain.handle('db:searchTracks', (_event, query: string) => searchTracks(query));
ipcMain.handle('db:toggleFavorite', (_event, trackId: number) => {
  toggleFavorite(trackId);
  return true;
});
ipcMain.handle('db:createPlaylist', (_event, name: string) => createPlaylist(name));
ipcMain.handle('db:getPlaylists', () => getPlaylists());
ipcMain.handle('db:deletePlaylist', (_event, playlistId: number) => {
  deletePlaylist(playlistId);
  return true;
});
ipcMain.handle('db:addTrackToPlaylist', (_event, playlistId: number, trackId: number) => {
  addTrackToPlaylist(playlistId, trackId);
  return true;
});
ipcMain.handle('db:removeTrackFromPlaylist', (_event, playlistId: number, trackId: number) => {
  removeTrackFromPlaylist(playlistId, trackId);
  return true;
});
ipcMain.handle('db:getPlaylistTracks', (_event, playlistId: number) => getPlaylistTracks(playlistId));
ipcMain.handle('db:updateTrack', (_event, filePath: string, patch: any) => updateTrack(filePath, patch));

// ---------- External tools & settings IPC ----------

ipcMain.handle('settings:getAll', () => getAllSettings());

ipcMain.handle('settings:set', (_event, key: string, value: string) => {
  setSetting(key, value);
  return true;
});

ipcMain.handle('settings:delete', (_event, key: string) => {
  deleteSetting(key);
  return true;
});

ipcMain.handle('shell:openExternal', (_event, url: string) => {
  shell.openExternal(url);
  return true;
});

ipcMain.handle('dialog:openFile', async (_event, filters?: { name: string; extensions: string[] }[]) => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: filters ?? [{ name: 'Executable', extensions: ['exe', 'app', 'bin'] }],
    title: 'Select tool executable',
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle('tool:link', (_event, name: string, toolPath: string) => {
  const raw = getSetting('linked_tools');
  const tools: { name: string; path: string }[] = raw ? JSON.parse(raw) : [];
  const filtered = tools.filter((t) => t.name !== name);
  filtered.push({ name, path: toolPath });
  setSetting('linked_tools', JSON.stringify(filtered));
  return filtered;
});

ipcMain.handle('tool:unlink', (_event, name: string) => {
  const raw = getSetting('linked_tools');
  const tools: { name: string; path: string }[] = raw ? JSON.parse(raw) : [];
  const filtered = tools.filter((t) => t.name !== name);
  setSetting('linked_tools', JSON.stringify(filtered));
  return filtered;
});

ipcMain.handle('tool:getLinked', () => {
  const raw = getSetting('linked_tools');
  return raw ? JSON.parse(raw) : [];
});

ipcMain.handle('tool:launch', async (_event, toolPath: string) => {
  const error = await shell.openPath(toolPath);
  return error ? { ok: false, error } : { ok: true };
});

ipcMain.handle('watch:getStatus', () => ({
  folder: getWatchFolder() ?? getSetting('watch_folder'),
  enabled: getSetting('watch_enabled') === '1',
  autoTag: getSetting('auto_tag_watched') === '1',
}));

ipcMain.handle('watch:setFolder', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select watch folder',
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  const folder = result.filePaths[0];
  setSetting('watch_folder', folder);
  if (getSetting('watch_enabled') === '1') {
    startWatchFolder(folder);
  }
  return folder;
});

ipcMain.handle('watch:setEnabled', (_event, enabled: boolean) => {
  setSetting('watch_enabled', enabled ? '1' : '0');
  if (enabled) {
    const folder = getSetting('watch_folder');
    if (folder) startWatchFolder(folder);
  } else {
    stopWatchFolder();
  }
  return true;
});

ipcMain.handle('watch:setAutoTag', (_event, enabled: boolean) => {
  setSetting('auto_tag_watched', enabled ? '1' : '0');
  return true;
});
