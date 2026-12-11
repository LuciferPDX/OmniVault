export interface GraphInputNote {
  uri: string;
  name: string;
  content: string;
}

export interface GraphNode {
  id: string;
  kind: 'note' | 'tag';
  label: string;
  uri?: string;
  x: number;
  y: number;
  degree: number;
  outgoingCount: number;
  incomingCount: number;
  tags: string[];
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  kind: 'wikilink' | 'tag';
}

export interface KnowledgeGraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  backlinksByUri: Record<string, string[]>;
  outgoingByUri: Record<string, string[]>;
}

export function normalizeNoteTitle(nameOrTarget: string): string {
  return nameOrTarget.trim().replace(/\.md$/i, '').toLowerCase();
}

export function extractWikiLinks(content: string): string[] {
  const withoutFences = content.replace(/```[\s\S]*?```/g, '');
  const results = new Set<string>();
  const regex = /\[\[([^\]|#]+)(?:\|[^\]]+)?\]\]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(withoutFences)) !== null) {
    const target = match[1].trim();
    if (target) results.add(target);
  }
  return Array.from(results);
}

export function extractTags(content: string): string[] {
  const withoutFences = content.replace(/```[\s\S]*?```/g, '');
  const results = new Set<string>();
  const regex = /(?:^|[\s(])(#[a-zA-Z][a-zA-Z0-9_-]*)/gm;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(withoutFences)) !== null) {
    results.add(match[1].toLowerCase());
  }
  return Array.from(results);
}

export function buildKnowledgeGraph(
  notes: GraphInputNote[],
  options: { includeTags?: boolean; width?: number; height?: number } = {}
): KnowledgeGraphData {
  const includeTags = options.includeTags ?? true;
  const width = options.width ?? 900;
  const height = options.height ?? 580;
  const cx = width / 2;
  const cy = height / 2;

  const titleToUri = new Map<string, string>();
  const noteNodes: GraphNode[] = [];
  const backlinksByUri: Record<string, string[]> = {};
  const outgoingByUri: Record<string, string[]> = {};

  notes.forEach((note, idx) => {
    const cleanLabel = note.name.replace(/\.md$/i, '');
    titleToUri.set(normalizeNoteTitle(note.name), note.uri);
    backlinksByUri[note.uri] = [];
    outgoingByUri[note.uri] = [];

    const angle = (idx / Math.max(notes.length, 1)) * Math.PI * 2 - Math.PI / 4;
    const radiusX = width * 0.22;
    const radiusY = height * 0.23;
    noteNodes.push({
      id: note.uri,
      kind: 'note',
      label: cleanLabel,
      uri: note.uri,
      x: cx + Math.cos(angle) * radiusX,
      y: cy + Math.sin(angle) * radiusY,
      degree: 0,
      outgoingCount: 0,
      incomingCount: 0,
      tags: extractTags(note.content),
    });
  });

  const nodeMap = new Map<string, GraphNode>();
  noteNodes.forEach((n) => nodeMap.set(n.id, n));

  const edges: GraphEdge[] = [];
  const edgeKeys = new Set<string>();

  // Wiki-link edges between notes
  for (const note of notes) {
    const targets = extractWikiLinks(note.content);
    for (const rawTarget of targets) {
      const targetUri = titleToUri.get(normalizeNoteTitle(rawTarget));
      if (!targetUri || targetUri === note.uri) continue;

      const edgeKey = `link:${note.uri}->${targetUri}`;
      if (edgeKeys.has(edgeKey)) continue;
      edgeKeys.add(edgeKey);

      edges.push({
        id: edgeKey,
        source: note.uri,
        target: targetUri,
        kind: 'wikilink',
      });

      outgoingByUri[note.uri].push(targetUri);
      backlinksByUri[targetUri].push(note.uri);

      const sourceNode = nodeMap.get(note.uri);
      const targetNode = nodeMap.get(targetUri);
      if (sourceNode) {
        sourceNode.outgoingCount++;
        sourceNode.degree++;
      }
      if (targetNode) {
        targetNode.incomingCount++;
        targetNode.degree++;
      }
    }
  }

  // Optional tag nodes positioned on a wide outer ellipse
  const allNodes: GraphNode[] = [...noteNodes];
  if (includeTags) {
    const tagToNoteUris = new Map<string, string[]>();
    for (const node of noteNodes) {
      for (const tag of node.tags) {
        const list = tagToNoteUris.get(tag) ?? [];
        list.push(node.id);
        tagToNoteUris.set(tag, list);
      }
    }

    const sortedTags = Array.from(tagToNoteUris.keys()).sort();
    sortedTags.forEach((tag, idx) => {
      const linkedUris = tagToNoteUris.get(tag) ?? [];
      const angle = (idx / Math.max(sortedTags.length, 1)) * Math.PI * 2 - Math.PI / 2;
      const outerRadiusX = width * 0.42;
      const outerRadiusY = height * 0.41;
      const tagId = `tag:${tag}`;

      const tagNode: GraphNode = {
        id: tagId,
        kind: 'tag',
        label: tag,
        x: cx + Math.cos(angle) * outerRadiusX,
        y: cy + Math.sin(angle) * outerRadiusY,
        degree: linkedUris.length,
        outgoingCount: 0,
        incomingCount: linkedUris.length,
        tags: [],
      };

      allNodes.push(tagNode);
      nodeMap.set(tagId, tagNode);

      for (const noteUri of linkedUris) {
        const edgeId = `tag:${noteUri}->${tagId}`;
        edges.push({
          id: edgeId,
          source: noteUri,
          target: tagId,
          kind: 'tag',
        });
        const noteNode = nodeMap.get(noteUri);
        if (noteNode) noteNode.degree++;
      }
    });
  }

  // Deterministic lightweight force relaxation with generous label separation
  for (let step = 0; step < 36; step++) {
    const disp = new Map<string, { dx: number; dy: number }>();
    allNodes.forEach((n) => disp.set(n.id, { dx: 0, dy: 0 }));

    for (let i = 0; i < allNodes.length; i++) {
      for (let j = i + 1; j < allNodes.length; j++) {
        const a = allNodes[i];
        const b = allNodes[j];
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        const dist = Math.hypot(dx, dy) || 1;
        const minDist =
          a.kind === 'note' && b.kind === 'note'
            ? 235
            : a.kind === 'tag' && b.kind === 'tag'
            ? 105
            : 145;
        if (dist < minDist) {
          const force = (minDist - dist) * 0.16;
          dx = (dx / dist) * force;
          dy = (dy / dist) * force;
          disp.get(a.id)!.dx += dx;
          disp.get(a.id)!.dy += dy;
          disp.get(b.id)!.dx -= dx;
          disp.get(b.id)!.dy -= dy;
        }
      }
    }

    for (const edge of edges) {
      const a = nodeMap.get(edge.source);
      const b = nodeMap.get(edge.target);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ideal = edge.kind === 'wikilink' ? 245 : 175;
      const pull = (dist - ideal) * 0.015;
      const fx = (dx / dist) * pull;
      const fy = (dy / dist) * pull;
      disp.get(a.id)!.dx += fx;
      disp.get(a.id)!.dy += fy;
      disp.get(b.id)!.dx -= fx;
      disp.get(b.id)!.dy -= fy;
    }

    for (const n of allNodes) {
      const d = disp.get(n.id)!;
      n.x += d.dx + (cx - n.x) * 0.008;
      n.y += d.dy + (cy - n.y) * 0.008;
      n.x = Math.max(88, Math.min(width - 88, n.x));
      n.y = Math.max(54, Math.min(height - 54, n.y));
    }
  }

  return {
    nodes: allNodes,
    edges,
    backlinksByUri,
    outgoingByUri,
  };
}
