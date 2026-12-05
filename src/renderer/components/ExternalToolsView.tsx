import { useEffect, useState } from 'react';
import { ExternalLink, Plug, FolderSearch, Trash2 } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';

interface LinkedTool {
  name: string;
  path: string;
}

interface CatalogItem {
  name: string;
  description: string;
  url: string;
}

const CATALOG: CatalogItem[] = [
  {
    name: 'yt-dlp',
    description:
      'Open-source command-line audio/video downloader. Use it to fetch media you are allowed to download.',
    url: 'https://github.com/yt-dlp/yt-dlp',
  },
  {
    name: 'Stacher',
    description:
      'Friendly desktop GUI built on top of yt-dlp for managing downloads.',
    url: 'https://stacher.io',
  },
  {
    name: 'MediaHuman Audio Converter',
    description:
      'Free audio format converter supporting many codecs and batch processing.',
    url: 'https://www.mediahuman.com/audio-converter/',
  },
  {
    name: 'MusicBrainz Picard',
    description:
      'Open-source music tagger that uses the MusicBrainz database for metadata.',
    url: 'https://picard.musicbrainz.org/',
  },
];

export function ExternalToolsView() {
  const [linked, setLinked] = useState<LinkedTool[]>([]);
  const [watchFolder, setWatchFolder] = useState<string | null>(null);
  const [watchEnabled, setWatchEnabled] = useState(false);
  const [autoTag, setAutoTag] = useState(false);
  const [newToolName, setNewToolName] = useState('');

  const loadStatus = async () => {
    const status = await window.sonora.getWatchStatus();
    setWatchFolder(status.folder);
    setWatchEnabled(status.enabled);
    setAutoTag(status.autoTag);
    const tools = await window.sonora.getLinkedTools();
    setLinked(tools);
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleLinkTool = async () => {
    const name = newToolName.trim() || (await promptForName());
    if (!name) return;
    const path = await window.sonora.openFileDialog([
      { name: 'Executable', extensions: ['exe', 'app', 'bin', '*'] },
    ]);
    if (!path) return;
    const tools = await window.sonora.linkTool(name, path);
    setLinked(tools);
    setNewToolName('');
  };

  const handleUnlink = async (name: string) => {
    const tools = await window.sonora.unlinkTool(name);
    setLinked(tools);
  };

  const handleLaunch = async (toolPath: string) => {
    await window.sonora.launchTool(toolPath);
  };

  const handleSetWatchFolder = async () => {
    const folder = await window.sonora.setWatchFolder();
    if (folder) setWatchFolder(folder);
  };

  const handleToggleWatch = async (enabled: boolean) => {
    await window.sonora.setWatchEnabled(enabled);
    setWatchEnabled(enabled);
  };

  const handleToggleAutoTag = async (enabled: boolean) => {
    await window.sonora.setWatchAutoTag(enabled);
    setAutoTag(enabled);
  };

  return (
    <section
      data-testid="external-tools-view"
      className="flex h-full flex-1 flex-col overflow-hidden bg-neutral-900"
    >
      <header className="border-b border-neutral-800 px-6 py-4">
        <h2 className="text-xl font-bold text-white">External Tools</h2>
        <p className="mt-1 text-sm text-neutral-400">
          Sonora does not include or distribute third-party software. The links
          below open official project websites in your browser.
        </p>
      </header>

      <div className="flex-1 overflow-auto p-6">
        <div className="mb-8">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Catalog
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {CATALOG.map((item) => (
              <div
                key={item.name}
                className="rounded-lg border border-neutral-800 bg-neutral-800/40 p-4"
              >
                <div className="mb-1 text-sm font-semibold text-white">
                  {item.name}
                </div>
                <p className="mb-3 text-xs text-neutral-400">
                  {item.description}
                </p>
                <button
                  onClick={() => window.sonora.openExternal(item.url)}
                  className="flex items-center gap-2 rounded-md bg-neutral-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-600"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Official Website
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-8">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Linked Local Tools
          </h3>
          <div className="mb-3 flex gap-2">
            <input
              value={newToolName}
              onChange={(e) => setNewToolName(e.target.value)}
              placeholder="Tool name"
              className="flex-1 rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              onClick={handleLinkTool}
              className="flex items-center gap-2 rounded-md bg-emerald-500 px-3 py-2 text-sm font-semibold text-black hover:bg-emerald-400"
            >
              <Plug className="h-4 w-4" />
              Link Local Tool
            </button>
          </div>
          {linked.length === 0 && (
            <div className="text-sm text-neutral-500">No linked tools.</div>
          )}
          <ul className="flex flex-col gap-2">
            {linked.map((tool) => (
              <li
                key={tool.name}
                className="flex items-center justify-between rounded-md border border-neutral-800 bg-neutral-800/40 px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white">{tool.name}</div>
                  <div className="truncate text-xs text-neutral-500">{tool.path}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleLaunch(tool.path)}
                    className="rounded-md bg-neutral-700 px-2 py-1 text-xs text-white hover:bg-neutral-600"
                  >
                    Launch Tool
                  </button>
                  <button
                    onClick={() => handleUnlink(tool.name)}
                    className="rounded p-1 text-neutral-500 hover:text-red-400"
                    aria-label={`Unlink ${tool.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Watch Folder
          </h3>
          <div className="rounded-lg border border-neutral-800 bg-neutral-800/40 p-4">
            <div className="mb-3 text-sm text-neutral-300">
              {watchFolder ? watchFolder : 'No watch folder set.'}
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleSetWatchFolder}
                className="flex items-center gap-2 rounded-md bg-neutral-700 px-3 py-2 text-sm text-white hover:bg-neutral-600"
              >
                <FolderSearch className="h-4 w-4" />
                Set Watch Folder
              </button>
              <label className="flex items-center gap-2 text-sm text-neutral-300">
                <input
                  type="checkbox"
                  checked={watchEnabled}
                  onChange={(e) => handleToggleWatch(e.target.checked)}
                />
                Enable watch
              </label>
              <label className="flex items-center gap-2 text-sm text-neutral-300">
                <input
                  type="checkbox"
                  checked={autoTag}
                  onChange={(e) => handleToggleAutoTag(e.target.checked)}
                />
                Auto-tag new files
              </label>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function promptForName(): string {
  // Fallback when the user did not type a name.
  // eslint-disable-next-line no-alert
  return window.prompt('Tool name') ?? '';
}