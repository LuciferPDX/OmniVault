import test from 'node:test';
import assert from 'node:assert/strict';
import { MarkdownHtmlExporter } from './htmlExporter';

test('MarkdownHtmlExporter - generates valid HTML with headings and print styles', () => {
  const md = `# Document Title\n\nThis is a paragraph with **bold** and *italic*.\n\n> A thoughtful blockquote\n\n---`;
  const html = MarkdownHtmlExporter.toHtml(md, 'Test Document');

  assert.ok(html.includes('<!DOCTYPE html>'));
  assert.ok(html.includes('<title>Test Document</title>'));
  assert.ok(html.includes('@media print'));
  assert.ok(html.includes('<h1>Document Title</h1>'));
  assert.ok(html.includes('<strong>bold</strong>'));
  assert.ok(html.includes('<em>italic</em>'));
  assert.ok(html.includes('<blockquote><p>A thoughtful blockquote</p></blockquote>'));
  assert.ok(html.includes('<hr>'));
});

test('MarkdownHtmlExporter - handles code blocks and escapes special HTML entities', () => {
  const md = "```kotlin\nval x = 10 < 20 && 5 > 2\n```\n\nInline `code & symbols`";
  const html = MarkdownHtmlExporter.toHtml(md, 'Code Test');

  assert.ok(html.includes('<pre><code>val x = 10 &lt; 20 &amp;&amp; 5 &gt; 2</code></pre>'));
  assert.ok(html.includes('<code>code &amp; symbols</code>'));
});
