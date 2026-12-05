import Database from 'better-sqlite3';
import path from 'node:path';

export interface Track {
  id: number;
  filePath: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  isFavorite: boolean;
  addedAt: number;
  coverPath: string;
  year?: number;
  featured?: string;
  lyrics?: string;
  isSyncedLyrics?: boolean;
}

export interface Playlist {
  id: number;
  name: string;
  createdAt: number;
}

export interface NewTrack {
  filePath: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  coverPath?: string;
  year?: number;
  featured?: string;
  lyrics?: string;
  isSyncedLyrics?: boolean;
}

interface RawTrack {
  id: number;
  file_path: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  is_favorite: number;
  added_at: number;
  cover_path: string | null;
  year: number | null;
  featured: string | null;
  lyrics: string | null;
  is_synced_lyrics: number | null;
}

interface RawPlaylist {
  id: number;
  name: string;
  created_at: number;
}

let db: Database.Database | null = null;

function defaultDbPath(): string {
  // Lazy require keeps this module testable without Electron.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { app } = require('electron');
  return path.join(app.getPath('userData'), 'sonora.db');
}

export function initDatabase(dbPath?: string): Database.Database {
  const resolvedPath = dbPath ?? defaultDbPath();
  db = new Database(resolvedPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS tracks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file_path TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      artist TEXT NOT NULL DEFAULT '',
      album TEXT NOT NULL DEFAULT '',
      duration REAL NOT NULL DEFAULT 0,
      is_favorite INTEGER NOT NULL DEFAULT 0,
      added_at INTEGER NOT NULL,
      cover_path TEXT,
      year INTEGER,
      featured TEXT,
      lyrics TEXT,
      is_synced_lyrics INTEGER
    );
    CREATE TABLE IF NOT EXISTS playlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS playlist_tracks (
      playlist_id INTEGER NOT NULL,
      track_id INTEGER NOT NULL,
      position INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (playlist_id, track_id),
      FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
      FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  // Migrate older databases that lack the new columns.
  const columns = db
    .prepare('PRAGMA table_info(tracks)')
    .all() as { name: string }[];
  const names = new Set(columns.map((c) => c.name));
  if (!names.has('cover_path')) {
    db.exec('ALTER TABLE tracks ADD COLUMN cover_path TEXT');
  }
  if (!names.has('year')) {
    db.exec('ALTER TABLE tracks ADD COLUMN year INTEGER');
  }
  if (!names.has('featured')) {
    db.exec('ALTER TABLE tracks ADD COLUMN featured TEXT');
  }
  if (!names.has('lyrics')) {
    db.exec('ALTER TABLE tracks ADD COLUMN lyrics TEXT');
  }
  if (!names.has('is_synced_lyrics')) {
    db.exec('ALTER TABLE tracks ADD COLUMN is_synced_lyrics INTEGER');
  }
  return db;
}

export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

export function closeDatabase(): void {
  db?.close();
  db = null;
}

function mapTrack(row: RawTrack): Track {
  return {
    id: row.id,
    filePath: row.file_path,
    title: row.title,
    artist: row.artist,
    album: row.album,
    duration: row.duration,
    isFavorite: row.is_favorite === 1,
    addedAt: row.added_at,
    coverPath: row.cover_path ?? '',
    year: row.year ?? undefined,
    featured: row.featured ?? undefined,
    lyrics: row.lyrics ?? undefined,
    isSyncedLyrics: row.is_synced_lyrics === 1,
  };
}

function mapPlaylist(row: RawPlaylist): Playlist {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
  };
}

export function upsertTrack(track: NewTrack): Track {
  const database = getDatabase();
  const now = Date.now();
  database
    .prepare(
      `INSERT INTO tracks (file_path, title, artist, album, duration, added_at, cover_path, year, featured, lyrics, is_synced_lyrics)
       VALUES (@filePath, @title, @artist, @album, @duration, @addedAt, @coverPath, @year, @featured, @lyrics, @isSyncedLyrics)
       ON CONFLICT(file_path) DO UPDATE SET
         title = excluded.title,
         artist = excluded.artist,
         album = excluded.album,
         duration = excluded.duration,
         cover_path = COALESCE(excluded.cover_path, tracks.cover_path),
         year = COALESCE(excluded.year, tracks.year),
         featured = COALESCE(excluded.featured, tracks.featured),
         lyrics = COALESCE(excluded.lyrics, tracks.lyrics),
         is_synced_lyrics = COALESCE(excluded.is_synced_lyrics, tracks.is_synced_lyrics)`
    )
    .run({
      filePath: track.filePath,
      title: track.title,
      artist: track.artist,
      album: track.album,
      duration: track.duration,
      addedAt: now,
      coverPath: track.coverPath ?? null,
      year: track.year ?? null,
      featured: track.featured ?? null,
      lyrics: track.lyrics ?? null,
      isSyncedLyrics: track.isSyncedLyrics ? 1 : (track.isSyncedLyrics === false ? 0 : null),
    });
  const row = database
    .prepare('SELECT * FROM tracks WHERE file_path = ?')
    .get(track.filePath) as RawTrack;
  return mapTrack(row);
}

