/**
 * In-Memory SQLite FTS5 Simulation Engine for OmniVault
 * Implements tokenization (unicode61), MATCH operator, BM25 ranking, and snippet() extraction.
 */

export interface SearchResult {
  fileUri: string;
  fileName: string;
  snippet: string;
  matchScore: number;
}

export interface IndexDoc {
  fileUri: string;
  fileName: string;
  rawBody: string;
  lastModified: number;
}

export class Fts5SearchEngine {
  private documents = new Map<string, IndexDoc>();

  upsert(doc: IndexDoc): void {
    this.documents.set(doc.fileUri, doc);
  }

  upsertAll(docs: IndexDoc[]): void {
    docs.forEach(d => this.upsert(d));
  }

  deleteByUri(fileUri: string): void {
    this.documents.delete(fileUri);
  }

  pruneDeletedFiles(activeUris: Set<string>): number {
    let pruned = 0;
    for (const uri of Array.from(this.documents.keys())) {
      if (!activeUris.has(uri)) {
        this.documents.delete(uri);
        pruned++;
      }
    }
    return pruned;
  }

  getIndexedCount(): number {
    return this.documents.size;
  }

  getDocument(fileUri: string): IndexDoc | undefined {
    return this.documents.get(fileUri);
  }

  /**
   * Simulates SQLite FTS5 MATCH with BM25-like scoring and snippet() generation
   */
  search(rawQuery: string): SearchResult[] {
    const cleanQuery = rawQuery.trim().toLowerCase();
    if (!cleanQuery) return [];

    const queryTokens = cleanQuery.split(/\s+/).filter(t => t.length > 0);
    if (queryTokens.length === 0) return [];

    const results: SearchResult[] = [];

    for (const doc of this.documents.values()) {
      const bodyLower = doc.rawBody.toLowerCase();
      const nameLower = doc.fileName.toLowerCase();

      // Check if all or any query tokens match
      let score = 0;
      let matchedAny = false;
      let matchPositions: number[] = [];

      for (const token of queryTokens) {
        let tokenOccurrences = 0;
        // Check filename matches (higher weight)
        if (nameLower.includes(token)) {
          score += 25;
          matchedAny = true;
        }

        // Check body occurrences
        let pos = bodyLower.indexOf(token);
        while (pos !== -1) {
          tokenOccurrences++;
          matchPositions.push(pos);
          pos = bodyLower.indexOf(token, pos + token.length);
        }

        if (tokenOccurrences > 0) {
          matchedAny = true;
          score += tokenOccurrences * 5;
        }
      }

      if (matchedAny) {
        // Generate snippet around the first matched position
        const snippet = this.generateSnippet(doc.rawBody, queryTokens);
        results.push({
          fileUri: doc.fileUri,
          fileName: doc.fileName,
          snippet,
          matchScore: score,
        });
      }
    }

    // Sort by BM25 relevance score descending
    results.sort((a, b) => b.matchScore - a.matchScore);
    return results;
  }

  private generateSnippet(body: string, tokens: string[], maxLen = 140): string {
    const bodyLower = body.toLowerCase();
    let bestPos = -1;

    for (const token of tokens) {
      const idx = bodyLower.indexOf(token);
      if (idx !== -1 && (bestPos === -1 || idx < bestPos)) {
        bestPos = idx;
      }
    }

    if (bestPos === -1) {
      return body.slice(0, maxLen) + (body.length > maxLen ? '...' : '');
    }

    const start = Math.max(0, bestPos - 30);
    const end = Math.min(body.length, bestPos + maxLen - 30);
    let snippet = body.substring(start, end).trim();

    if (start > 0) snippet = '...' + snippet;
    if (end < body.length) snippet = snippet + '...';

    // Highlight tokens with <mark> tags like SQLite snippet() does
    let highlighted = snippet;
    for (const token of tokens) {
      const regex = new RegExp(`(${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      highlighted = highlighted.replace(regex, '<mark class="bg-indigo-500/30 text-indigo-300 font-semibold px-0.5 rounded">$1</mark>');
    }

    return highlighted;
  }
}
