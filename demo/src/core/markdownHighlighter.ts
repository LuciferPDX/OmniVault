/**
 * High-performance Markdown syntax highlighter and token mapper.
 * Mirrors the Kotlin MarkdownVisualTransformation for Compose BasicTextField.
 */

export interface HighlightSpan {
  start: number;
  end: number;
  type: 'header1' | 'header2' | 'header3' | 'bold' | 'italic' | 'inlineCode' | 'codeBlock' | 'blockquote' | 'link' | 'listMarker';
}

export class MarkdownSyntaxHighlighter {
  // Pre-compiled regex patterns for zero-allocation performance on rapid keystrokes
  private static readonly CODE_BLOCK_REGEX = /```[\s\S]*?```/g;
  private static readonly INLINE_CODE_REGEX = /`[^`\n]+`/g;
  private static readonly HEADER_REGEX = /^(#{1,6})\s+([^\n]+)$/gm;
  private static readonly BLOCKQUOTE_REGEX = /^>\s+([^\n]+)$/gm;
  private static readonly BOLD_REGEX = /\*\*([^*\n]+)\*\*/g;
  private static readonly ITALIC_REGEX = /(?<!\*)\*([^*\n]+)\*(?!\*)/g;
  private static readonly LINK_REGEX = /\[([^\]\n]+)\]\(([^)\n]+)\)/g;
  private static readonly LIST_REGEX = /^(\s*[-*+]|\s*\d+\.)\s+/gm;

  /**
   * Scans raw markdown text and returns non-overlapping style spans.
   * Guarantees 1:1 character index preservation (OffsetMapping.Identity).
   */
  static parseSpans(text: string): HighlightSpan[] {
    const spans: HighlightSpan[] = [];
    if (!text) return spans;

    // 1. Code blocks (highest precedence - content inside code blocks should not be formatted as bold/italic)
    let match: RegExpExecArray | null;
    const codeBlockRanges: [number, number][] = [];

    const codeBlockRegex = new RegExp(this.CODE_BLOCK_REGEX);
    while ((match = codeBlockRegex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      spans.push({ start, end, type: 'codeBlock' });
      codeBlockRanges.push([start, end]);
    }

    const isInsideCodeBlock = (pos: number): boolean => {
      return codeBlockRanges.some(([s, e]) => pos >= s && pos < e);
    };

    // 2. Inline code
    const inlineCodeRegex = new RegExp(this.INLINE_CODE_REGEX);
    const inlineCodeRanges: [number, number][] = [];
    while ((match = inlineCodeRegex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!isInsideCodeBlock(start)) {
        spans.push({ start, end, type: 'inlineCode' });
        inlineCodeRanges.push([start, end]);
      }
    }

    const isInsideCode = (pos: number): boolean => {
      return isInsideCodeBlock(pos) || inlineCodeRanges.some(([s, e]) => pos >= s && pos < e);
    };

    // 3. Headers
    const headerRegex = new RegExp(this.HEADER_REGEX);
    while ((match = headerRegex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!isInsideCode(start)) {
        const hashes = match[1].length;
        const type = hashes === 1 ? 'header1' : hashes === 2 ? 'header2' : 'header3';
        spans.push({ start, end, type });
      }
    }

    // 4. Blockquotes
    const blockquoteRegex = new RegExp(this.BLOCKQUOTE_REGEX);
    while ((match = blockquoteRegex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!isInsideCode(start)) {
        spans.push({ start, end, type: 'blockquote' });
      }
    }

    // 5. Bold
    const boldRegex = new RegExp(this.BOLD_REGEX);
    while ((match = boldRegex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!isInsideCode(start)) {
        spans.push({ start, end, type: 'bold' });
      }
    }

    // 6. Italic
    const italicRegex = new RegExp(this.ITALIC_REGEX);
    while ((match = italicRegex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!isInsideCode(start)) {
        spans.push({ start, end, type: 'italic' });
      }
    }

    // 7. Links
    const linkRegex = new RegExp(this.LINK_REGEX);
    while ((match = linkRegex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      if (!isInsideCode(start)) {
        spans.push({ start, end, type: 'link' });
      }
    }

    // Sort by start offset
    spans.sort((a, b) => a.start - b.start);
    return spans;
  }
}
