import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  InMemoryStorageDataSource,
  MarkdownFileRepository,
  FileNode,
} from './core/storageEngine';
import { Fts5SearchEngine } from './core/ftsSearchEngine';
import { normalizeNoteTitle, GraphInputNote } from './core/graphBuilder';
import {
  ROOT_TREE_URI,
  DEFAULT_NOTE_NAME,
  INITIAL_VAULT_DOCUMENTS,
} from './data/sampleVault';
import { useSettings } from './core/settingsStore';
import { DemoBanner } from './components/DemoBanner';
import { DesktopHeader } from './components/DesktopHeader';
import { FileTreeViewer } from './components/FileTreeViewer';
import { MarkdownEditorPane } from './components/MarkdownEditorPane';
import { KnowledgeGraphPane } from './components/KnowledgeGraphPane';
import { SearchPane } from './components/SearchPane';
import { SettingsDialog } from './components/SettingsDialog';
import { QuickSwitcherDialog, FlatWorkspaceFile } from './components/QuickSwitcherDialog';
import { NativeFeatureModal } from './components/NativeFeatureModal';
import { DownloadModal } from './components/DownloadModal';
import { Plus, X, FileCode } from 'lucide-react';

function createFreshSessionStore() {
  const ds = new InMemoryStorageDataSource();
  INITIAL_VAULT_DOCUMENTS.forEach((doc) => ds.seedDocument({ ...doc }));
  ds.takePersistableUriPermission(ROOT_TREE_URI);
  return {
    dataSource: ds,
    repository: new MarkdownFileRepository(ds),
    searchEngine: new Fts5SearchEngine(),
  };
}