export function updateTrack(filePath: string, patch: Partial<NewTrack>): Track {
  const database = getDatabase();
  const existing = database
    .prepare('SELECT * FROM tracks WHERE file_path = ?')
    .get(filePath) as RawTrack | undefined;
  if (!existing) {
    throw new Error(`Track not found: ${filePath}`);
  }
  database
    .prepare(
      `UPDATE tracks SET
         title = COALESCE(@title, title),
         artist = COALESCE(@artist, artist),
         album = COALESCE(@album, album),
         duration = COALESCE(@duration, duration),
         cover_path = COALESCE(@coverPath, cover_path),
         year = COALESCE(@year, year),
         featured = COALESCE(@featured, featured),
         lyrics = COALESCE(@lyrics, lyrics),
         is_synced_lyrics = COALESCE(@isSyncedLyrics, is_synced_lyrics)
       WHERE file_path = @filePath`
    )
    .run({
      filePath,
      title: patch.title ?? null,
      artist: patch.artist ?? null,
      album: patch.album ?? null,
      duration: patch.duration ?? null,
      coverPath: patch.coverPath ?? null,
      year: patch.year ?? null,
      featured: patch.featured ?? null,
      lyrics: patch.lyrics ?? null,
      isSyncedLyrics:
        patch.isSyncedLyrics === undefined
          ? null
          : patch.isSyncedLyrics
          ? 1
          : 0,
    });
  const row = database
    .prepare('SELECT * FROM tracks WHERE file_path = ?')
    .get(filePath) as RawTrack;
  return mapTrack(row);
}

export function getAllTracks(): Track[] {
  const rows = getDatabase()
    .prepare('SELECT * FROM tracks ORDER BY title COLLATE NOCASE')
    .all() as RawTrack[];
  return rows.map(mapTrack);
}

export function getFavoriteTracks(): Track[] {
  const rows = getDatabase()
    .prepare('SELECT * FROM tracks WHERE is_favorite = 1 ORDER BY title COLLATE NOCASE')
    .all() as RawTrack[];
  return rows.map(mapTrack);
}

export function searchTracks(query: string): Track[] {
  const like = `%${query.toLowerCase()}%`;
  const rows = getDatabase()
    .prepare(
      `SELECT * FROM tracks
       WHERE LOWER(title) LIKE ? OR LOWER(artist) LIKE ? OR LOWER(album) LIKE ?
       ORDER BY title COLLATE NOCASE`
    )
    .all(like, like, like) as RawTrack[];
  return rows.map(mapTrack);
}

export function toggleFavorite(trackId: number): void {
  getDatabase()
    .prepare('UPDATE tracks SET is_favorite = CASE WHEN is_favorite = 1 THEN 0 ELSE 1 END WHERE id = ?')
    .run(trackId);
}

export function createPlaylist(name: string): Playlist {
  const now = Date.now();
  const info = getDatabase()
    .prepare('INSERT INTO playlists (name, created_at) VALUES (?, ?)')
    .run(name, now);
  const row = getDatabase()
    .prepare('SELECT * FROM playlists WHERE id = ?')
    .get(info.lastInsertRowid) as RawPlaylist;
  return mapPlaylist(row);
}

export function getPlaylists(): Playlist[] {
  const rows = getDatabase()
    .prepare('SELECT * FROM playlists ORDER BY name COLLATE NOCASE')
    .all() as RawPlaylist[];
  return rows.map(mapPlaylist);
}

export function deletePlaylist(playlistId: number): void {
  getDatabase().prepare('DELETE FROM playlists WHERE id = ?').run(playlistId);
}

export function addTrackToPlaylist(playlistId: number, trackId: number): void {
  const database = getDatabase();
  const position = (database
    .prepare('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM playlist_tracks WHERE playlist_id = ?')
    .get(playlistId) as { next: number }).next;
  database
    .prepare(
      'INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, position) VALUES (?, ?, ?)'
    )
    .run(playlistId, trackId, position);
}

export function removeTrackFromPlaylist(playlistId: number, trackId: number): void {
  getDatabase()
    .prepare('DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?')
    .run(playlistId, trackId);
}

export function getPlaylistTracks(playlistId: number): Track[] {
  const rows = getDatabase()
    .prepare(
      `SELECT t.* FROM tracks t
       JOIN playlist_tracks pt ON pt.track_id = t.id
       WHERE pt.playlist_id = ?
       ORDER BY pt.position ASC`
    )
    .all(playlistId) as RawTrack[];
  return rows.map(mapTrack);
}

export function getSetting(key: string): string | null {
  const row = getDatabase()
    .prepare('SELECT value FROM settings WHERE key = ?')
    .get(key) as { value: string } | undefined;
  return row ? row.value : null;
}

export function setSetting(key: string, value: string): void {
  getDatabase()
    .prepare(
      `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    )
    .run(key, value);
}

export function deleteSetting(key: string): void {
  getDatabase().prepare('DELETE FROM settings WHERE key = ?').run(key);
}

export function getAllSettings(): Record<string, string> {
  const rows = getDatabase()
    .prepare('SELECT key, value FROM settings')
    .all() as { key: string; value: string }[];
  const result: Record<string, string> = {};
  for (const row of rows) result[row.key] = row.value;
  return result;
}
