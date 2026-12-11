import React from 'react';
import { Minus, Square, X } from 'lucide-react';
import { OmniVaultLogo } from './OmniVaultLogo';
import { FileNode } from '../core/storageEngine';

interface DesktopHeaderProps {
  selectedFile: FileNode | null;
  onNavigateBreadcrumb?: (pathSegment: string) => void;
}

export const DesktopHeader: React.FC<DesktopHeaderProps> = ({
  selectedFile,
}) => {
  // Construct clean segmented breadcrumbs from active file path
  // E.g.: "Vault / primary_OmniVault / specs / desktop_guidelines.md"
  const breadcrumbSegments = React.useMemo(() => {
    const segments = ['Vault'];
    if (!selectedFile) {
      segments.push('primary_OmniVault');
      return segments;
    }

    const path = selectedFile.path || selectedFile.name;
    const parts = path.split('/').filter(Boolean);

    if (parts.length > 0) {
      // If path doesn't start with root folder name, prepend primary_OmniVault
      if (parts[0] !== 'primary_OmniVault' && parts[0] !== 'OmniVault') {
        segments.push('primary_OmniVault');
      }
      parts.forEach((p: string) => segments.push(p));
    } else {
      segments.push('primary_OmniVault', selectedFile.name);
    }

    return segments;
  }, [selectedFile]);

  return (
    <header className="bg-theme-canvas border-b border-theme-divider text-theme-primary select-none shrink-0 h-14 px-4 flex items-center justify-between transition-colors duration-150">
      {/* Upper Left: Interlocking "OV" Logo + Two-tone Typography + Tracked Subtitle */}
      <div className="flex items-center gap-3">
        <OmniVaultLogo size={32} />
        <div>
          <div className="flex items-center leading-none">
            <span className="font-bold text-theme-primary text-[17px] tracking-tight">Omni</span>
            <span className="font-bold text-theme-accent text-[17px] tracking-tight">Vault</span>
          </div>
          <span className="text-[8.5px] uppercase tracking-[0.22em] font-semibold text-theme-muted block mt-0.5">
            DESKTOP WORKSPACE
          </span>
        </div>
      </div>

      {/* Center Breadcrumb Header: "Vault / primary_OmniVault / specs / desktop_guidelines.md" */}
      <div className="flex items-center gap-2 text-xs font-mono max-w-xl truncate">
        {breadcrumbSegments.map((segment, index) => {
          const isLast = index === breadcrumbSegments.length - 1;
          return (
            <React.Fragment key={index}>
              <span
                className={`truncate ${
                  isLast
                    ? 'text-theme-primary font-medium'
                    : 'text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer'
                }`}
                title={segment}
              >
                {segment}
              </span>
              {!isLast && <span className="text-theme-muted">/</span>}
            </React.Fragment>
          );
        })}
      </div>

      {/* Far Right: Clean Desktop Window Controls */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Minimize Window"
          className="w-8 h-8 flex items-center justify-center hover:bg-theme-sidebar rounded text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          aria-label="Maximize Window"
          className="w-8 h-8 flex items-center justify-center hover:bg-theme-sidebar rounded text-theme-secondary hover:text-theme-primary transition-colors cursor-pointer"
        >
          <Square className="w-3 h-3" />
        </button>
        <button
          type="button"
          aria-label="Close Window"
          className="w-8 h-8 flex items-center justify-center hover:bg-rose-900/30 rounded text-theme-secondary hover:text-rose-400 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
