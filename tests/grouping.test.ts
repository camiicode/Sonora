import { describe, it, expect } from 'vitest';
import { groupAlbums, groupArtists } from '@/renderer/utils/grouping';

const tracks = [
  { id: 1, filePath: '/a.mp3', title: 'Song 1', artist: 'Artist A', album: 'Album X', duration: 100, isFavorite: false, addedAt: 1, coverPath: '/cover1.jpg', year: 2020 },
  { id: 2, filePath: '/b.mp3', title: 'Song 2', artist: 'Artist A', album: 'Album X', duration: 120, isFavorite: false, addedAt: 2, coverPath: '', year: 2020 },
  { id: 3, filePath: '/c.mp3', title: 'Song 3', artist: 'Artist B', album: 'Album Y', duration: 90, isFavorite: false, addedAt: 3, coverPath: '/cover2.jpg', year: 2021 },
] as any;

describe('groupAlbums', () => {
  it('groups tracks by album+artist', () => {
    const albums = groupAlbums(tracks);
    expect(albums).toHaveLength(2);
    const first = albums.find((a) => a.title === 'Album X')!;
    expect(first.tracks).toHaveLength(2);
    expect(first.coverPath).toBe('/cover1.jpg');
  });
});

describe('groupArtists', () => {
  it('groups tracks by artist', () => {
    const artists = groupArtists(tracks);
    expect(artists).toHaveLength(2);
    const a = artists.find((x) => x.name === 'Artist A')!;
    expect(a.tracks).toHaveLength(2);
  });
});
