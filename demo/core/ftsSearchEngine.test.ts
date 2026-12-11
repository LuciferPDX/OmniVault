import test from 'node:test';
import assert from 'node:assert/strict';
import { Fts5SearchEngine } from './ftsSearchEngine';

test('Fts5SearchEngine - indexing and MATCH query', () => {
  const engine = new Fts5SearchEngine();

  engine.upsert({
    fileUri: 'content://tree/doc1.md',
    fileName: 'Architecture.md',
    rawBody: '# Desktop Architecture\nOmniVault uses Room SQLite FTS5 for local-first fast full text search.',
    lastModified: 1000,
  });

  engine.upsert({
    fileUri: 'content://tree/doc2.md',
    fileName: 'Shortcuts.md',
    rawBody: '# Desktop Shortcuts\nCtrl+S to save, Ctrl+Shift+F to search files quickly.',
    lastModified: 1001,
  });

  assert.equal(engine.getIndexedCount(), 2);

  // Search for "SQLite"
  const sqliteResults = engine.search('SQLite');
  assert.equal(sqliteResults.length, 1);
  assert.equal(sqliteResults[0].fileName, 'Architecture.md');
  assert.ok(sqliteResults[0].snippet.includes('SQLite'));

  // Search for "Desktop"
  const desktopResults = engine.search('Desktop');
  assert.equal(desktopResults.length, 2);

  // Search for non-existent token
  const emptyResults = engine.search('NonExistentKeywordXYZ');
  assert.equal(emptyResults.length, 0);
});

test('Fts5SearchEngine - deletion and active URI pruning', () => {
  const engine = new Fts5SearchEngine();

  engine.upsert({
    fileUri: 'content://tree/active1.md',
    fileName: 'Active1.md',
    rawBody: 'Active file 1',
    lastModified: 1000,
  });
  engine.upsert({
    fileUri: 'content://tree/deleted.md',
    fileName: 'Deleted.md',
    rawBody: 'This file will be deleted',
    lastModified: 1001,
  });

  assert.equal(engine.getIndexedCount(), 2);

  // Delete single
  engine.deleteByUri('content://tree/deleted.md');
  assert.equal(engine.getIndexedCount(), 1);

  // Pruning
  const activeSet = new Set(['content://tree/active1.md']);
  const pruned = engine.pruneDeletedFiles(activeSet);
  assert.equal(pruned, 0);
  assert.equal(engine.getIndexedCount(), 1);
});
