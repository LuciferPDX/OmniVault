import test from 'node:test';
import assert from 'node:assert/strict';
import { MarkdownSyntaxHighlighter } from './markdownHighlighter';

test('MarkdownSyntaxHighlighter - parses headers and blockquotes', () => {
  const text = `# Top Header\n\n## Sub Header\n\n> Important desktop quote`;
  const spans = MarkdownSyntaxHighlighter.parseSpans(text);

  const h1 = spans.find(s => s.type === 'header1');
  assert.ok(h1);
  assert.equal(text.substring(h1!.start, h1!.end), '# Top Header');

  const h2 = spans.find(s => s.type === 'header2');
  assert.ok(h2);
  assert.equal(text.substring(h2!.start, h2!.end), '## Sub Header');

  const quote = spans.find(s => s.type === 'blockquote');
  assert.ok(quote);
  assert.equal(text.substring(quote!.start, quote!.end), '> Important desktop quote');
});

test('MarkdownSyntaxHighlighter - parses inline code and code blocks while ignoring internal tokens', () => {
  const text = "Use `val x = 42` here.\n\n```kotlin\nval title = \"# Not a header\"\nval bold = \"**Not bold**\"\n```";
  const spans = MarkdownSyntaxHighlighter.parseSpans(text);

  const inline = spans.find(s => s.type === 'inlineCode');
  assert.ok(inline);
  assert.equal(text.substring(inline!.start, inline!.end), '`val x = 42`');

  const codeBlock = spans.find(s => s.type === 'codeBlock');
  assert.ok(codeBlock);
  assert.ok(text.substring(codeBlock!.start, codeBlock!.end).startsWith('```kotlin'));

  // Tokens inside code block should not be tagged as header or bold
  const headers = spans.filter(s => s.type === 'header1');
  assert.equal(headers.length, 0);

  const bolds = spans.filter(s => s.type === 'bold');
  assert.equal(bolds.length, 0);
});

test('MarkdownSyntaxHighlighter - parses bold, italic, and links correctly', () => {
  const text = "This is **bold text** and this is *italic text* and [Link](https://android.com)";
  const spans = MarkdownSyntaxHighlighter.parseSpans(text);

  const bold = spans.find(s => s.type === 'bold');
  assert.ok(bold);
  assert.equal(text.substring(bold!.start, bold!.end), '**bold text**');

  const italic = spans.find(s => s.type === 'italic');
  assert.ok(italic);
  assert.equal(text.substring(italic!.start, italic!.end), '*italic text*');

  const link = spans.find(s => s.type === 'link');
  assert.ok(link);
  assert.equal(text.substring(link!.start, link!.end), '[Link](https://android.com)');
});
