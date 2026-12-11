import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  X, 
  FileText, 
  ExternalLink, 
  Database, 
  Clock, 
  Sparkles, 
  CheckCircle2, 
  HardDrive 
} from 'lucide-react';
import { Fts5SearchEngine, SearchResult } from '../core/ftsSearchEngine';

interface SearchPaneProps {
  searchEngine: Fts5SearchEngine;
  onOpenFile: (fileUri: string) => void;
  totalIndexedCount: number;
}

export const SearchPane: React.FC<SearchPaneProps> = ({
  searchEngine,
  onOpenFile,
  totalIndexedCount,
}) => {
  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isDebouncing, setIsDebouncing] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // 300ms debounce implementation mirroring Kotlin StateFlow.debounce(300.milliseconds)
  useEffect(() => {
    if (queryInput.trim() === '') {
      setDebouncedQuery('');
      setIsDebouncing(false);
      setResults([]);
      return;
    }

    setIsDebouncing(true);
    const handler = setTimeout(() => {
      setDebouncedQuery(queryInput);
      setIsDebouncing(false);
    }, 300);

    return () => clearTimeout(handler);
  }, [queryInput]);

  // Execute FTS5 MATCH query on debounced query change
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      setSelectedIndex(0);
      return;
    }

    const searchResults = searchEngine.search(debouncedQuery);
    setResults(searchResults);
    setSelectedIndex(0);
  }, [debouncedQuery, searchEngine]);

  // Keyboard navigation for desktop: Arrow Up/Down and Enter to open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (results.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % results.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + results.length) % results.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = results[selectedIndex];
        if (selected) {
          onOpenFile(selected.fileUri);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [results, selectedIndex, onOpenFile]);

  const selectedResult = results[selectedIndex] || null;

  return (
    <div className="flex-1 flex flex-col h-full bg-theme-canvas overflow-hidden select-none transition-colors duration-150">
      {/* Top Search Bar & Query Controls */}
      <div className="p-4 bg-theme-sidebar border-b border-theme-divider">
        <div className="flex items-center gap-3">
          {/* Main Desktop Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-theme-muted" />
            <input
              ref={searchInputRef}
              type="text"
              autoFocus
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search across all Markdown notes (FTS5 MATCH with 300ms debounce)..."
              className="w-full bg-theme-canvas border border-theme-divider rounded-lg pl-10 pr-20 py-2.5 text-xs text-theme-primary placeholder-theme-muted focus:outline-none focus:border-theme-accent transition-all font-mono"
            />
            {queryInput && (
              <button
                type="button"
                onClick={() => setQueryInput('')}
                className="absolute right-12 top-2.5 p-1 rounded hover:bg-theme-surface text-theme-muted hover:text-theme-primary cursor-pointer"
                title="Clear query (Esc)"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <kbd className="absolute right-3 top-2.5 px-1.5 py-0.5 text-[9px] font-mono bg-theme-surface text-theme-muted rounded border border-theme-divider">
              Esc
            </kbd>
          </div>

          {/* Debounce & FTS Index Status */}
          <div className="flex items-center gap-2">
            {isDebouncing ? (
              <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-theme-surface border border-[#ff9e64]/30 text-[#ff9e64] text-[11px] font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff9e64] animate-ping" />
                <span>Debouncing</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-theme-surface border border-theme-divider text-theme-accent text-[11px] font-mono">
                <Database className="w-3.5 h-3.5 text-theme-accent" />
                <span>Indexed: {totalIndexedCount} docs</span>
              </span>
            )}
          </div>
        </div>

        {/* Keyboard hints banner */}
        <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-theme-divider text-[11px] text-theme-muted">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <span className="px-1 py-0.5 rounded bg-theme-canvas border border-theme-divider font-mono text-[10px]">↑/↓</span>
              <span>Navigate</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="px-1 py-0.5 rounded bg-theme-canvas border border-theme-divider font-mono text-[10px]">Enter</span>
              <span>Open</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="px-1 py-0.5 rounded bg-theme-canvas border border-theme-divider font-mono text-[10px]">Ctrl+Shift+F</span>
              <span>Focus</span>
            </span>
          </div>

          {debouncedQuery && (
            <span className="text-theme-secondary font-mono text-[11px]">
              Found {results.length} matching document{results.length === 1 ? '' : 's'}
            </span>
          )}
        </div>
      </div>

      {/* Main Two-Pane Search Results Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Column: Results List (45% width) */}
        <div className="w-[45%] border-r border-theme-divider flex flex-col bg-theme-sidebar/40 overflow-hidden">
          <div className="p-2.5 border-b border-theme-divider text-[11px] font-medium text-theme-secondary uppercase tracking-wider flex items-center justify-between">
            <span>Ranked Results (BM25)</span>
            <span className="text-[10px] text-theme-muted font-mono">
              Limit: 100
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
            {!debouncedQuery ? (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center text-theme-muted">
                <Search className="w-8 h-8 mb-2 text-theme-muted/50" />
                <p className="text-xs font-medium text-theme-secondary mb-1">Room FTS5 Ready</p>
                <p className="text-[11px] text-theme-muted max-w-xs leading-relaxed">
                  Type any keyword above to test prefix matching, unicode61 tokenization, and BM25 relevance ordering.
                </p>
              </div>
            ) : results.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center text-theme-muted">
                <p className="text-xs font-medium text-theme-secondary mb-1">No Documents Matched</p>
                <p className="text-[11px] text-theme-muted">
                  No records matched &apos;{debouncedQuery}&apos;. Try broader query terms.
                </p>
              </div>
            ) : (
              results.map((res, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <div
                    key={res.fileUri}
                    onClick={() => {
                      setSelectedIndex(idx);
                      onOpenFile(res.fileUri);
                    }}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-theme-active border-theme-accent shadow-sm'
                        : 'bg-theme-surface/40 border-theme-divider hover:bg-theme-surface hover:border-theme-subtle'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2 truncate">
                        <FileText className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-theme-accent' : 'text-theme-muted'}`} />
                        <span className={`text-xs font-semibold truncate ${isSelected ? 'text-theme-primary' : 'text-theme-primary'}`}>
                          {res.fileName}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-theme-muted">
                        BM25: {res.matchScore.toFixed(2)}
                      </span>
                    </div>

                    {/* Snippet highlighting */}
                    <p className="text-[11px] text-theme-secondary line-clamp-2 leading-relaxed font-sans">
                      {res.snippet}
                    </p>

                    <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-theme-divider text-[10px] text-theme-muted font-mono">
                      <span className="truncate max-w-[200px]">{res.fileUri.split('/').pop()}</span>
                      <span>Matched URI</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Matched Content Inspector (55% width) */}
        <div className="flex-1 flex flex-col bg-theme-canvas overflow-hidden">
          {selectedResult ? (
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              <div className="p-3 bg-theme-sidebar border-b border-theme-divider flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-theme-accent" />
                  <span className="text-xs font-semibold text-theme-primary">{selectedResult.fileName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenFile(selectedResult.fileUri)}
                  className="flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium bg-theme-accent hover:opacity-90 text-white transition-opacity cursor-pointer"
                >
                  <span>Open in Workspace</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                <div className="mb-4 p-3 rounded-lg bg-theme-surface/50 border border-theme-divider">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-theme-muted block mb-1">
                    FTS5 Highlighted Snippet
                  </span>
                  <p className="text-xs text-theme-primary leading-relaxed font-mono">
                    {selectedResult.snippet}
                  </p>
                </div>

                <div className="border border-theme-divider rounded-lg p-3 bg-theme-surface/20">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-theme-muted block mb-2">
                    Raw Markdown Content
                  </span>
                  <pre className="text-xs font-mono text-theme-secondary whitespace-pre-wrap leading-relaxed">
                    {searchEngine.getDocument(selectedResult.fileUri)?.rawBody || 'No preview available.'}
                  </pre>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center text-theme-muted">
              <Database className="w-8 h-8 mb-2 text-theme-muted/40" />
              <p className="text-xs font-medium text-theme-secondary mb-1">No Result Selected</p>
              <p className="text-[11px] text-theme-muted max-w-xs">
                Select a search match on the left pane to preview its snippet and raw contents.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
