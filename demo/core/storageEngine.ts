/**
 * Core FileNode domain model and storage engine
 * Mirrors the Kotlin SAF Architecture for desktop-grade ChromeOS execution
 */

export interface FileNode {
  uri: string;
  name: string;
  path: string;
  isDirectory: boolean;
  mimeType: string;
  sizeBytes: number;
  lastModified: number;
  children: FileNode[];
  extension: string;
  isMarkdown: boolean;
  isTextFile: boolean;
}

export function createFileNode(params: {
  uri: string;
  name: string;
  path: string;
  isDirectory: boolean;
  mimeType?: string;
  sizeBytes?: number;
  lastModified?: number;
  children?: FileNode[];
}): FileNode {
  const extension = params.name.includes('.') ? params.name.split('.').pop()?.toLowerCase() || '' : '';
  const mimeType = params.mimeType || (params.isDirectory ? 'vnd.android.document/directory' : 'text/plain');
  const isMarkdown = !params.isDirectory && (extension === 'md' || extension === 'markdown' || mimeType === 'text/markdown');
  const isTextFile = !params.isDirectory && (isMarkdown || extension === 'txt' || mimeType === 'text/plain');

  return {
    uri: params.uri,
    name: params.name,
    path: params.path,
    isDirectory: params.isDirectory,
    mimeType,
    sizeBytes: params.sizeBytes ?? 0,
    lastModified: params.lastModified ?? Date.now(),
    children: params.children ?? [],
    extension,
    isMarkdown,
    isTextFile,
  };
}

export interface InMemoryDocument {
  uri: string;
  parentUri: string | null;
  name: string;
  isDirectory: boolean;
  mimeType: string;
  content: string;
  sizeBytes: number;
  lastModified: number;
}

export class InMemoryStorageDataSource {
  private documents = new Map<string, InMemoryDocument>();
  private persistedPermissions = new Set<string>();

  takePersistableUriPermission(treeUri: string): boolean {
    this.persistedPermissions.add(treeUri);
    return true;
  }

  releasePersistableUriPermission(treeUri: string): void {
    this.persistedPermissions.delete(treeUri);
  }

  hasPersistedPermission(treeUri: string): boolean {
    return this.persistedPermissions.has(treeUri);
  }

  seedDocument(doc: InMemoryDocument): void {
    this.documents.set(doc.uri, doc);
  }

  queryChildren(parentUri: string): InMemoryDocument[] {
    const results: InMemoryDocument[] = [];
    for (const doc of this.documents.values()) {
      if (doc.parentUri === parentUri) {
        results.push(doc);
      }
    }
    return results;
  }

  readContent(uri: string): string {
    const doc = this.documents.get(uri);
    if (!doc) {
      throw new Error(`File not found at URI: ${uri}`);
    }
    if (doc.isDirectory) {
      throw new Error(`Cannot read content of directory: ${uri}`);
    }
    return doc.content;
  }

  writeContent(uri: string, content: string): void {
    const doc = this.documents.get(uri);
    if (!doc) {
      throw new Error(`File not found at URI: ${uri}`);
    }
    if (doc.isDirectory) {
      throw new Error(`Cannot write content to directory: ${uri}`);
    }
    doc.content = content;
    doc.sizeBytes = new TextEncoder().encode(content).length;
    doc.lastModified = Date.now();
  }

  createDocument(parentUri: string, name: string, mimeType: string, initialContent = ''): InMemoryDocument {
    const parent = this.documents.get(parentUri);
    if (!parent || !parent.isDirectory) {
      throw new Error(`Parent directory not found or invalid: ${parentUri}`);
    }
    const uri = `${parentUri}/${encodeURIComponent(name)}`;
    const isDir = mimeType === 'vnd.android.document/directory';
    const newDoc: InMemoryDocument = {
      uri,
      parentUri,
      name,
      isDirectory: isDir,
      mimeType,
      content: initialContent,
      sizeBytes: isDir ? 0 : new TextEncoder().encode(initialContent).length,
      lastModified: Date.now(),
    };
    this.documents.set(uri, newDoc);
    return newDoc;
  }

  deleteDocument(uri: string): boolean {
    return this.documents.delete(uri);
  }

