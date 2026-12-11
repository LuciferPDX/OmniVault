import test from 'node:test';
import assert from 'node:assert/strict';
import { buildKnowledgeGraph, extractTags, extractWikiLinks } from './graphBuilder';

test('extractWikiLinks ignores fenced code blocks and parses alias syntax', () => {
  const md = [
    'See [[Architecture Overview]] and [[Local-First Philosophy|Local First]].',
    '```md',
    '[[Ignored Link]]',
    '```',
  ].join('\n');

  const links = extractWikiLinks(md);
  assert.deepEqual(links.sort(), ['Architecture Overview', 'Local-First Philosophy']);
});

test('extractTags extracts lowercase tags outside code blocks', () => {
  const md = 'Intro #Markdown #Knowledge-Base\n```\n#not-a-tag\n```';
  assert.deepEqual(extractTags(md).sort(), ['#knowledge-base', '#markdown']);
});

test('buildKnowledgeGraph resolves bidirectional wiki-links and tag nodes', () => {
  const graph = buildKnowledgeGraph(
    [
      {
        uri: 'demo://a.md',
        name: 'Alpha.md',
        content: 'Links to [[Beta]] #core',
      },
      {
        uri: 'demo://b.md',
        name: 'Beta.md',
        content: 'Back to [[Alpha.md]] #core #extra',
      },
    ],
    { includeTags: true }
  );

  const noteNodes = graph.nodes.filter((n) => n.kind === 'note');
  const tagNodes = graph.nodes.filter((n) => n.kind === 'tag');
  assert.equal(noteNodes.length, 2);
  assert.equal(tagNodes.length, 2);

  assert.deepEqual(graph.outgoingByUri['demo://a.md'], ['demo://b.md']);
  assert.deepEqual(graph.backlinksByUri['demo://b.md'], ['demo://a.md']);
  assert.deepEqual(graph.backlinksByUri['demo://a.md'], ['demo://b.md']);

  const wikiEdges = graph.edges.filter((e) => e.kind === 'wikilink');
  assert.equal(wikiEdges.length, 2);
});
