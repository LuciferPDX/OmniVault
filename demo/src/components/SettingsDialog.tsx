import React, { useState } from 'react';
import { 
  X, 
  Settings, 
  Sliders, 
  Type, 
  Palette, 
  Keyboard, 
  Sparkles, 
  Check, 
  ShieldCheck, 
  RefreshCw,
  CheckCircle2
} from 'lucide-react';
import { AppSettings } from '../types/settings';
import { ThemeMode, THEME_PALETTES } from '../core/themeManager';
import { OmniVaultLogo } from './OmniVaultLogo';

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onResetSettings: () => void;
  onChangeVault: () => void;
  onSetTheme?: (theme: ThemeMode) => void;
}

type SettingsTab = 'general' | 'editor' | 'appearance' | 'hotkeys' | 'pro';

const THEME_OPTIONS: { id: ThemeMode; name: string; desc: string; bg: string; surface: string; accent: string; isDark: boolean }[] = [
  { 
    id: 'tokyo-night', 
    name: 'Tokyo Night (Default)', 
    desc: 'Deep slate background (#16161E), cyan accent (#7AA2F7)', 
    bg: '#16161E', 
    surface: '#1F2335', 
    accent: '#7AA2F7', 
    isDark: true 
  },
  { 
    id: 'nord-slate', 
    name: 'Nord Slate', 
    desc: 'Cool dark grey background (#2E3440), frost blue accent (#88C0D0)', 
    bg: '#2E3440', 
    surface: '#3B4252', 
    accent: '#88C0D0', 
    isDark: true 
  },
  { 
    id: 'monochrome-light', 
    name: 'Monochrome Light', 
    desc: 'Crisp off-white background (#F8F9FA), dark charcoal borders (#212529)', 
    bg: '#F8F9FA', 
    surface: '#FFFFFF', 
    accent: '#212529', 
    isDark: false 
  },
];