  renameDocument(uri: string, newDisplayName: string): string {
    const doc = this.documents.get(uri);
    if (!doc) throw new Error(`File not found at URI: ${uri}`);

    const parentUri = doc.parentUri;
    const newUri = parentUri ? `${parentUri}/${encodeURIComponent(newDisplayName)}` : uri;

    this.documents.delete(uri);
    doc.name = newDisplayName;
    doc.uri = newUri;
    doc.lastModified = Date.now();
    this.documents.set(newUri, doc);
    return newUri;
  }

  duplicateDocument(uri: string): InMemoryDocument {
    const doc = this.documents.get(uri);
    if (!doc) throw new Error(`File not found at URI: ${uri}`);

    const ext = doc.name.includes('.') ? doc.name.substring(doc.name.lastIndexOf('.')) : '';
    const base = doc.name.includes('.') ? doc.name.substring(0, doc.name.lastIndexOf('.')) : doc.name;
    const copyName = `${base} (Copy)${ext}`;

    return this.createDocument(doc.parentUri || uri, copyName, doc.mimeType, doc.content);
  }
}

export class MarkdownFileRepository {
  constructor(private dataSource: InMemoryStorageDataSource) {}

  persistDirectoryPermission(treeUri: string): boolean {
    return this.dataSource.takePersistableUriPermission(treeUri);
  }

  isDirectoryAccessible(treeUri: string): boolean {
    return this.dataSource.hasPersistedPermission(treeUri);
  }

  scanDirectoryTree(rootTreeUri: string): FileNode {
    if (!this.isDirectoryAccessible(rootTreeUri)) {
      throw new Error(`Permission denied: Persistent access to ${rootTreeUri} has not been granted.`);
    }

    const traverse = (parentUri: string, currentPath: string): FileNode => {
      const childrenDocs = this.dataSource.queryChildren(parentUri);
      const childNodes: FileNode[] = [];

      for (const doc of childrenDocs) {
        const itemPath = currentPath ? `${currentPath}/${doc.name}` : doc.name;
        if (doc.isDirectory) {
          const subDirNode = traverse(doc.uri, itemPath);
          // Keep directories if they contain matching markdown/text descendants
          if (subDirNode.children.length > 0) {
            childNodes.push(subDirNode);
          }
        } else {
          const extension = doc.name.includes('.') ? doc.name.split('.').pop()?.toLowerCase() : '';
          const isTargetFile = extension === 'md' || extension === 'txt' || doc.mimeType === 'text/markdown' || doc.mimeType === 'text/plain';
          if (isTargetFile) {
            childNodes.push(createFileNode({
              uri: doc.uri,
              name: doc.name,
              path: itemPath,
              isDirectory: false,
              mimeType: doc.mimeType,
              sizeBytes: doc.sizeBytes,
              lastModified: doc.lastModified,
            }));
          }
        }
      }

      // Sort: directories first, then alphabetical by name
      childNodes.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });

      const rootName = parentUri.split('/').pop() ? decodeURIComponent(parentUri.split('/').pop()!) : 'Workspace';
      return createFileNode({
        uri: parentUri,
        name: rootName,
        path: currentPath || rootName,
        isDirectory: true,
        children: childNodes,
      });
    };

    return traverse(rootTreeUri, '');
  }

  readFile(fileUri: string): string {
    return this.dataSource.readContent(fileUri);
  }

  writeFile(fileUri: string, content: string): void {
    this.dataSource.writeContent(fileUri, content);
  }

  createMarkdownFile(parentDirUri: string, fileName: string, initialContent = ''): FileNode {
    const doc = this.dataSource.createDocument(parentDirUri, fileName, 'text/markdown', initialContent);
    return createFileNode({
      uri: doc.uri,
      name: doc.name,
      path: doc.name,
      isDirectory: false,
      mimeType: doc.mimeType,
      sizeBytes: doc.sizeBytes,
      lastModified: doc.lastModified,
    });
  }

  renameFile(fileUri: string, newDisplayName: string): string {
    return this.dataSource.renameDocument(fileUri, newDisplayName);
  }

  duplicateFile(fileUri: string): FileNode {
    const copy = this.dataSource.duplicateDocument(fileUri);
    return createFileNode({
      uri: copy.uri,
      name: copy.name,
      path: copy.name,
      isDirectory: false,
      mimeType: copy.mimeType,
      sizeBytes: copy.sizeBytes,
      lastModified: copy.lastModified,
    });
  }

  deleteFile(fileUri: string): boolean {
    return this.dataSource.deleteDocument(fileUri);
  }
}
