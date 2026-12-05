import { app, BrowserWindow, dialog, ipcMain, net, protocol } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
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
} from './database';
import { scanFolder } from './scanner';

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 600,
    title: 'Sonora',
    backgroundColor: '#0a0a0a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }
}

app.whenReady().then(() => {
  initDatabase();
  protocol.handle('sonora', (request) => {
    const filePath = decodeURIComponent(request.url.replace('sonora://', ''));
    return net.fetch(pathToFileURL(filePath).href);
  });

  createWindow();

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
