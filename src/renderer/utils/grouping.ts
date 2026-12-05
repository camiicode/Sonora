import type { Track } from '../../../electron/database';

export interface AlbumGroup {
  key: string;
  title: string;
  artist: string;
  year?: number;
  coverPath?: string;
  tracks: Track[];
}

export function groupAlbums(tracks: Track[]): AlbumGroup[] {
  const map = new Map<string, AlbumGroup>();
  for (const track of tracks) {
    const key = `${track.album}::${track.artist}`;
    let group = map.get(key);
    if (!group) {
      group = {
        key,
        title: track.album && track.album.trim().length > 0 ? track.album : 'Unknown Album',
        artist: track.artist && track.artist.trim().length > 0 ? track.artist : 'Unknown Artist',
        year: track.year,
        coverPath: track.coverPath,
        tracks: [],
      };
      map.set(key, group);
    }
    group.tracks.push(track);
    if (!group.coverPath && track.coverPath) group.coverPath = track.coverPath;
    if (!group.year && track.year) group.year = track.year;
  }
  return [...map.values()].sort((a, b) => a.title.localeCompare(b.title));
}

export interface ArtistGroup {
  key: string;
  name: string;
  coverPath?: string;
  tracks: Track[];
}

export function groupArtists(tracks: Track[]): ArtistGroup[] {
  const map = new Map<string, ArtistGroup>();
  for (const track of tracks) {
    const name = track.artist && track.artist.trim().length > 0 ? track.artist : 'Unknown Artist';
    let group = map.get(name);
    if (!group) {
      group = {
        key: name,
        name,
        coverPath: track.coverPath,
        tracks: [],
      };
      map.set(name, group);
    }
    group.tracks.push(track);
    if (!group.coverPath && track.coverPath) group.coverPath = track.coverPath;
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}
