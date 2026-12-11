/**
 * Markdown to Semantic HTML Converter with Embedded Print & Desktop Stylesheet
 * Mirrors the Kotlin MarkdownHtmlExporter for PDF & HTML generation.
 */

export class MarkdownHtmlExporter {
  /**
   * Converts raw Markdown text into a self-contained, print-ready HTML document.
   */
  static toHtml(markdown: string, title = 'Untitled Document'): string {
    const bodyHtml = this.parseMarkdownToHtml(markdown);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.escapeHtml(title)}</title>
  <style>
    :root {
      --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
      --bg-color: #ffffff;
      --text-color: #1e293b;
      --heading-color: #0f172a;
      --code-bg: #f1f5f9;
      --code-border: #e2e8f0;
      --border-color: #cbd5e1;
      --accent-color: #4f46e5;
      --quote-bg: #f8fafc;
      --quote-border: #6366f1;
    }

    @media (prefers-color-scheme: dark) {
      :root {
        --bg-color: #0b0f19;
        --text-color: #cbd5e1;
        --heading-color: #f8fafc;
        --code-bg: #0f172a;
        --code-border: #1e293b;
        --border-color: #334155;
        --accent-color: #818cf8;
        --quote-bg: #111827;
        --quote-border: #4f46e5;
      }
    }

    body {
      font-family: var(--font-sans);
      color: var(--text-color);
      background-color: var(--bg-color);
      line-height: 1.65;
      margin: 0;
      padding: 2.5rem;
    }

    .container {
      max-width: 860px;
      margin: 0 auto;
    }

    h1, h2, h3, h4, h5, h6 {
      color: var(--heading-color);
      font-weight: 700;
      margin-top: 1.75em;
      margin-bottom: 0.5em;
      line-height: 1.25;
    }

    h1 { font-size: 2.2rem; border-bottom: 1px solid var(--border-color); padding-bottom: 0.3em; }
    h2 { font-size: 1.6rem; border-bottom: 1px solid var(--border-color); padding-bottom: 0.2em; }
    h3 { font-size: 1.25rem; }

    p { margin-top: 0; margin-bottom: 1em; }

    a { color: var(--accent-color); text-decoration: underline; }

    blockquote {
      margin: 1.25em 0;
      padding: 0.75em 1.25em;
      border-left: 4px solid var(--quote-border);
      background-color: var(--quote-bg);
      font-style: italic;
    }

    code {
      font-family: var(--font-mono);
      font-size: 0.9em;
      background-color: var(--code-bg);
      padding: 0.2em 0.4em;
      border-radius: 4px;
      border: 1px solid var(--code-border);
    }

    pre {
      background-color: var(--code-bg);
      border: 1px solid var(--code-border);
      border-radius: 6px;
      padding: 1rem;
      overflow-x: auto;
      font-size: 0.875rem;
      line-height: 1.5;
    }

    pre code {
      background-color: transparent;
      padding: 0;
      border: none;
    }

    hr {
      border: none;
      border-top: 1px solid var(--border-color);
      margin: 2rem 0;
    }

    ul, ol { padding-left: 1.5rem; margin-bottom: 1rem; }
    li { margin-bottom: 0.25rem; }

    /* Print & PDF Export Optimizations */
    @media print {
      body {
        background-color: #ffffff !important;
        color: #000000 !important;
        padding: 0 !important;
        font-size: 11pt;
      }
      .container { max-width: 100% !important; margin: 0 !important; }
      pre, blockquote { page-break-inside: avoid; }
      h1, h2, h3 { page-break-after: avoid; }
      a { color: #000000 !important; text-decoration: none; }
    }
  </style>
</head>
<body>
  <div class="container">
    ${bodyHtml}
  </div>
</body>
</html>`;
  }

  private static parseMarkdownToHtml(markdown: string): string {
    const lines = markdown.split('\n');
    const output: string[] = [];
    let insideCodeBlock = false;
    let codeBlockBuffer: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (line.startsWith('```')) {
        if (insideCodeBlock) {
          output.push(`<pre><code>${this.escapeHtml(codeBlockBuffer.join('\n'))}</code></pre>`);
          codeBlockBuffer = [];
          insideCodeBlock = false;
        } else {
          insideCodeBlock = true;
          codeBlockBuffer = [];
        }
        continue;
      }

      if (insideCodeBlock) {
        codeBlockBuffer.push(line);
        continue;
      }

      if (line.startsWith('# ')) {
        output.push(`<h1>${this.formatInline(line.substring(2))}</h1>`);
      } else if (line.startsWith('## ')) {
        output.push(`<h2>${this.formatInline(line.substring(3))}</h2>`);
      } else if (line.startsWith('### ')) {
        output.push(`<h3>${this.formatInline(line.substring(4))}</h3>`);
      } else if (line.startsWith('> ')) {
        output.push(`<blockquote><p>${this.formatInline(line.substring(2))}</p></blockquote>`);
      } else if (line.trim() === '---') {
        output.push('<hr>');
      } else if (line.startsWith('- [x] ')) {
        output.push(`<p>☑ <s>${this.formatInline(line.substring(6))}</s></p>`);
      } else if (line.startsWith('- [ ] ')) {
        output.push(`<p>☐ ${this.formatInline(line.substring(6))}</p>`);
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        output.push(`<ul><li>${this.formatInline(line.substring(2))}</li></ul>`);
      } else if (line.trim().length > 0) {
        output.push(`<p>${this.formatInline(line)}</p>`);
      }
    }

    if (insideCodeBlock) {
      output.push(`<pre><code>${this.escapeHtml(codeBlockBuffer.join('\n'))}</code></pre>`);
    }

    return output.join('\n');
  }

  private static formatInline(text: string): string {
    let res = this.escapeHtml(text);
    // Inline code
    res = res.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Bold
    res = res.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    // Italic
    res = res.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>');
    // Links
    res = res.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    return res;
  }

  private static escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
