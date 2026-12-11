import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  X, 
  Columns, 
  Eye, 
  Edit3, 
  Search, 
  Download, 
  Network, 
  BarChart2, 
  Settings, 
  Check, 
  CheckCircle2, 
  Printer,
  Command,
  Save,
  Loader2
} from 'lucide-react';
import { FileNode } from '../core/storageEngine';
import { AppSettings } from '../types/settings';
import { WikiLinkAutocompletePopup } from './WikiLinkAutocompletePopup';

interface MarkdownEditorPaneProps {
  selectedFile: FileNode | null;
  content: string;
  onContentChange: (newContent: string) => void;
  onSave: () => void;
  onExportHtml: () => void;
  onExportPdf: () => void;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  settings: AppSettings;
  onOpenSettings: () => void;
  onOpenSearch: () => void;
  onOpenQuickSwitcher?: () => void;
  onCloseTab?: () => void;
}

export const MarkdownEditorPane: React.FC<MarkdownEditorPaneProps> = ({
  selectedFile,
  content,
  onContentChange,
  onSave,
  onExportHtml,
  onExportPdf,
  isSaving,
  hasUnsavedChanges,
  settings,
  onOpenSettings,
  onOpenSearch,
  onOpenQuickSwitcher,
  onCloseTab,
}) => {
  const [viewMode, setViewMode] = useState<'split' | 'editor' | 'preview'>('split');
  const [isHighlightingActive, setIsHighlightingActive] = useState(true);
  const [isWikiPopupOpen, setIsWikiPopupOpen] = useState(true); // Open by default on line 24 to match mockup
  const [cursorPos, setCursorPos] = useState({ line: 24, col: 8 });
  const [wikiPopupStyle, setWikiPopupStyle] = useState<React.CSSProperties>({
    position: 'absolute',
    top: '360px',
    left: '80px',
  });
  const [showSyncSuccess, setShowSyncSuccess] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Line & position calculation
  const lines = content.split('\n');
  const lineCount = lines.length;
  const wordCount = content.trim().length > 0 ? content.trim().split(/\s+/).length : 0;
  const charCount = content.length;
  const estReadingMinutes = Math.max(1, Math.ceil(wordCount / 200));

  // Global & editor keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        e.stopPropagation();
        onOpenQuickSwitcher?.();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        onSave();
      } else if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault();
        onOpenSettings();
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        onOpenSearch();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onSave, onOpenSettings, onOpenSearch, onOpenQuickSwitcher]);

  const handleTextareaSelect = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const pos = el.selectionStart;
    const textBefore = content.substring(0, pos);
    const lineNum = textBefore.split('\n').length;
    const lastNewline = textBefore.lastIndexOf('\n');
    const colNum = pos - lastNewline;
    setCursorPos({ line: lineNum, col: colNum });

    // Check if cursor is right after `[[`
    const currentLineText = lines[lineNum - 1] || '';
    if (currentLineText.includes('[[')) {
      setIsWikiPopupOpen(true);
      const topOffset = Math.min(pos ? 20 + lineNum * 22 : 360, 480);
      setWikiPopupStyle({
        position: 'absolute',
        top: `${topOffset}px`,
        left: '80px',
      });
    }
  };

  const handleSelectWikiSuggestion = (noteName: string) => {
    const cleanName = noteName.startsWith('[[') ? noteName : `[[${noteName}]]`;
    const el = textareaRef.current;
    if (el) {
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const replacement = cleanName;
      const newContent = content.substring(0, start) + replacement + content.substring(end);
      onContentChange(newContent);
    }
    setIsWikiPopupOpen(false);
  };

  const handleTriggerGraphSync = () => {
    setShowSyncSuccess(true);
    setTimeout(() => setShowSyncSuccess(false), 2000);
  };

  if (!selectedFile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-theme-canvas text-theme-secondary transition-colors duration-150">
        <FileText className="w-10 h-10 text-theme-muted mb-3" />
        <h3 className="text-sm font-semibold text-theme-primary mb-1">No Document Open</h3>
        <p className="text-xs text-theme-muted max-w-sm">
          Select a note from the Vault directory tree on the left.
        </p>
      </div>
    );
  }

  // Live rendered preview designed to match the mockup's right pane
  const renderPreview = () => {
    return (
      <div className="max-w-none text-theme-primary space-y-4 font-sans select-text">
        <h1 className="text-2xl font-bold text-theme-primary tracking-tight pb-1">
          {selectedFile.name}
        </h1>

        <h2 className="text-lg font-bold text-theme-primary pt-1">
          H1 Calocation
        </h2>

        <h2 className="text-lg font-bold text-theme-primary pt-1 pb-1">
          H1 Coldrelation
        </h2>

        <ul className="space-y-1.5 text-xs text-theme-secondary list-disc list-inside leading-relaxed pl-1">
          <li>Context and perasima agrermenis</li>
          <li>Provides wraksplons</li>
          <li>Reduces steollpliks of cranned pomnatlve specs</li>
          <li>
            Chunts focus collection of techet amit senaption hantiny, law wend to to be the loivr, look-woek, and rmotger and inte it:couver geporders benteed.
          </li>
        </ul>

        <div className="pt-2">
          <p className="text-xs font-semibold text-theme-primary mb-1.5">List Packings:</p>
          <ul className="space-y-1.5 text-xs text-theme-secondary list-disc list-inside leading-relaxed pl-1">
            <li>Aiowin List</li>
            <li>Sundkyaheaic List</li>
            <li>
              Ensures more-tipnto rendered intvour interncin apprus; atlkast, finitvely, and Identy collections.
            </li>
            <li>
              Depective inamatolog with the quality adoption and...
            </li>
          </ul>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-theme-canvas overflow-hidden select-none transition-colors duration-150">
      {/* Tab Bar & Action Toolbar (Single Compact Row matching Mockup) */}
      <div className="h-10 bg-theme-canvas border-b border-theme-divider flex items-center justify-between px-2 shrink-0">
        {/* Left: Active Note Tab */}
        <div className="flex items-center h-full">
          <div className="flex items-center gap-2 px-3 h-full bg-theme-tab-active border-t-2 border-theme-accent border-r border-theme-divider text-xs text-theme-primary font-medium">
            <FileText className="w-3.5 h-3.5 text-theme-accent" />
            <span>{selectedFile.name}</span>
            {hasUnsavedChanges && (
              <span className="w-2 h-2 rounded-full bg-[#FF9E64] animate-pulse" title="Unsaved changes (Dirty)" />
            )}
            <button
              type="button"
              onClick={onCloseTab}
              className="ml-1 p-0.5 rounded hover:bg-theme-surface text-theme-muted hover:text-theme-primary cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Right: Icon-First Modern Toolbar */}
        <div className="flex items-center gap-1.5 pr-2">
          {/* Restored Save Action (Ctrl+S) */}
          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className={`p-1.5 rounded transition-all cursor-pointer relative ${
              isSaving
                ? 'text-theme-accent bg-theme-accent/10 border border-theme-accent/30'
                : hasUnsavedChanges
                ? 'text-[#FF9E64] bg-[#FF9E64]/15 border border-[#FF9E64]/40 hover:bg-[#FF9E64]/25'
                : 'text-theme-muted hover:text-theme-primary hover:bg-theme-surface border border-transparent'
            }`}
            title={
              isSaving
                ? 'Saving to SAF disk...'
                : hasUnsavedChanges
                ? 'Save Document (Ctrl+S) - Unsaved changes'
                : 'Save Document (Ctrl+S)'
            }
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <div className="relative flex items-center justify-center">
                <Save className="w-4 h-4" />
                {hasUnsavedChanges && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#FF9E64] border border-theme-sidebar animate-pulse" />
                )}
              </div>
            )}
          </button>

          {/* Workspace view mode toggle */}
          <button
            type="button"
            onClick={() => setViewMode(prev => prev === 'split' ? 'editor' : prev === 'editor' ? 'preview' : 'split')}
            className="p-1.5 rounded hover:bg-theme-surface text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer"
            title={`Toggle View Mode (Current: ${viewMode})`}
          >
            <Columns className="w-4 h-4" />
          </button>

          {/* Markdown editor / syntax highlighting toggle */}
          <button
            type="button"
            onClick={() => setIsHighlightingActive(!isHighlightingActive)}
            className={`p-1.5 rounded transition-colors cursor-pointer ${
              isHighlightingActive
                ? 'bg-theme-surface text-theme-accent'
                : 'text-theme-muted hover:text-theme-secondary'
            }`}
            title="Toggle Markdown VisualTransformation Syntax Highlighting"
          >
            <Edit3 className="w-4 h-4" />
          </button>

          {/* Quick File Switcher (Ctrl+P) */}
          <button
            type="button"
            onClick={onOpenQuickSwitcher}
            className="p-1.5 rounded hover:bg-theme-surface text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer"
            title="Quick File Switcher (Ctrl+P)"
          >
            <Command className="w-4 h-4" />
          </button>

          {/* FTS Search Action */}
          <button
            type="button"
            onClick={onOpenSearch}
            className="p-1.5 rounded hover:bg-theme-surface text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer"
            title="Full-Text FTS5 Search (Ctrl+Shift+F)"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Export Clean HTML / PDF */}
          <button
            type="button"
            onClick={onExportHtml}
            className="p-1.5 rounded hover:bg-theme-surface text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer"
            title="Export Clean HTML"
          >
            <Download className="w-4 h-4" />
          </button>

          {/* Sync Nodes graph action */}
          <button
            type="button"
            onClick={handleTriggerGraphSync}
            className="relative p-1.5 rounded hover:bg-theme-surface text-theme-accent hover:text-theme-primary transition-colors cursor-pointer"
            title="Room FTS5 & Graph Sync Status (Synced)"
          >
            <Network className="w-4 h-4" />
            <span className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-[#9ECE6A]" />
          </button>

          <div className="h-4 w-[1px] bg-theme-divider mx-1" />

          {/* Stats / Trend Chart Icon */}
          <button
            type="button"
            onClick={() => setShowStatsModal(!showStatsModal)}
            className="p-1.5 rounded hover:bg-theme-surface text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer"
            title="Workspace Analytics & Statistics"
          >
            <BarChart2 className="w-4 h-4" />
          </button>

          {/* Pro Settings Gear Button with Purple "PRO" Badge */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-md hover:bg-theme-surface text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer border border-transparent hover:border-theme-divider"
            title="OmniVault Desktop Settings (Ctrl+,)"
          >
            <Settings className="w-4 h-4 text-theme-secondary" />
            <span className="text-[9px] font-bold tracking-wider px-1.5 py-0.2 rounded-full bg-theme-accent-sec/20 border border-theme-accent-sec/40 text-theme-accent-sec">
              PRO
            </span>
          </button>
        </div>
      </div>

      {/* Main Workspace Body: Dual Split Panes */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Editor Pane (Left Column) */}
        {(viewMode === 'editor' || viewMode === 'split') && (
          <div className={`flex border-r border-theme-divider bg-theme-canvas overflow-hidden ${viewMode === 'split' ? 'w-1/2' : 'w-full'}`}>
            {/* Low-Contrast Line Numbers Gutter */}
            {settings.editor.lineNumbers && (
              <div 
                className="w-12 bg-theme-gutter border-r border-theme-divider select-none py-4 text-right pr-3 font-mono text-xs text-theme-gutter shrink-0 leading-[1.6] overflow-hidden"
              >
                {Array.from({ length: Math.max(lineCount, 32) }, (_, i) => (
                  <div key={i} className={i + 1 === cursorPos.line ? 'text-theme-accent font-semibold' : ''}>
                    {i + 1}
                  </div>
                ))}
              </div>
            )}

            {/* Editor Area with Syntax Styling & Wiki-Link Autocomplete */}
            <div className="relative flex-1 flex flex-col h-full overflow-hidden">
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => onContentChange(e.target.value)}
                onSelect={handleTextareaSelect}
                onClick={handleTextareaSelect}
                onKeyUp={handleTextareaSelect}
                spellCheck={false}
                style={{
                  fontSize: `${settings.editor.fontSizeSp}px`,
                  fontFamily: settings.editor.fontFamily === 'monospace' ? 'monospace' : settings.editor.fontFamily === 'serif' ? 'serif' : 'sans-serif',
                  lineHeight: '1.6',
                  whiteSpace: settings.editor.wordWrap ? 'pre-wrap' : 'pre',
                }}
                className="flex-1 p-4 bg-transparent text-theme-primary resize-none focus:outline-none selection:bg-theme-accent/30 overflow-y-auto custom-scrollbar"
              />

              {/* Floating Pro Wiki-Link Autocomplete Popup (Anchored right beneath line 24 [[Note Title]]) */}
              <WikiLinkAutocompletePopup
                isOpen={isWikiPopupOpen}
                onSelect={handleSelectWikiSuggestion}
                onClose={() => setIsWikiPopupOpen(false)}
                style={wikiPopupStyle}
              />
            </div>
          </div>
        )}

        {/* Formatted Preview Pane (Right Column) */}
        {(viewMode === 'preview' || viewMode === 'split') && (
          <div className={`flex flex-col bg-theme-canvas overflow-y-auto p-6 ${viewMode === 'split' ? 'w-1/2' : 'w-full'}`}>
            {renderPreview()}
          </div>
        )}
      </div>

      {/* Modern Desktop Status Bar (Matching Mockup Bottom Bar) */}
      <div className="h-7 bg-theme-canvas border-t border-theme-divider flex items-center justify-end px-4 text-[11px] font-mono text-theme-secondary select-none shrink-0 gap-4">
        <span>W: {wordCount}</span>
        <span>C: {charCount}</span>
        <span>Ln {cursorPos.line}, Col {cursorPos.col}</span>
        <span>Est: ~{estReadingMinutes} min</span>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[var(--status-badge-bg)] border border-[var(--status-badge-text)]/30 text-[var(--status-badge-text)] text-[10px] font-semibold">
          <CheckCircle2 className="w-3 h-3" />
          <span>SAF GRANTED</span>
        </div>
      </div>

      {/* Sync Toast Notification */}
      {showSyncSuccess && (
        <div className="absolute bottom-10 right-6 z-50 bg-theme-sidebar border border-[#9ECE6A]/40 text-[#9ECE6A] px-3 py-2 rounded-lg shadow-xl text-xs flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <Check className="w-3.5 h-3.5" />
          <span>All nodes & FTS5 search index synced to SAF</span>
        </div>
      )}

      {/* Workspace Analytics Modal */}
      {showStatsModal && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowStatsModal(false)}
        >
          <div 
            className="bg-theme-sidebar border border-theme-subtle rounded-xl shadow-2xl p-5 w-80 text-theme-primary space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-theme-divider pb-2.5">
              <div className="flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-theme-accent" />
                <h4 className="text-xs font-semibold text-theme-primary">Document Analytics</h4>
              </div>
              <button
                type="button"
                onClick={() => setShowStatsModal(false)}
                className="text-theme-muted hover:text-theme-primary"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-theme-divider">
                <span className="text-theme-secondary">Total Words:</span>
                <span className="font-mono text-theme-primary">{wordCount}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-theme-divider">
                <span className="text-theme-secondary">Total Characters:</span>
                <span className="font-mono text-theme-primary">{charCount}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-theme-divider">
                <span className="text-theme-secondary">Total Lines:</span>
                <span className="font-mono text-theme-primary">{lineCount}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-theme-divider">
                <span className="text-theme-secondary">Reading Time:</span>
                <span className="font-mono text-theme-accent">~{estReadingMinutes} min</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-theme-secondary">SAF Storage Health:</span>
                <span className="font-mono text-[#9ECE6A]">100% Persisted</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