export const SettingsDialog: React.FC<SettingsDialogProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onResetSettings,
  onChangeVault,
  onSetTheme,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [showLicenseSuccess, setShowLicenseSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSelectTheme = (thmId: ThemeMode) => {
    if (onSetTheme) {
      onSetTheme(thmId);
    } else {
      onUpdateSettings((prev) => ({
        ...prev,
        appearance: { ...prev.appearance, theme: thmId },
      }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-6 select-none animate-in fade-in duration-150">
      <div 
        className="w-full max-w-3xl h-[560px] bg-theme-sidebar border border-theme-subtle rounded-xl shadow-2xl flex flex-col overflow-hidden text-theme-primary transition-colors duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-theme-canvas border-b border-theme-divider">
          <div className="flex items-center gap-3">
            <OmniVaultLogo size={24} />
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-theme-primary tracking-tight">OmniVault Settings</h2>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-theme-surface text-theme-accent border border-theme-divider">
                Desktop Preferences
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-theme-muted mr-2">
              Shortcut: <kbd className="px-1.5 py-0.5 bg-theme-surface text-theme-secondary rounded border border-theme-divider">Ctrl+,</kbd>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded hover:bg-theme-surface text-theme-muted hover:text-theme-primary transition-colors cursor-pointer"
              aria-label="Close settings"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2-Column Desktop Body */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Navigation Sidebar */}
          <div className="w-56 bg-theme-canvas/70 border-r border-theme-divider p-2 space-y-1 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('general')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                activeTab === 'general'
                  ? 'bg-theme-surface text-theme-accent border-l-2 border-theme-accent'
                  : 'text-theme-secondary hover:bg-theme-surface/50 hover:text-theme-primary'
              }`}
            >
              <Sliders className="w-4 h-4 shrink-0" />
              <span>General</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('editor')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                activeTab === 'editor'
                  ? 'bg-theme-surface text-theme-accent border-l-2 border-theme-accent'
                  : 'text-theme-secondary hover:bg-theme-surface/50 hover:text-theme-primary'
              }`}
            >
              <Type className="w-4 h-4 shrink-0" />
              <span>Editor & Gutter</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('appearance')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                activeTab === 'appearance'
                  ? 'bg-theme-surface text-theme-accent border-l-2 border-theme-accent'
                  : 'text-theme-secondary hover:bg-theme-surface/50 hover:text-theme-primary'
              }`}
            >
              <Palette className="w-4 h-4 shrink-0" />
              <span>Appearance</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('hotkeys')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                activeTab === 'hotkeys'
                  ? 'bg-theme-surface text-theme-accent border-l-2 border-theme-accent'
                  : 'text-theme-secondary hover:bg-theme-surface/50 hover:text-theme-primary'
              }`}
            >
              <Keyboard className="w-4 h-4 shrink-0" />
              <span>Hotkeys & Bindings</span>
            </button>

            <div className="pt-2 my-1 border-t border-theme-divider" />

            <button
              type="button"
              onClick={() => setActiveTab('pro')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                activeTab === 'pro'
                  ? 'bg-theme-accent-sec/20 text-theme-accent-sec border-l-2 border-theme-accent-sec'
                  : 'text-theme-secondary hover:bg-theme-surface/50 hover:text-theme-primary'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-theme-accent-sec shrink-0" />
                <span>OmniVault Pro</span>
              </div>
              <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.2 rounded bg-theme-accent-sec text-theme-canvas">
                PRO
              </span>
            </button>
          </div>

          {/* Right Configurable Content Viewport */}
          <div className="flex-1 p-6 overflow-y-auto custom-scrollbar space-y-6">
            {/* GENERAL TAB */}
            {activeTab === 'general' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold text-theme-primary mb-1">Vault Storage Configuration</h3>
                  <p className="text-xs text-theme-secondary">
                    Local directory mounted through Android Storage Access Framework (SAF).
                  </p>
                </div>

                {/* Vault Path */}
                <div className="p-3.5 rounded-lg bg-theme-canvas border border-theme-divider space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-theme-primary">Active Vault Directory</span>
                    <button
                      type="button"
                      onClick={onChangeVault}
                      className="px-2.5 py-1 text-xs font-medium rounded bg-theme-surface hover:bg-theme-surface-hover text-theme-accent border border-theme-divider transition-colors cursor-pointer"
                    >
                      Change Vault
                    </button>
                  </div>
                  <div className="text-[11px] font-mono text-theme-muted bg-theme-surface/40 p-2 rounded truncate border border-theme-divider">
                    {settings.general.vaultPath}
                  </div>
                </div>

                {/* Auto-save interval */}
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-theme-primary">Auto-Save Interval</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'immediate', label: 'Immediate' },
                      { id: '5s', label: '5 seconds (Default)' },
                      { id: '30s', label: '30 seconds' },
                      { id: '1m', label: '1 minute' },
                      { id: 'manual', label: 'Manual Only (Ctrl+S)' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            general: {
                              ...prev.general,
                              autoSaveInterval: opt.id as any,
                            },
                          }))
                        }
                        className={`px-3 py-2 rounded text-xs text-left border transition-all cursor-pointer ${
                          settings.general.autoSaveInterval === opt.id
                            ? 'bg-theme-surface border-theme-accent text-theme-accent font-semibold'
                            : 'bg-theme-canvas border-theme-divider text-theme-secondary hover:bg-theme-surface/50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Default File Extension */}
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-theme-primary">Default Note Extension</label>
                  <div className="flex gap-3">
                    {[
                      { ext: '.md', desc: 'Markdown Document (.md)' },
                      { ext: '.txt', desc: 'Plain Text (.txt)' },
                    ].map((item) => (
                      <label
                        key={item.ext}
                        className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-all flex-1 ${
                          settings.general.defaultExtension === item.ext
                            ? 'bg-theme-surface border-theme-accent text-theme-primary font-medium'
                            : 'bg-theme-canvas border-theme-divider text-theme-secondary hover:bg-theme-surface/40'
                        }`}
                      >
                        <input
                          type="radio"
                          name="defaultExtension"
                          checked={settings.general.defaultExtension === item.ext}
                          onChange={() =>
                            onUpdateSettings((prev) => ({
                              ...prev,
                              general: { ...prev.general, defaultExtension: item.ext as any },
                            }))
                          }
                          className="accent-[var(--accent-primary)]"
                        />
                        <span className="text-xs">{item.desc}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* EDITOR TAB */}
            {activeTab === 'editor' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold text-theme-primary mb-1">Editor & Typography</h3>
                  <p className="text-xs text-theme-secondary">
                    Configure typeface, scale, and gutter layout for comfortable long-form desktop writing.
                  </p>
                </div>

                {/* Font Family */}
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-theme-primary">Editor Typeface</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'monospace', label: 'JetBrains Mono / Monospace', font: 'font-mono' },
                      { id: 'sans', label: 'Inter / Modern Sans', font: 'font-sans' },
                      { id: 'serif', label: 'Merriweather / Editorial Serif', font: 'font-serif' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings((prev) => ({
                            ...prev,
                            editor: { ...prev.editor, fontFamily: opt.id as any },
                          }))
                        }
                        className={`p-3 rounded text-left border transition-all cursor-pointer ${opt.font} ${
                          settings.editor.fontFamily === opt.id
                            ? 'bg-theme-surface border-theme-accent text-theme-accent'
                            : 'bg-theme-canvas border-theme-divider text-theme-secondary hover:bg-theme-surface/50'
                        }`}
                      >
                        <span className="block text-xs font-medium">{opt.label}</span>
                        <span className="text-[11px] opacity-60">The quick brown fox</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font Size Slider */}
                <div className="space-y-2 p-3.5 rounded-lg bg-theme-canvas border border-theme-divider">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-theme-primary">Font Size</label>
                    <span className="text-xs font-mono text-theme-accent font-semibold">
                      {settings.editor.fontSizeSp} sp ({settings.editor.fontSizeSp}px)
                    </span>
                  </div>
                  <input
                    type="range"
                    min="12"
                    max="22"
                    step="1"
                    value={settings.editor.fontSizeSp}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      onUpdateSettings((prev) => ({
                        ...prev,
                        editor: { ...prev.editor, fontSizeSp: val },
                      }));
                    }}
                    className="w-full accent-[var(--accent-primary)] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-theme-muted font-mono">
                    <span>12sp (Compact)</span>
                    <span>14sp (Default)</span>
                    <span>18sp (Large)</span>
                    <span>22sp (Presentation)</span>
                  </div>
                </div>

                {/* Toggles */}
                <div className="space-y-3">
                  <label className="flex items-center justify-between p-3 rounded-lg bg-theme-canvas border border-theme-divider cursor-pointer">
                    <div>
                      <span className="text-xs font-medium text-theme-primary block">Line Numbers Gutter</span>
                      <span className="text-[11px] text-theme-muted">
                        Display numbered gutter in low-contrast tone with sharp 1dp separator.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.editor.lineNumbers}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          editor: { ...prev.editor, lineNumbers: e.target.checked },
                        }))
                      }
                      className="w-4 h-4 accent-[var(--accent-primary)] cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-lg bg-theme-canvas border border-theme-divider cursor-pointer">
                    <div>
                      <span className="text-xs font-medium text-theme-primary block">Word Wrap</span>
                      <span className="text-[11px] text-theme-muted">
                        Wrap long lines to editor viewport width without horizontal scrollbars.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.editor.wordWrap}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          editor: { ...prev.editor, wordWrap: e.target.checked },
                        }))
                      }
                      className="w-4 h-4 accent-[var(--accent-primary)] cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* APPEARANCE TAB - DYNAMIC THEME ENGINE */}
            {activeTab === 'appearance' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold text-theme-primary mb-1">Theme & Color Palette</h3>
                  <p className="text-xs text-theme-secondary">
                    Select a desktop theme. The entire workspace updates immediately across all panes, bars, and gutters.
                  </p>
                </div>

                {/* Theme presets: Tokyo Night, Nord Slate, Monochrome Light */}
                <div className="grid grid-cols-3 gap-3">
                  {THEME_OPTIONS.map((thm) => {
                    const isSelected = settings.appearance.theme === thm.id;
                    return (
                      <button
                        key={thm.id}
                        type="button"
                        onClick={() => handleSelectTheme(thm.id)}
                        className={`p-3.5 rounded-lg text-left border transition-all cursor-pointer space-y-2.5 relative shadow-sm ${
                          isSelected
                            ? 'border-theme-accent ring-2 ring-theme-accent/50'
                            : 'border-theme-divider hover:border-theme-subtle'
                        }`}
                        style={{ backgroundColor: thm.bg }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-3.5 h-3.5 rounded-full shadow-inner" style={{ backgroundColor: thm.accent }} />
                            <span className={`text-xs font-bold ${thm.isDark ? 'text-white' : 'text-slate-900'}`}>
                              {thm.name}
                            </span>
                          </div>
                          {isSelected && (
                            <span className="p-0.5 rounded-full bg-theme-accent text-white">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>

                        <p className={`text-[11px] leading-tight ${thm.isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                          {thm.desc}
                        </p>

                        <div
                          className="h-9 rounded-md flex items-center justify-between px-2.5 text-[10px] font-mono border"
                          style={{
                            backgroundColor: thm.surface,
                            color: thm.isDark ? '#C0CAF5' : '#212529',
                            borderColor: thm.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
                          }}
                        >
                          <span>Workspace Surface</span>
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: thm.accent }} />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Active Theme Notice */}
                <div className="p-3.5 rounded-lg bg-theme-canvas border border-theme-divider flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-theme-accent" />
                    <span>
                      Active Theme: <strong className="font-semibold text-theme-primary">{THEME_PALETTES[settings.appearance.theme]?.name || settings.appearance.theme}</strong>
                    </span>
                  </div>
                  <span className="text-[11px] text-theme-muted font-mono">
                    Hoisted to Root App Composable
                  </span>
                </div>
              </div>
            )}

            {/* HOTKEYS TAB */}
            {activeTab === 'hotkeys' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-theme-primary mb-1">Desktop Hotkeys & Navigation</h3>
                  <p className="text-xs text-theme-secondary">
                    Physical keyboard shortcuts mapped across Googlebook OS & ChromeOS workspaces.
                  </p>
                </div>

                <div className="border border-theme-divider rounded-lg overflow-hidden bg-theme-canvas">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-theme-divider bg-theme-surface text-theme-secondary">
                        <th className="py-2.5 px-4 text-left font-medium">Action</th>
                        <th className="py-2.5 px-4 text-right font-medium">Mapped Shortcut</th>
                        <th className="py-2.5 px-4 text-left font-medium">Scope</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-theme-divider text-theme-primary">
                      {[
                        { action: 'Quick File Switcher (Command Palette)', key: 'Ctrl + P', scope: 'Global' },
                        { action: 'Save Document immediately', key: 'Ctrl + S', scope: 'Editor' },
                        { action: 'Create New Markdown Note', key: 'Ctrl + N', scope: 'Workspace' },
                        { action: 'Full-Text Room FTS5 Search', key: 'Ctrl + Shift + F', scope: 'Global' },
                        { action: 'Open Desktop Settings Dialog', key: 'Ctrl + ,', scope: 'Global' },
                        { action: 'Apply Bold Formatting (**text**)', key: 'Ctrl + B', scope: 'Editor' },
                        { action: 'Apply Italic Formatting (*text*)', key: 'Ctrl + I', scope: 'Editor' },
                        { action: 'Trigger Wiki-Link Autocomplete', key: '[[', scope: 'Editor' },
                        { action: 'Dismiss Menus & Dialogs', key: 'Esc', scope: 'Global' },
                      ].map((row, idx) => (
                        <tr key={idx} className="hover:bg-theme-surface/40 transition-colors">
                          <td className="py-2.5 px-4 font-medium">{row.action}</td>
                          <td className="py-2.5 px-4 text-right">
                            <kbd className="px-2 py-0.5 rounded bg-theme-surface border border-theme-divider font-mono text-[11px] text-theme-accent">
                              {row.key}
                            </kbd>
                          </td>
                          <td className="py-2.5 px-4 text-theme-muted font-mono text-[11px]">{row.scope}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* OMNIVAULT PRO TAB */}
            {activeTab === 'pro' && (
              <div className="space-y-6">
                <div className="p-4 rounded-xl bg-theme-surface border border-theme-accent-sec/30 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-theme-accent-sec/20 text-theme-accent-sec border border-theme-accent-sec/40">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-theme-primary">OmniVault Pro Desktop Edition</h3>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-theme-accent-sec text-theme-canvas">
                          LIFETIME LICENSE ACTIVE
                        </span>
                      </div>
                      <p className="text-xs text-theme-secondary">
                        License Key: <code className="font-mono text-theme-accent">{settings.pro.licenseKey}</code>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowLicenseSuccess(true);
                      setTimeout(() => setShowLicenseSuccess(false), 2500);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-theme-accent-sec hover:opacity-90 text-theme-canvas transition-opacity cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{showLicenseSuccess ? 'License Verified!' : 'Verify License'}</span>
                  </button>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-theme-primary uppercase tracking-wider">
                    Included Desktop Pro Features
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { title: 'Interactive Knowledge Graph', desc: 'Real-time Canvas network of note links & backlinks.' },
                      { title: 'Bidirectional Wiki-Linking', desc: 'Auto-resolving [[Note Title]] connections & indexers.' },
                      { title: 'Custom Token Syntax Coloring', desc: 'Granular control over code blocks, tags, and markers.' },
                      { title: 'Vector PDF PrintManager Engine', desc: 'Native ChromeOS CUPS vector PDF export with page break rules.' },
                    ].map((feat, i) => (
                      <div key={i} className="p-3 rounded-lg bg-theme-canvas border border-theme-divider flex items-start gap-2.5">
                        <span className="p-1 rounded bg-[var(--status-badge-bg)] text-[var(--status-badge-text)] border border-[var(--status-badge-text)]/30 shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                        <div>
                          <div className="text-xs font-medium text-theme-primary">{feat.title}</div>
                          <div className="text-[11px] text-theme-muted leading-relaxed">{feat.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Footer Controls */}
        <div className="flex items-center justify-between px-5 py-3 bg-theme-canvas border-t border-theme-divider">
          <button
            type="button"
            onClick={onResetSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium text-theme-muted hover:text-theme-secondary hover:bg-theme-surface transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset to Factory Defaults</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded text-xs font-semibold bg-theme-accent hover:opacity-90 text-white transition-opacity cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
