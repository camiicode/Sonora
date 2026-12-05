import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  initDatabase,
  closeDatabase,
  upsertTrack,
  getAllTracks,
  getFavoriteTracks,
  searchTracks,
  toggleFavorite,
  createPlaylist,
  getPlaylists,
  deletePlaylist,
  addTrackToPlaylist,
  removeTrackFromPlaylist,
  getPlaylistTracks,
} from '../electron/database';

const sampleTrack = {
  filePath: '/music/song.mp3',
  title: 'Song',
  artist: 'Artist',
  album: 'Album',
  duration: 120,
};

beforeEach(() => {
  initDatabase(':memory:');
});

afterEach(() => {
  closeDatabase();
});

describe('database', () => {
  it('upserts and retrieves tracks', () => {
    const track = upsertTrack(sampleTrack);
    expect(track.id).toBeGreaterThan(0);
    expect(track.title).toBe('Song');
    expect(getAllTracks()).toHaveLength(1);
  });

  it('updates existing track on upsert', () => {
    upsertTrack(sampleTrack);
    upsertTrack({ ...sampleTrack, title: 'Renamed' });
    const tracks = getAllTracks();
    expect(tracks).toHaveLength(1);
    expect(tracks[0].title).toBe('Renamed');
  });

  it('toggles favorite', () => {
    const track = upsertTrack(sampleTrack);
    toggleFavorite(track.id);
    expect(getFavoriteTracks()).toHaveLength(1);
    toggleFavorite(track.id);
    expect(getFavoriteTracks()).toHaveLength(0);
  });

  it('searches by title or artist', () => {
    upsertTrack(sampleTrack);
    upsertTrack({ ...sampleTrack, filePath: '/music/other.mp3', title: 'Other', artist: 'Nobody' });
    expect(searchTracks('song')).toHaveLength(1);
    expect(searchTracks('nobody')).toHaveLength(1);
    expect(searchTracks('nope')).toHaveLength(0);
  });

  it('creates and deletes playlists', () => {
    const playlist = createPlaylist('My Playlist');
    expect(playlist.name).toBe('My Playlist');
    expect(getPlaylists()).toHaveLength(1);
    deletePlaylist(playlist.id);
    expect(getPlaylists()).toHaveLength(0);
  });

  it('adds and removes tracks from playlist', () => {
    const track = upsertTrack(sampleTrack);
    const playlist = createPlaylist('P');
    addTrackToPlaylist(playlist.id, track.id);
    expect(getPlaylistTracks(playlist.id)).toHaveLength(1);
    removeTrackFromPlaylist(playlist.id, track.id);
    expect(getPlaylistTracks(playlist.id)).toHaveLength(0);
  });

  it('ignores duplicate playlist track', () => {
    const track = upsertTrack(sampleTrack);
    const playlist = createPlaylist('P');
    addTrackToPlaylist(playlist.id, track.id);
    addTrackToPlaylist(playlist.id, track.id);
    expect(getPlaylistTracks(playlist.id)).toHaveLength(1);
  });
});
