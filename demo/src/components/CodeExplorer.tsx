import React, { useState } from 'react';
import { 
  Copy, 
  Check, 
  Download, 
  FileCode, 
  Terminal
} from 'lucide-react';
import { KOTLIN_CODEBASE, KotlinFile } from '../data/kotlinCodebase';

export const CodeExplorer: React.FC = () => {
  const [selectedFileName, setSelectedFileName] = useState<string>(KOTLIN_CODEBASE[0].name);
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const activeFile = KOTLIN_CODEBASE.find(f => f.name === selectedFileName) || KOTLIN_CODEBASE[0];

  const handleCopySingle = (file: KotlinFile) => {
    navigator.clipboard.writeText(file.code);
    setCopiedFile(file.name);
    setTimeout(() => setCopiedFile(null), 2000);
  };

  const handleCopyAll = () => {
    const combined = KOTLIN_CODEBASE.map(f => `// File: ${f.path}\n${f.code}`).join('\n\n// ' + '='.repeat(70) + '\n\n');
    navigator.clipboard.writeText(combined);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleDownload = (file: KotlinFile) => {
    const blob = new Blob([file.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#16161e] text-[#c0caf5] overflow-hidden select-none">
      {/* Code Header Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#1f2335] border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <Terminal className="w-4 h-4 text-[#7aa2f7]" />
          <h2 className="text-xs font-semibold text-[#c0caf5] uppercase tracking-wider">
            OmniVault Kotlin Deliverables (SAF & Room FTS5)
          </h2>
          <span className="text-[10px] px-2 py-0.5 rounded bg-[#16161e] text-[#7aa2f7] border border-white/10 font-mono">
            {KOTLIN_CODEBASE.length} Production Files
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyAll}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#24283b] hover:bg-[#292e42] text-[#c0caf5] border border-white/10 rounded transition-colors cursor-pointer"
          >
            {copiedAll ? <Check className="w-3.5 h-3.5 text-[#9ece6a]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedAll ? 'All Files Copied!' : 'Copy All Files'}</span>
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left File Selector List */}
        <div className="w-80 bg-[#1f2335]/50 border-r border-white/10 flex flex-col shrink-0 select-none">
          <div className="p-2.5 border-b border-white/10 text-[11px] font-semibold text-[#9aa5ce] uppercase tracking-wider">
            Kotlin Source Modules
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5 custom-scrollbar">
            {KOTLIN_CODEBASE.map((file) => {
              const isSelected = file.name === selectedFileName;
              return (
                <div
                  key={file.name}
                  onClick={() => setSelectedFileName(file.name)}
                  className={`p-2.5 rounded-lg cursor-pointer transition-all border ${
                    isSelected
                      ? 'bg-[#24283b] border-[#7aa2f7] text-[#c0caf5] shadow-xs'
                      : 'bg-[#1f2335] border-white/5 text-[#9aa5ce] hover:bg-[#24283b]/60 hover:text-[#c0caf5]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-semibold text-[#7aa2f7] flex items-center gap-1.5">
                      <FileCode className="w-3.5 h-3.5 text-[#7aa2f7]" />
                      {file.name}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#16161e] text-[#565f89] border border-white/5 font-mono">
                      {file.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9aa5ce] line-clamp-2 leading-relaxed">
                    {file.summary}
                  </p>
                  <div className="mt-2 text-[10px] font-mono text-[#565f89] truncate">
                    {file.path}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Code Display Area */}
        <div className="flex-1 flex flex-col overflow-hidden bg-[#16161e]">
          {/* Active File Meta Bar */}
          <div className="flex items-center justify-between px-4 py-2 bg-[#1f2335]/60 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-[#7aa2f7] font-medium">
                {activeFile.path}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopySingle(activeFile)}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#24283b] hover:bg-[#292e42] text-[#c0caf5] border border-white/10 rounded transition-colors cursor-pointer"
                title="Copy current file code to clipboard"
              >
                {copiedFile === activeFile.name ? (
                  <Check className="w-3.5 h-3.5 text-[#9ece6a]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedFile === activeFile.name ? 'Copied!' : 'Copy File'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownload(activeFile)}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#24283b] hover:bg-[#292e42] text-[#c0caf5] border border-white/10 rounded transition-colors cursor-pointer"
                title="Download this file"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            </div>
          </div>

          {/* Syntax Highlighted Code Viewer */}
          <div className="flex-1 overflow-auto p-4 custom-scrollbar font-mono text-xs bg-[#16161e] text-[#c0caf5] leading-relaxed">
            <pre className="select-text">
              <code>{activeFile.code}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
