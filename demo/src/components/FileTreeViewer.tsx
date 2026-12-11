import React, { useState, useEffect } from 'react';
import { 
  Folder, 
  FolderOpen, 
  FileText, 
  ChevronRight, 
  ChevronDown, 
  Plus, 
  Edit2, 
  Copy, 
  Trash2, 
  Download, 
  Printer, 
  X, 
  AlertTriangle 
} from 'lucide-react';
import { FileNode } from '../core/storageEngine';

interface ContextMenuState {
  x: number;
  y: number;
  node: FileNode;
}

interface FileTreeViewerProps {
  rootNode: FileNode | null;
  selectedUri: string | null;
  onSelectFile: (file: FileNode) => void;
  onCreateNewFile: (parentUri: string) => void;
  onRenameFile: (node: FileNode, newName: string) => void;
  onDuplicateFile: (node: FileNode) => void;
  onDeleteFile: (node: FileNode) => void;
  onExportHtml: (node: FileNode) => void;
  onExportPdf: (node: FileNode) => void;
}

export const FileTreeViewer: React.FC<FileTreeViewerProps> = ({
  rootNode,
  selectedUri,
  onSelectFile,
  onCreateNewFile,
  onRenameFile,
  onDuplicateFile,
  onDeleteFile,
  onExportHtml,
  onExportPdf,
}) => {
  const [collapsedUris, setCollapsedUris] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  
  // Modals
  const [renameTarget, setRenameTarget] = useState<FileNode | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<FileNode | null>(null);

  // Close context menu on outside click or Esc
  useEffect(() => {
    const handleClick = () => setContextMenu(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setContextMenu(null);
      }
    };
    window.addEventListener('click', handleClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const toggleFolder = (uri: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedUris(prev => {
      const next = new Set(prev);
      if (next.has(uri)) {
        next.delete(uri);
      } else {
        next.add(uri);
      }
      return next;
    });
  };

  const handleContextMenu = (e: React.MouseEvent, node: FileNode) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      x: Math.min(e.clientX, window.innerWidth - 220),
      y: Math.min(e.clientY, window.innerHeight - 240),
      node,
    });
  };

  const handleOpenRename = (node: FileNode) => {
    setRenameTarget(node);
    setRenameInput(node.name);
    setContextMenu(null);
  };

  const handleConfirmRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (renameTarget && renameInput.trim()) {
      onRenameFile(renameTarget, renameInput.trim());
      setRenameTarget(null);
    }
  };

  const handleOpenDelete = (node: FileNode) => {
    setDeleteTarget(node);
    setContextMenu(null);
  };

  const handleConfirmDelete = () => {
    if (deleteTarget) {
      onDeleteFile(deleteTarget);
      setDeleteTarget(null);
    }
  };

  const renderNode = (node: FileNode, depth = 0) => {
    const isCollapsed = collapsedUris.has(node.uri);
    const isSelected = selectedUri === node.uri;
    const paddingLeft = `${depth * 16 + 12}px`;

    if (node.isDirectory) {
      return (
        <div key={node.uri} className="select-none">
          <div
            onClick={(e) => toggleFolder(node.uri, e)}
            onContextMenu={(e) => handleContextMenu(e, node)}
            style={{ paddingLeft }}
            className={`group flex items-center justify-between py-1.5 pr-2 rounded-md cursor-pointer transition-colors text-xs ${
              isSelected ? 'bg-theme-surface text-theme-accent' : 'text-theme-secondary hover:bg-theme-surface/50 hover:text-theme-primary'
            }`}
          >
            <div className="flex items-center gap-1.5 truncate">
              <span className="text-theme-muted hover:text-theme-primary p-0.5">
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </span>
              {isCollapsed ? (
                <Folder className="w-4 h-4 text-theme-muted shrink-0" />
              ) : (
                <FolderOpen className="w-4 h-4 text-theme-muted shrink-0" />
              )}
              <span className="font-medium truncate tracking-tight text-theme-primary">{node.name}</span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCreateNewFile(node.uri);
              }}
              title="Create new .md file in this directory"
              className="opacity-0 group-hover:opacity-100 p-1 hover:bg-theme-surface rounded text-theme-secondary hover:text-theme-accent transition-all cursor-pointer"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          {!isCollapsed && node.children.length > 0 && (
            <div className="border-l border-theme-divider ml-4">
              {node.children.map(child => renderNode(child, depth + 1))}
            </div>
          )}
        </div>
      );
    }

    // Leaf file
    return (
      <div
        key={node.uri}
        onClick={() => onSelectFile(node)}
        onContextMenu={(e) => handleContextMenu(e, node)}
        style={{ paddingLeft }}
        className={`group flex items-center justify-between py-1.5 pr-2 rounded-md cursor-pointer transition-all text-xs my-0.5 ${
          isSelected
            ? 'bg-theme-active text-theme-accent font-medium shadow-xs ring-1 ring-white/5'
            : 'text-theme-secondary hover:bg-theme-surface/40 hover:text-theme-primary'
        }`}
      >
        <div className="flex items-center gap-2 truncate">
          <FileText className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-theme-accent' : 'text-theme-muted'}`} />
          <span className={`truncate ${isSelected ? 'text-theme-primary font-semibold' : 'text-theme-primary'}`}>
            {node.name}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-theme-sidebar border-r border-theme-divider w-64 shrink-0 select-none relative transition-colors duration-150">
      {/* File Tree Header */}
      <div className="p-3 border-b border-theme-divider flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-theme-primary">
          <Folder className="w-4 h-4 text-theme-accent" />
          <span>Vault</span>
        </div>

        <button
          type="button"
          onClick={() => rootNode && onCreateNewFile(rootNode.uri)}
          className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-theme-surface hover:bg-theme-surface/80 text-theme-accent border border-theme-divider rounded-md transition-colors cursor-pointer"
          title="Create new Markdown note (Ctrl+N)"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Note</span>
        </button>
      </div>

      {/* Tree list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5 custom-scrollbar">
        {rootNode ? (
          <div>
            {renderNode(rootNode, 0)}
          </div>
        ) : (
          <div className="p-4 text-center text-xs text-theme-muted">
            No directory tree mounted.
          </div>
        )}
      </div>

      {/* Floating Desktop Context Menu */}
      {contextMenu && (
        <div
          style={{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }}
          className="fixed z-50 w-52 bg-theme-sidebar border border-theme-subtle rounded-lg shadow-2xl py-1 text-xs text-theme-primary select-none animate-in fade-in zoom-in-95 duration-100"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-3 py-1.5 border-b border-theme-divider text-[10px] font-mono text-theme-muted truncate">
            {contextMenu.node.name}
          </div>

          <button
            type="button"
            onClick={() => handleOpenRename(contextMenu.node)}
            className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-theme-surface hover:text-theme-accent transition-colors text-left cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5 text-theme-accent" />
            <span>Rename Document</span>
          </button>

          {!contextMenu.node.isDirectory && (
            <>
              <button
                type="button"
                onClick={() => {
                  onDuplicateFile(contextMenu.node);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-theme-surface hover:text-theme-accent transition-colors text-left cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-theme-accent-sec" />
                <span>Duplicate Document</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onExportHtml(contextMenu.node);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-theme-surface hover:text-theme-accent transition-colors text-left cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-theme-accent" />
                <span>Export as Clean HTML</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onExportPdf(contextMenu.node);
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-theme-surface hover:text-theme-accent transition-colors text-left cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-theme-accent-sec" />
                <span>Export to PDF (Print)</span>
              </button>
            </>
          )}

          <div className="border-t border-theme-divider my-1" />

          <button
            type="button"
            onClick={() => handleOpenDelete(contextMenu.node)}
            className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-rose-950/20 text-rose-500 hover:text-rose-400 transition-colors text-left cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
            <span>Delete Document</span>
          </button>
        </div>
      )}

      {/* Rename Dialog Modal */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-theme-sidebar border border-theme-subtle rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-4 py-3 border-b border-theme-divider bg-theme-canvas">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-theme-accent" />
                <h3 className="text-sm font-semibold text-theme-primary">Rename Document</h3>
              </div>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="text-theme-muted hover:text-theme-primary p-1 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmRename} className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-theme-secondary mb-1">
                  New Display Name
                </label>
                <input
                  type="text"
                  autoFocus
                  value={renameInput}
                  onChange={(e) => setRenameInput(e.target.value)}
                  className="w-full bg-theme-canvas border border-theme-divider rounded px-3 py-2 text-xs text-theme-primary placeholder-theme-muted focus:outline-none focus:border-theme-accent"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="px-3 py-1.5 rounded text-xs font-medium text-theme-secondary hover:bg-theme-surface transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!renameInput.trim()}
                  className="px-3 py-1.5 rounded text-xs font-medium bg-theme-accent hover:opacity-90 text-white transition-opacity disabled:opacity-50 cursor-pointer"
                >
                  Rename
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-theme-sidebar border border-theme-subtle rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-4 py-3 border-b border-theme-divider bg-theme-canvas">
              <div className="flex items-center gap-2 text-rose-500">
                <AlertTriangle className="w-4 h-4" />
                <h3 className="text-sm font-semibold text-theme-primary">Confirm Deletion</h3>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-theme-muted hover:text-theme-primary p-1 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-xs text-theme-secondary leading-relaxed">
                Are you sure you want to permanently delete <strong className="text-theme-primary font-mono">{deleteTarget.name}</strong> from disk? This action removes the document from the SAF tree and the FTS5 search index.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-3 py-1.5 rounded text-xs font-medium text-theme-secondary hover:bg-theme-surface transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Permanently</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
