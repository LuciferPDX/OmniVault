import test from 'node:test';
import assert from 'node:assert/strict';
import { parseInlineTokens, parseMarkdownBlocks, toggleChecklistLine } from './markdownParser';

test('parseInlineTokens extracts wiki-links, tags, bold, italic, and inline code', () => {
  const tokens = parseInlineTokens(
    'Read **OmniVault** via [[Architecture Overview]] with `FTS5` and #markdown #demo'
  );

  assert.ok(tokens.some((t) => t.type === 'bold' && t.value === 'OmniVault'));
  assert.ok(
    tokens.some(
      (t) =>
        t.type === 'wikilink' &&
        t.target === 'Architecture Overview' &&
        t.label === 'Architecture Overview'
    )
  );
  assert.ok(tokens.some((t) => t.type === 'code' && t.value === 'FTS5'));
  assert.ok(tokens.some((t) => t.type === 'tag' && t.tag === '#markdown'));
  assert.ok(tokens.some((t) => t.type === 'tag' && t.tag === '#demo'));
});

test('parseMarkdownBlocks parses headings, checklists, code fences, and tables', () => {
  const md = [
    '# Title',
    '',
    '- [x] Done item',
    '- [ ] Open item',
    '',
    '```ts',
    'const x = 1;',
    '```',
    '',
    '| Col A | Col B |',
    '| --- | --- |',
    '| 1 | 2 |',
  ].join('\n');

  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'checklist');
  if (blocks[1].type === 'checklist') {
    assert.equal(blocks[1].items.length, 2);
    assert.equal(blocks[1].items[0].checked, true);
    assert.equal(blocks[1].items[1].checked, false);
  }
  assert.equal(blocks[2].type, 'code');
  assert.equal(blocks[3].type, 'table');
});

test('toggleChecklistLine flips checkbox state on exact line without mutating other lines', () => {
  const md = '# Tasks\n- [ ] First\n- [x] Second';
  const toggled1 = toggleChecklistLine(md, 1);
  assert.equal(toggled1, '# Tasks\n- [x] First\n- [x] Second');

  const toggled2 = toggleChecklistLine(toggled1, 2);
  assert.equal(toggled2, '# Tasks\n- [x] First\n- [ ] Second');
});

test('parseMarkdownBlocks handles lines beginning with #tags without looping', () => {
  const md = '# Heading\n\nBody text\n\n#welcome #demo #markdown';
  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks.length, 3);
  assert.equal(blocks[2].type, 'paragraph');
  if (blocks[2].type === 'paragraph') {
    assert.ok(blocks[2].tokens.some((t) => t.type === 'tag' && t.tag === '#welcome'));
  }
});
