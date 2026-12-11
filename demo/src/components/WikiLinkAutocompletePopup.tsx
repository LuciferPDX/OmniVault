import React, { useState, useEffect } from 'react';
import { FileText, CornerDownLeft } from 'lucide-react';

interface WikiLinkAutocompletePopupProps {
  isOpen: boolean;
  onSelect: (linkText: string) => void;
  onClose: () => void;
  query?: string;
  availableNotes?: string[];
  style?: React.CSSProperties;
}

const DEFAULT_SUGGESTIONS = [
  '[[Note Title]]',
  '[[Note Title]]',
  '[desktop_guidelines]',
  '[[Note Title]]',
  'desktop_guidelines.md',
  '[[Note Title]]',
];

export const WikiLinkAutocompletePopup: React.FC<WikiLinkAutocompletePopupProps> = ({
  isOpen,
  onSelect,
  onClose,
  query = '',
  availableNotes,
  style,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const suggestions = availableNotes && availableNotes.length > 0
    ? availableNotes.filter(n => n.toLowerCase().includes(query.toLowerCase()))
    : DEFAULT_SUGGESTIONS;

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % suggestions.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + suggestions.length) % suggestions.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (suggestions[selectedIndex]) {
          onSelect(suggestions[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, suggestions, onSelect, onClose]);

  if (!isOpen || suggestions.length === 0) return null;

  return (
    <div
      style={style}
      className="z-40 w-72 bg-theme-sidebar/95 backdrop-blur-md border border-theme-subtle rounded-lg shadow-2xl overflow-hidden py-1 text-xs select-none animate-in fade-in zoom-in-95 duration-100 ring-1 ring-white/5"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-3 py-1 border-b border-theme-divider text-[10px] font-mono text-theme-muted flex items-center justify-between">
        <span>Wiki-Link Autocomplete</span>
        <span className="flex items-center gap-1">
          <kbd className="px-1 py-0.2 rounded bg-theme-canvas border border-theme-divider">↑↓</kbd>
          <kbd className="px-1 py-0.2 rounded bg-theme-canvas border border-theme-divider">↵</kbd>
        </span>
      </div>

      <div className="max-h-52 overflow-y-auto custom-scrollbar py-0.5">
        {suggestions.map((item, index) => {
          const isSelected = index === selectedIndex;
          return (
            <div
              key={index}
              onClick={() => onSelect(item)}
              onMouseEnter={() => setSelectedIndex(index)}
              className={`flex items-center justify-between px-3 py-1.5 cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-theme-surface text-theme-accent'
                  : 'text-theme-secondary hover:bg-theme-surface/60 hover:text-theme-primary'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <FileText className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-theme-accent' : 'text-theme-muted'}`} />
                <span className="font-mono text-[11px] truncate">{item}</span>
              </div>
              {isSelected && (
                <CornerDownLeft className="w-3 h-3 text-theme-muted shrink-0" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
