import { useState, type ReactNode } from 'react';
import { Music, Heart, Plus, Trash2, FolderPlus, Users, Disc3, Plug } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';

export function Sidebar() {
  const {
    playlists,
    activeView,
    setActiveView,
    scanFolder,
    createPlaylist,
    deletePlaylist,
  } = usePlayerStore();

  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    await createPlaylist(newPlaylistName);
    setNewPlaylistName('');
    setIsCreating(false);
  };

  const navButton = (
    label: string,
    icon: ReactNode,
    view: 'all' | 'favorites' | 'artists' | 'albums' | 'externalTools',
    active: boolean
  ) => (
    <button
      onClick={() => setActiveView(view)}
      className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        active
          ? 'bg-neutral-800 text-white'
          : 'text-neutral-400 hover:bg-neutral-800/60 hover:text-white'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <aside className="flex h-full w-60 flex-col gap-4 border-r border-neutral-800 bg-neutral-950 p-4">
      <div className="flex items-center gap-2 px-1">
        <Music className="h-6 w-6 text-emerald-400" />
        <span className="text-lg font-bold text-white">Sonora</span>
      </div>

      <nav className="flex flex-col gap-1">
        {navButton('All Songs', <Music className="h-4 w-4" />, 'all', activeView === 'all')}
        {navButton('Favorites', <Heart className="h-4 w-4" />, 'favorites', activeView === 'favorites')}
        {navButton('Artists', <Users className="h-4 w-4" />, 'artists', activeView === 'artists')}
        {navButton('Albums', <Disc3 className="h-4 w-4" />, 'albums', activeView === 'albums')}
        {navButton('External Tools', <Plug className="h-4 w-4" />, 'externalTools', activeView === 'externalTools')}
      </nav>

      <button
        onClick={scanFolder}
        className="flex w-full items-center justify-center gap-2 rounded-md bg-emerald-500 px-3 py-2 text-sm font-semibold text-black transition-colors hover:bg-emerald-400"
      >
        <FolderPlus className="h-4 w-4" />
        Add Music Folder
      </button>

      <div className="mt-2 flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Playlists
          </span>
          <button
            onClick={() => setIsCreating((v) => !v)}
            className="rounded p-1 text-neutral-400 hover:bg-neutral-800 hover:text-white"
            aria-label="Create playlist"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {isCreating && (
          <div className="flex gap-1">
            <input
              autoFocus
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreate();
                if (e.key === 'Escape') setIsCreating(false);
              }}
              placeholder="Playlist name"
              className="flex-1 rounded-md border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm text-white placeholder-neutral-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              onClick={handleCreate}
              className="rounded-md bg-emerald-500 px-2 text-sm font-semibold text-black hover:bg-emerald-400"
            >
              OK
            </button>
          </div>
        )}

        <ul className="flex flex-col gap-1">
          {playlists.map((playlist) => {
            const active = activeView === playlist.id;
            return (
              <li key={playlist.id} className="group flex items-center gap-1">
                <button
                  onClick={() => setActiveView(playlist.id)}
                  className={`flex flex-1 items-center truncate rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-neutral-800 text-white'
                      : 'text-neutral-400 hover:bg-neutral-800/60 hover:text-white'
                  }`}
                >
                  <span className="truncate">{playlist.name}</span>
                </button>
                <button
                  onClick={() => deletePlaylist(playlist.id)}
                  className="rounded p-1 text-neutral-500 opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100"
                  aria-label={`Delete ${playlist.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}