export default function App() {
  const { settings, updateSettings, setTheme, resetSettings } = useSettings();

  const [sessionId, setSessionId] = useState(0);
  const { repository, searchEngine } = useMemo(() => createFreshSessionStore(), [sessionId]);

  const [activeView, setActiveView] = useState<'editor' | 'graph' | 'search'>('editor');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isQuickSwitcherOpen, setIsQuickSwitcherOpen] = useState(false);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [nativeFeaturePrompt, setNativeFeaturePrompt] = useState<string | null>(null);

  const [rootNode, setRootNode] = useState<FileNode | null>(null);
  const [selectedFile, setSelectedFile] = useState<FileNode | null>(null);
  const [activeContent, setActiveContent] = useState<string>('');
  const [modifiedUris, setModifiedUris] = useState<Set<string>>(new Set());
  const [vaultVersion, setVaultVersion] = useState(0);
  const [indexedDocsCount, setIndexedDocsCount] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Temporary in-memory note creation dialog
  const [isNewFileModalOpen, setIsNewFileModalOpen] = useState(false);
  const [newFileParentUri, setNewFileParentUri] = useState<string>(ROOT_TREE_URI);
  const [newFileNameInput, setNewFileNameInput] = useState('');

  const showNotice = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const syncTreeToFts = useCallback(
    (tree: FileNode) => {
      const activeUris = new Set<string>();
      const collectAndIndex = (n: FileNode) => {
        if (n.isDirectory) {
          n.children.forEach(collectAndIndex);
        } else if (n.isTextFile) {
          activeUris.add(n.uri);
          try {
            const body = repository.readFile(n.uri);
            searchEngine.upsert({
              fileUri: n.uri,
              fileName: n.name,
              rawBody: body,
              lastModified: n.lastModified,
            });
          } catch {
            // ignore
          }
        }
      };
      collectAndIndex(tree);
      searchEngine.pruneDeletedFiles(activeUris);
      setIndexedDocsCount(searchEngine.getIndexedCount());
    },
    [repository, searchEngine]
  );

  // Initialize sample vault tree in memory
  useEffect(() => {
    const tree = repository.scanDirectoryTree(ROOT_TREE_URI);
    setRootNode(tree);
    syncTreeToFts(tree);

    const findDefault = (n: FileNode): FileNode | null => {
      if (!n.isDirectory && n.name === DEFAULT_NOTE_NAME) return n;
      for (const child of n.children) {
        const res = findDefault(child);
        if (res) return res;
      }
      return null;
    };

    const target = findDefault(tree) || tree.children.find((c) => !c.isDirectory) || null;
    if (target) {
      const content = repository.readFile(target.uri);
      setSelectedFile(target);
      setActiveContent(content);
    } else {
      setSelectedFile(null);
      setActiveContent('');
    }
    setModifiedUris(new Set());
    setVaultVersion((v) => v + 1);
  }, [repository, syncTreeToFts]);

  // Flatten all in-memory notes for Quick Switcher, Wiki-Link autocomplete, and Knowledge Graph
  const workspaceFiles = useMemo<FlatWorkspaceFile[]>(() => {
    if (!rootNode) return [];
    const files: FlatWorkspaceFile[] = [];
    const traverse = (node: FileNode, parentPath = '') => {
      const currentPath = parentPath ? `${parentPath} / ${node.name}` : node.name;
      if (!node.isDirectory && (node.name.endsWith('.md') || node.name.endsWith('.txt'))) {
        files.push({
          name: node.name,
          path: node.path || currentPath,
          uri: node.uri,
          relativePath: parentPath || 'Sample Vault',
          node,
        });
      }
      for (const child of node.children) {
        traverse(child, currentPath);
      }
    };
    traverse(rootNode);
    return files;
  }, [rootNode]);

  const availableNoteTitles = useMemo(
    () => workspaceFiles.map((f) => f.name.replace(/\.md$/i, '')),
    [workspaceFiles]
  );

  const graphNotes = useMemo<GraphInputNote[]>(() => {
    // vaultVersion triggers recomputation whenever any note content changes in memory
    void vaultVersion;
    return workspaceFiles.map((f) => ({
      uri: f.uri,
      name: f.name,
      content:
        selectedFile?.uri === f.uri
          ? activeContent
          : (() => {
              try {
                return repository.readFile(f.uri);
              } catch {
                return '';
              }
            })(),
    }));
  }, [workspaceFiles, selectedFile?.uri, activeContent, repository, vaultVersion]);

  const handleSelectFile = useCallback(
    (node: FileNode) => {
      if (node.isDirectory) return;
      try {
        const content = repository.readFile(node.uri);
        setSelectedFile(node);
        setActiveContent(content);
        setActiveView('editor');
      } catch (err) {
        console.error('Failed to read in-memory note:', err);
      }
    },
    [repository]
  );

  // Live in-memory edits (strictly RAM only, zero disk / localStorage / IndexedDB)
  const handleLiveContentChange = useCallback(
    (nextContent: string) => {
      setActiveContent(nextContent);
      if (!selectedFile) return;

      try {
        repository.writeFile(selectedFile.uri, nextContent);
        searchEngine.upsert({
          fileUri: selectedFile.uri,
          fileName: selectedFile.name,
          rawBody: nextContent,
          lastModified: Date.now(),
        });
        setIndexedDocsCount(searchEngine.getIndexedCount());
        setModifiedUris((prev) => {
          if (prev.has(selectedFile.uri)) return prev;
          const next = new Set(prev);
          next.add(selectedFile.uri);
          return next;
        });
        setVaultVersion((v) => v + 1);
      } catch (err) {
        console.error('Failed to update in-memory session note:', err);
      }
    },
    [selectedFile, repository, searchEngine]
  );

  const handleNavigateWikiLink = useCallback(
    (targetTitle: string) => {
      const targetNorm = normalizeNoteTitle(targetTitle);
      const match = workspaceFiles.find((f) => normalizeNoteTitle(f.name) === targetNorm);
      if (match) {
        handleSelectFile(match.node);
      } else {
        showNotice(`Note "[[${targetTitle}]]" is not in the sample vault yet.`);
      }
    },
    [workspaceFiles, handleSelectFile, showNotice]
  );

  const handleOpenFileByUri = useCallback(
    (fileUri: string) => {
      const match = workspaceFiles.find((f) => f.uri === fileUri);
      if (match) {
        handleSelectFile(match.node);
      }
    },
    [workspaceFiles, handleSelectFile]
  );

  // Global keyboard shortcuts (Ctrl+S guarded, Ctrl+P quick switcher, Ctrl+G graph, Ctrl+Shift+F search, Ctrl+, settings)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      const key = e.key.toLowerCase();
      if (key === 's') {
        e.preventDefault();
        e.stopPropagation();
        setNativeFeaturePrompt('Save to Disk');
      } else if (key === 'p') {
        e.preventDefault();
        e.stopPropagation();
        setIsQuickSwitcherOpen((prev) => !prev);
      } else if (key === 'g') {
        e.preventDefault();
        e.stopPropagation();
        setActiveView((prev) => (prev === 'graph' ? 'editor' : 'graph'));
      } else if (e.shiftKey && key === 'f') {
        e.preventDefault();
        e.stopPropagation();
        setActiveView((prev) => (prev === 'search' ? 'editor' : 'search'));
      } else if (e.key === ',') {
        e.preventDefault();
        e.stopPropagation();
        setIsSettingsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Temporary in-memory note CRUD
  const handleOpenNewFileModal = (parentUri: string) => {
    setNewFileParentUri(parentUri);
    setNewFileNameInput('');
    setIsNewFileModalOpen(true);
  };

  const handleConfirmCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileNameInput.trim()) return;

    let fileName = newFileNameInput.trim();
    if (!fileName.endsWith('.md')) {
      fileName = `${fileName}.md`;
    }

    try {
      const title = fileName.replace(/\.md$/i, '');
      const defaultContent = `# ${title}\n\nTemporary demo note created in memory.\n\n- [ ] Link back to [[Welcome to OmniVault]]\n- [ ] Explore [[Architecture Overview]]\n\n#demo #notes\n`;
      const newNode = repository.createMarkdownFile(newFileParentUri, fileName, defaultContent);
      const updatedTree = repository.scanDirectoryTree(ROOT_TREE_URI);
      setRootNode(updatedTree);
      syncTreeToFts(updatedTree);
      setSelectedFile(newNode);
      setActiveContent(defaultContent);
      setModifiedUris((prev) => new Set(prev).add(newNode.uri));
      setVaultVersion((v) => v + 1);
      setIsNewFileModalOpen(false);
      setActiveView('editor');
    } catch (err) {
      console.error('Failed to create demo note:', err);
    }
  };

  const handleRenameFile = (node: FileNode, newName: string) => {
    try {
      let sanitized = newName.trim();
      if (!sanitized.endsWith('.md')) sanitized = `${sanitized}.md`;
      const newUri = repository.renameFile(node.uri, sanitized);
      const updatedTree = repository.scanDirectoryTree(ROOT_TREE_URI);
      setRootNode(updatedTree);
      syncTreeToFts(updatedTree);
      if (selectedFile?.uri === node.uri) {
        setSelectedFile({ ...node, uri: newUri, name: sanitized, path: sanitized });
      }
      setVaultVersion((v) => v + 1);
    } catch (err) {
      console.error('Failed to rename demo note:', err);
    }
  };

  const handleDuplicateFile = (node: FileNode) => {
    try {
      const copyNode = repository.duplicateFile(node.uri);
      const updatedTree = repository.scanDirectoryTree(ROOT_TREE_URI);
      setRootNode(updatedTree);
      syncTreeToFts(updatedTree);
      handleSelectFile(copyNode);
      setVaultVersion((v) => v + 1);
    } catch (err) {
      console.error('Failed to duplicate demo note:', err);
    }
  };

  const handleDeleteFile = (node: FileNode) => {
    try {
      repository.deleteFile(node.uri);
      const updatedTree = repository.scanDirectoryTree(ROOT_TREE_URI);
      setRootNode(updatedTree);
      syncTreeToFts(updatedTree);
      if (selectedFile?.uri === node.uri) {
        const findFirst = (n: FileNode): FileNode | null => {
          if (!n.isDirectory) return n;
          for (const c of n.children) {
            const found = findFirst(c);
            if (found) return found;
          }
          return null;
        };
        const first = findFirst(updatedTree);
        if (first) {
          handleSelectFile(first);
        } else {
          setSelectedFile(null);
          setActiveContent('');
        }
      }
      setVaultVersion((v) => v + 1);
    } catch (err) {
      console.error('Failed to remove demo note:', err);
    }
  };

  const handleResetDemoVault = () => {
    setSessionId((s) => s + 1);
    setActiveView('editor');
    showNotice('Sample vault restored to its original 4 notes.');
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-theme-canvas text-theme-primary transition-colors duration-150">
      {/* Persistent Top Demo Banner */}
      <DemoBanner onOpenDownload={() => setIsDownloadModalOpen(true)} />

      {/* Desktop Header with Quick Theme Switcher & Download CTA */}
      <DesktopHeader
        selectedFile={selectedFile}
        activeTheme={settings.appearance.theme}
        onSelectTheme={setTheme}
        onOpenDownload={() => setIsDownloadModalOpen(true)}
      />

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden">
        <FileTreeViewer
          rootNode={rootNode}
          selectedUri={selectedFile?.uri || null}
          onSelectFile={handleSelectFile}
          onCreateNewFile={handleOpenNewFileModal}
          onRenameFile={handleRenameFile}
          onDuplicateFile={handleDuplicateFile}
          onDeleteFile={handleDeleteFile}
          onAttemptNativeAction={(action) => setNativeFeaturePrompt(action)}
          onResetDemoVault={handleResetDemoVault}
        />

        {activeView === 'editor' && (
          <MarkdownEditorPane
            selectedFile={selectedFile}
            content={activeContent}
            onContentChange={handleLiveContentChange}
            availableNoteTitles={availableNoteTitles}
            onNavigateWikiLink={handleNavigateWikiLink}
            onAttemptNativeAction={(action) => setNativeFeaturePrompt(action)}
            settings={settings}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenSearch={() => setActiveView('search')}
            onOpenGraph={() => setActiveView('graph')}
            onOpenQuickSwitcher={() => setIsQuickSwitcherOpen(true)}
            onCloseTab={() => setSelectedFile(null)}
            isModifiedInSession={Boolean(selectedFile && modifiedUris.has(selectedFile.uri))}
          />
        )}

        {activeView === 'graph' && (
          <KnowledgeGraphPane
            notes={graphNotes}
            activeNoteUri={selectedFile?.uri || null}
            onOpenNote={handleOpenFileByUri}
            onBackToEditor={() => setActiveView('editor')}
          />
        )}

        {activeView === 'search' && (
          <div className="flex-1 flex flex-col bg-theme-canvas overflow-hidden">
            <div className="h-10 px-4 bg-theme-sidebar border-b border-theme-divider flex items-center justify-between shrink-0">
              <span className="text-xs font-semibold text-theme-primary">
                In-Memory Full-Text Search ({indexedDocsCount} sample notes)
              </span>
              <button
                type="button"
                onClick={() => setActiveView('editor')}
                className="text-xs px-2.5 py-1 rounded bg-theme-surface hover:bg-theme-surface-hover text-theme-accent transition-colors cursor-pointer"
              >
                Back to Editor
              </button>
            </div>
            <SearchPane
              searchEngine={searchEngine}
              onOpenFile={handleOpenFileByUri}
              totalIndexedCount={indexedDocsCount}
            />
          </div>
        )}
      </main>

      {/* Brief Floating Toast Notice */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-10 right-5 z-50 bg-theme-sidebar border border-theme-subtle text-theme-primary px-3.5 py-2 rounded-lg shadow-xl text-xs"
        >
          {toastMessage}
        </div>
      )}

      {/* Workspace Settings Modal (Session-Only) */}
      <SettingsDialog
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        onSetTheme={setTheme}
        onResetSettings={resetSettings}
        onAttemptNativeAction={(action) => {
          setIsSettingsOpen(false);
          setNativeFeaturePrompt(action);
        }}
        onOpenDownload={() => setIsDownloadModalOpen(true)}
      />

      {/* Quick File Switcher (Ctrl+P) */}
      <QuickSwitcherDialog
        isOpen={isQuickSwitcherOpen}
        onClose={() => setIsQuickSwitcherOpen(false)}
        files={workspaceFiles}
        activeFileUri={selectedFile?.uri || null}
        onSelectFile={handleSelectFile}
      />

      {/* Friendly Native App Feature Guard Modal */}
      <NativeFeatureModal
        featureName={nativeFeaturePrompt}
        onClose={() => setNativeFeaturePrompt(null)}
        onOpenDownload={() => setIsDownloadModalOpen(true)}
      />

      {/* Native Download & Release Funnel Modal */}
      <DownloadModal
        isOpen={isDownloadModalOpen}
        onClose={() => setIsDownloadModalOpen(false)}
      />

      {/* Temporary New Demo Note Modal */}
      {isNewFileModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsNewFileModalOpen(false)}
        >
          <div
            className="bg-theme-sidebar border border-theme-subtle rounded-xl shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-theme-divider bg-theme-canvas">
              <div className="flex items-center gap-2">
                <FileCode className="w-4 h-4 text-theme-accent" />
                <h3 className="text-sm font-semibold text-theme-primary">
                  Create Temporary Demo Note
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNewFileModalOpen(false)}
                className="text-theme-muted hover:text-theme-primary p-1 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmCreateFile} className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-theme-secondary mb-1">
                  Note Title
                </label>
                <input
                  type="text"
                  autoFocus
                  value={newFileNameInput}
                  onChange={(e) => setNewFileNameInput(e.target.value)}
                  placeholder="e.g. Project Ideas"
                  className="w-full bg-theme-canvas border border-theme-divider rounded px-3 py-2 text-xs text-theme-primary placeholder-theme-muted focus:outline-none focus:border-[var(--accent-primary)]"
                />
                <p className="text-[11px] text-theme-muted mt-1.5">
                  Stored strictly in temporary session memory and reset on refresh.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewFileModalOpen(false)}
                  className="px-3 py-1.5 rounded text-xs font-medium text-theme-secondary hover:bg-theme-surface transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newFileNameInput.trim()}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded text-xs font-semibold bg-[var(--accent-primary)] hover:opacity-90 text-white transition-opacity disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Note</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
