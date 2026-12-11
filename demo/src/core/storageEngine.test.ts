import test from 'node:test';
import assert from 'node:assert/strict';
import { InMemoryStorageDataSource, MarkdownFileRepository } from './storageEngine';

test('MarkdownFileRepository - persistent permission lifecycle', () => {
  const ds = new InMemoryStorageDataSource();
  const repo = new MarkdownFileRepository(ds);
  const treeUri = 'content://com.android.externalstorage.documents/tree/primary%3ANotes';

  assert.equal(repo.isDirectoryAccessible(treeUri), false);
  repo.persistDirectoryPermission(treeUri);
  assert.equal(repo.isDirectoryAccessible(treeUri), true);
});

test('MarkdownFileRepository - recursive scan filters .md and .txt files only', () => {
  const ds = new InMemoryStorageDataSource();
  const repo = new MarkdownFileRepository(ds);
  const rootUri = 'content://com.android.externalstorage.documents/tree/root';

  // Seed documents
  ds.seedDocument({
    uri: rootUri,
    parentUri: null,
    name: 'root',
    isDirectory: true,
    mimeType: 'vnd.android.document/directory',
    content: '',
    sizeBytes: 0,
    lastModified: 1000,
  });

  // Valid markdown in root
  ds.seedDocument({
    uri: `${rootUri}/README.md`,
    parentUri: rootUri,
    name: 'README.md',
    isDirectory: false,
    mimeType: 'text/markdown',
    content: '# Architecture Overview',
    sizeBytes: 23,
    lastModified: 1001,
  });

  // Valid txt in root
  ds.seedDocument({
    uri: `${rootUri}/todo.txt`,
    parentUri: rootUri,
    name: 'todo.txt',
    isDirectory: false,
    mimeType: 'text/plain',
    content: '- [x] Phase 1 Storage Layer',
    sizeBytes: 27,
    lastModified: 1002,
  });

  // Ignored file types (binary image and pdf)
  ds.seedDocument({
    uri: `${rootUri}/cover.png`,
    parentUri: rootUri,
    name: 'cover.png',
    isDirectory: false,
    mimeType: 'image/png',
    content: '',
    sizeBytes: 4096,
    lastModified: 1003,
  });

  // Nested directory
  const subDirUri = `${rootUri}/architecture`;
  ds.seedDocument({
    uri: subDirUri,
    parentUri: rootUri,
    name: 'architecture',
    isDirectory: true,
    mimeType: 'vnd.android.document/directory',
    content: '',
    sizeBytes: 0,
    lastModified: 1004,
  });

  ds.seedDocument({
    uri: `${subDirUri}/saf_design.md`,
    parentUri: subDirUri,
    name: 'saf_design.md',
    isDirectory: false,
    mimeType: 'text/markdown',
    content: 'SAF direct query implementation notes',
    sizeBytes: 38,
    lastModified: 1005,
  });

  repo.persistDirectoryPermission(rootUri);
  const tree = repo.scanDirectoryTree(rootUri);

  // Check top-level files
  assert.equal(tree.children.length, 3); // architecture (dir), README.md, todo.txt (cover.png excluded)
  assert.equal(tree.children[0].name, 'architecture');
  assert.equal(tree.children[0].isDirectory, true);
  assert.equal(tree.children[0].children.length, 1);
  assert.equal(tree.children[0].children[0].name, 'saf_design.md');

  // Verify non-markdown/txt was excluded
  const fileNames = tree.children.map(c => c.name);
  assert.ok(!fileNames.includes('cover.png'));
});

test('MarkdownFileRepository - read and write file operations', () => {
  const ds = new InMemoryStorageDataSource();
  const repo = new MarkdownFileRepository(ds);
  const rootUri = 'content://com.android.externalstorage.documents/tree/vault';
  const fileUri = `${rootUri}/Draft.md`;

  ds.seedDocument({
    uri: fileUri,
    parentUri: rootUri,
    name: 'Draft.md',
    isDirectory: false,
    mimeType: 'text/markdown',
    content: '# Initial Draft\n\nOriginal text content.',
    sizeBytes: 38,
    lastModified: 1000,
  });

  // Read
  const initial = repo.readFile(fileUri);
  assert.equal(initial, '# Initial Draft\n\nOriginal text content.');

  // Write/Update
  const updatedContent = '# Updated Draft\n\nRevised content with UTF-8 symbols: 🚀 ⚡ 📁';
  repo.writeFile(fileUri, updatedContent);

  const afterWrite = repo.readFile(fileUri);
  assert.equal(afterWrite, updatedContent);
});

test('MarkdownFileRepository - throws when directory access is not granted', () => {
  const ds = new InMemoryStorageDataSource();
  const repo = new MarkdownFileRepository(ds);
  const unauthorizedUri = 'content://com.android.externalstorage.documents/tree/secret';

  assert.throws(() => {
    repo.scanDirectoryTree(unauthorizedUri);
  }, /Permission denied/);
});

test('MarkdownFileRepository - rename, duplicate, and delete operations', () => {
  const ds = new InMemoryStorageDataSource();
  const repo = new MarkdownFileRepository(ds);
  const rootUri = 'content://com.android.externalstorage.documents/tree/vault';

  ds.seedDocument({
    uri: rootUri,
    parentUri: null,
    name: 'vault',
    isDirectory: true,
    mimeType: 'vnd.android.document/directory',
    content: '',
    sizeBytes: 0,
    lastModified: 1000,
  });

  const fileUri = `${rootUri}/Original.md`;
  ds.seedDocument({
    uri: fileUri,
    parentUri: rootUri,
    name: 'Original.md',
    isDirectory: false,
    mimeType: 'text/markdown',
    content: '# Original content',
    sizeBytes: 18,
    lastModified: 1000,
  });

  // Duplicate
  const copyNode = repo.duplicateFile(fileUri);
  assert.equal(copyNode.name, 'Original (Copy).md');
  assert.equal(repo.readFile(copyNode.uri), '# Original content');

  // Rename
  const renamedUri = repo.renameFile(fileUri, 'Renamed.md');
  assert.equal(repo.readFile(renamedUri), '# Original content');
  assert.throws(() => repo.readFile(fileUri)); // old URI should be gone

  // Delete
  const deleted = repo.deleteFile(renamedUri);
  assert.equal(deleted, true);
  assert.throws(() => repo.readFile(renamedUri));
});
