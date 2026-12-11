import { InMemoryDocument } from '../core/storageEngine';

export const ROOT_TREE_URI = 'demo://omnivault/sample-vault';
export const DEFAULT_NOTE_NAME = 'Welcome to OmniVault.md';

export const INITIAL_VAULT_DOCUMENTS: InMemoryDocument[] = [
  {
    uri: ROOT_TREE_URI,
    parentUri: null,
    name: 'Sample Vault',
    isDirectory: true,
    mimeType: 'vnd.android.document/directory',
    content: '',
    sizeBytes: 0,
    lastModified: 1744000000000,
  },
  {
    uri: `${ROOT_TREE_URI}/Welcome to OmniVault.md`,
    parentUri: ROOT_TREE_URI,
    name: 'Welcome to OmniVault.md',
    isDirectory: false,
    mimeType: 'text/markdown',
    content: `# Welcome to OmniVault

OmniVault is a local-first Markdown knowledge base engineered for desktop workspaces on ChromeOS, Android tablets, and laptop displays.

> You are exploring the **in-memory interactive demo**. Feel free to edit any note, toggle checkboxes, type \`[[\` to link notes, and inspect the live Knowledge Graph. Refreshing the page resets this sandbox cleanly.

## Try These Interactive Features

- [x] Click any \`[[wiki-link]]\` in the live preview pane to jump across notes
- [x] Switch between **Tokyo Night**, **Nord Slate**, and **Monochrome Light** in the top bar
- [ ] Type \`[[\` anywhere in this editor to trigger live wiki-link autocomplete
- [ ] Open the **Knowledge Graph** from the toolbar and drag nodes around
- [ ] Press \`Ctrl+P\` to test fuzzy quick-switching across the sample vault

## Connected Demo Notes

Start exploring the preloaded vault via bidirectional links:

- [[Architecture Overview]] — how OmniVault handles plain-text files and FTS5 search
- [[Keyboard Shortcuts & Workflow]] — desktop-first navigation and split-pane ergonomics
- [[Local-First Philosophy]] — why owning portable \`.md\` files matters

## Syntax Highlighting Preview

\`\`\`kotlin
data class NoteLink(
    val sourceUri: String,
    val targetTitle: String,
    val contextSnippet: String
)

fun resolveBacklinks(notes: List<NoteLink>, title: String): List<NoteLink> =
    notes.filter { it.targetTitle.equals(title, ignoreCase = true) }
\`\`\`

#welcome #demo #markdown #knowledge-base
`,
    sizeBytes: 1480,
    lastModified: 1744001000000,
  },
  {
    uri: `${ROOT_TREE_URI}/guides`,
    parentUri: ROOT_TREE_URI,
    name: 'guides',
    isDirectory: true,
    mimeType: 'vnd.android.document/directory',
    content: '',
    sizeBytes: 0,
    lastModified: 1744001200000,
  },
  {
    uri: `${ROOT_TREE_URI}/guides/Architecture Overview.md`,
    parentUri: `${ROOT_TREE_URI}/guides`,
    name: 'Architecture Overview.md',
    isDirectory: false,
    mimeType: 'text/markdown',
    content: `# Architecture Overview

OmniVault separates storage, indexing, and UI state into decoupled layers so typing stays instant even across thousands of Markdown documents.

## Core Pillars

1. **Plain-Text Vault Storage** — In the native app, notes live directly in your chosen local folder without proprietary lock-in. See [[Local-First Philosophy]].
2. **FTS5 Full-Text Indexing** — Sub-millisecond token matching across filenames, headings, tags, and body text.
3. **Zero-Drift Syntax Highlighting** — Tokenized inline formatting for headings, bold text, code blocks, checklists, and \`[[wiki-links]]\`.
4. **Live Knowledge Graph** — Automatic extraction of links and \`#tags\` to reveal clusters of related thinking.

## Demo vs. Native App

| Capability | Web Demo | Native OmniVault |
| --- | --- | --- |
| Live Split-Pane Editor & Preview | Included | Included |
| Interactive Knowledge Graph | Included | Included |
| Local Folder Mounting & Offline Sync | Native Only | Included |
| HTML & Print-Ready PDF Export | Native Only | Included |

## Sample Indexing Pipeline

\`\`\`sql
CREATE VIRTUAL TABLE notes_fts USING fts5(
  uri UNINDEXED,
  title,
  body,
  tokenize = 'porter unicode61'
);

SELECT uri, snippet(notes_fts, 2, '[', ']', '…', 14)
FROM notes_fts
WHERE notes_fts MATCH 'knowledge OR graph';
\`\`\`

## Implementation Checklist

- [x] Parse headings, lists, checklists, tags, and fenced code blocks
- [x] Build bidirectional link resolver for [[Welcome to OmniVault]]
- [x] Connect quick-search ergonomics from [[Keyboard Shortcuts & Workflow]]
- [ ] Sync local directory tree in the native desktop client

#architecture #fts5 #markdown #demo
`,
    sizeBytes: 1620,
    lastModified: 1744002000000,
  },
  {
    uri: `${ROOT_TREE_URI}/guides/Keyboard Shortcuts & Workflow.md`,
    parentUri: `${ROOT_TREE_URI}/guides`,
    name: 'Keyboard Shortcuts & Workflow.md',
    isDirectory: false,
    mimeType: 'text/markdown',
    content: `# Keyboard Shortcuts & Workflow

OmniVault is designed around physical keyboards, multi-pane desktop layouts, and low-friction navigation—never mobile-first modals.

## Essential Shortcuts

- \`Ctrl+P\` — Open the **Quick Switcher** to fuzzy-jump to any note
- \`Ctrl+Shift+F\` — Focus **Full-Text Search** across all sample notes
- \`Ctrl+G\` — Toggle the **Interactive Knowledge Graph** view
- \`Ctrl+S\` — Preview the native Save guard in this web demo
- \`Esc\` — Dismiss popups, autocomplete menus, or dialogs

## Daily Writing Loop

- [x] Capture rough ideas in [[Welcome to OmniVault]]
- [x] Link technical references to [[Architecture Overview]]
- [ ] Connect long-form principles to [[Local-First Philosophy]]
- [ ] Review unlinked mentions inside the Knowledge Graph

## Linking Tips

Type \`[[\` anywhere while writing to bring up instant note suggestions. Every link you type immediately adds a live edge in the **Knowledge Graph** and becomes clickable in the right-hand preview pane.

\`\`\`markdown
Check out [[Architecture Overview]] for the FTS5 schema
and tag related drafts with #workflow or #productivity.
\`\`\`

> Tip: Click any checkbox right inside the live preview pane—it updates the raw Markdown source in real time.

#workflow #shortcuts #productivity #knowledge-base
`,
    sizeBytes: 1290,
    lastModified: 1744003000000,
  },
  {
    uri: `${ROOT_TREE_URI}/essays`,
    parentUri: ROOT_TREE_URI,
    name: 'essays',
    isDirectory: true,
    mimeType: 'vnd.android.document/directory',
    content: '',
    sizeBytes: 0,
    lastModified: 1744003500000,
  },
  {
    uri: `${ROOT_TREE_URI}/essays/Local-First Philosophy.md`,
    parentUri: `${ROOT_TREE_URI}/essays`,
    name: 'Local-First Philosophy.md',
    isDirectory: false,
    mimeType: 'text/markdown',
    content: `# Local-First Philosophy

Your notes are your long-term memory. They should remain readable, fast, and completely under your control decades from now—whether or not you have an internet connection.

> "If an app disappears tomorrow, your writing should still open cleanly in any plain-text editor."

## Why Plain Markdown Wins

1. **Zero Lock-In** — Standard \`.md\` files work seamlessly with Git, grep, static site generators, and every operating system.
2. **Instant Offline Performance** — Reading and searching local files avoids network latency, spin-up delays, and cloud outages.
3. **Private by Default** — Your personal research, meeting notes, and technical specs never need to touch a third-party server.

## How This Web Demo Differs

This browser preview runs **100% in temporary memory** so you can safely evaluate the editor, theme switcher, and graph without granting browser file permissions or storing cookies/localStorage.

When you are ready to work on real folders on disk, download the native OmniVault client to unlock:

- [x] Direct local directory access and offline file watching
- [x] Instant SQLite FTS5 indexing across large vaults (see [[Architecture Overview]])
- [x] Clean HTML and vector PDF document exports
- [ ] Automated multi-pane workspace layouts (see [[Keyboard Shortcuts & Workflow]])

Return to [[Welcome to OmniVault]] whenever you want to review the quick-start checklist.

#local-first #philosophy #privacy #knowledge-base
`,
    sizeBytes: 1460,
    lastModified: 1744004000000,
  },
];
