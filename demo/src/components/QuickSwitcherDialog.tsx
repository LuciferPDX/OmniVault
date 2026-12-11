import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, FileText, X, CornerDownLeft, ArrowUp, ArrowDown, Sparkles } from 'lucide-react';
import { FileNode } from '../core/storageEngine';

export interface FlatWorkspaceFile {
  name: string;
  path: string;
  uri: string;
  relativePath: string;
  node: FileNode;
}

interface QuickSwitcherDialogProps {
  isOpen: boolean;
  onClose: () => void;
  files: FlatWorkspaceFile[];
  activeFileUri?: string | null;
  onSelectFile: (node: FileNode) => void;
}

/**
 * Highlights matching query occurrences within a string.
 */
function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query.trim()) {
    return <span>{text}</span>;
  }

  const trimmed = query.trim().toLowerCase();
  const lowerText = text.toLowerCase();
  const parts: React.ReactNode[] = [];
  let currentIndex = 0;

  while (currentIndex < text.length) {
    const matchIndex = lowerText.indexOf(trimmed, currentIndex);
    if (matchIndex === -1) {
      parts.push(text.substring(currentIndex));
      break;
    }

    if (matchIndex > currentIndex) {
      parts.push(text.substring(currentIndex, matchIndex));
    }

    parts.push(
      <span
        key={matchIndex}
        className="text-theme-accent font-semibold underline decoration-theme-accent/50 underline-offset-2"
      >
        {text.substring(matchIndex, matchIndex + trimmed.length)}
      </span>
    );

    currentIndex = matchIndex + trimmed.length;
  }

  return <span>{parts}</span>;
}

/**
 * QuickSwitcherDialog (Ctrl + P) - Desktop Command Palette for OmniVault.
 * Provides instant real-time fuzzy file navigation across all markdown notes
 * in Googlebook OS and ChromeOS workspaces.
 */
export const QuickSwitcherDialog: React.FC<QuickSwitcherDialogProps> = ({
  isOpen,
  onClose,
  files,
  activeFileUri,
  onSelectFile,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Focus input and reset query whenever dialog opens
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 30);
    }
  }, [isOpen]);

  // Real-time fuzzy filtering & scoring
  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Prioritize active file or root notes first
      return [...files].sort((a, b) => {
        if (a.uri === activeFileUri) return -1;
        if (b.uri === activeFileUri) return 1;
        return a.name.localeCompare(b.name);
      });
    }

    return files
      .map((file) => {
        const lowerName = file.name.toLowerCase();
        const lowerPath = file.relativePath.toLowerCase();
        let score = 0;

        if (lowerName === q) {
          score += 1000; // Exact match
        } else if (lowerName.startsWith(q)) {
          score += 500;
        } else if (lowerName.includes(q)) {
          score += 200;
        } else if (lowerPath.includes(q)) {
          score += 80;
        } else {
          // Sub-sequence fuzzy test
          let fi = 0;
          let qi = 0;
          while (fi < lowerName.length && qi < q.length) {
            if (lowerName[fi] === q[qi]) qi++;
            fi++;
          }
          if (qi === q.length) {
            score += 40;
          }
        }

        return { file, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.file.name.localeCompare(b.file.name))
      .map((item) => item.file);
  }, [files, query, activeFileUri]);

  // Clamp selectedIndex when filtered list changes
  useEffect(() => {
    if (selectedIndex >= filteredFiles.length) {
      setSelectedIndex(Math.max(0, filteredFiles.length - 1));
    }
  }, [filteredFiles.length, selectedIndex]);

  // Scroll active item into view
  useEffect(() => {
    if (itemRefs.current[selectedIndex]) {
      itemRefs.current[selectedIndex]?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [selectedIndex]);

  // Keyboard navigation within the dialog
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (filteredFiles.length > 0 ? (prev + 1) % filteredFiles.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filteredFiles.length > 0 ? (prev - 1 + filteredFiles.length) % filteredFiles.length : 0
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredFiles[selectedIndex]) {
        onSelectFile(filteredFiles[selectedIndex].node);
        onClose();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-20 px-4 animate-in fade-in duration-100"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[560px] bg-theme-sidebar border border-theme-subtle rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[75vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b border-theme-divider bg-theme-surface/70 gap-3">
          <Search className="w-5 h-5 text-theme-accent shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search files by name or folder (Ctrl+P)..."
            className="flex-1 bg-transparent text-sm text-theme-primary placeholder-theme-muted focus:outline-none border-none ring-0 font-medium"
            spellCheck={false}
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="text-theme-muted hover:text-theme-primary p-1 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="text-[10px] font-mono px-2 py-0.5 rounded bg-theme-canvas border border-theme-divider text-theme-muted">
              Esc
            </kbd>
          )}
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredFiles.length > 0 ? (
            filteredFiles.map((file, idx) => {
              const isSelected = idx === selectedIndex;
              const isActive = file.uri === activeFileUri;

              return (
                <div
                  key={file.uri}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    onSelectFile(file.node);
                    onClose();
                  }}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-theme-accent/15 border border-theme-accent/30 text-theme-primary'
                      : 'hover:bg-theme-surface/60 text-theme-secondary border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`p-1.5 rounded-md ${
                        isSelected
                          ? 'bg-theme-accent/20 text-theme-accent'
                          : 'bg-theme-canvas text-theme-muted'
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-theme-primary truncate">
                          <HighlightedText text={file.name} query={query} />
                        </span>
                        {isActive && (
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-theme-accent/20 text-theme-accent border border-theme-accent/30">
                            Current
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-theme-muted truncate">
                        <HighlightedText text={file.relativePath} query={query} />
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-theme-muted shrink-0 ml-2">
                    {isSelected && (
                      <div className="flex items-center gap-1 text-[11px] font-mono text-theme-accent">
                        <span>Open</span>
                        <CornerDownLeft className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center text-theme-muted space-y-2">
              <FileText className="w-8 h-8 mx-auto opacity-30 text-theme-secondary" />
              <p className="text-xs font-medium text-theme-secondary">
                No matching documents found for &quot;{query}&quot;
              </p>
              <p className="text-[11px] text-theme-muted">
                Try searching by different keyword or directory path
              </p>
            </div>
          )}
        </div>

        {/* Footer shortcuts helper */}
        <div className="px-4 py-2 bg-theme-canvas/90 border-t border-theme-divider flex items-center justify-between text-[11px] text-theme-muted">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-theme-surface border border-theme-divider text-[10px] font-mono">
                <ArrowUp className="w-2.5 h-2.5 inline" />
              </kbd>
              <kbd className="px-1.5 py-0.5 rounded bg-theme-surface border border-theme-divider text-[10px] font-mono">
                <ArrowDown className="w-2.5 h-2.5 inline" />
              </kbd>
              <span>navigate</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-theme-surface border border-theme-divider text-[10px] font-mono">
                ↵
              </kbd>
              <span>open</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-theme-surface border border-theme-divider text-[10px] font-mono">
                esc
              </kbd>
              <span>close</span>
            </span>
          </div>

          <div className="font-mono text-[10px] text-theme-secondary flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-theme-accent" />
            <span>
              {filteredFiles.length} of {files.length} notes
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
