export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'code'; value: string }
  | { type: 'wikilink'; target: string; label: string }
  | { type: 'tag'; tag: string };

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; tokens: InlineToken[]; lineIndex: number }
  | { type: 'paragraph'; tokens: InlineToken[]; lineIndex: number }
  | { type: 'blockquote'; tokens: InlineToken[]; lineIndex: number }
  | { type: 'code'; language: string; code: string; lineIndex: number }
  | {
      type: 'checklist';
      items: Array<{ checked: boolean; tokens: InlineToken[]; lineIndex: number }>;
    }
  | {
      type: 'list';
      ordered: boolean;
      items: Array<{ tokens: InlineToken[]; lineIndex: number }>;
    }
  | {
      type: 'table';
      headers: InlineToken[][];
      rows: InlineToken[][][];
      lineIndex: number;
    }
  | { type: 'hr'; lineIndex: number };

const INLINE_REGEX =
  /(\[\[([^\]]+)\]\])|(`([^`]+)`)|(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|((?:^|[\s(])(#[a-zA-Z][a-zA-Z0-9_-]*))/g;

export function parseInlineTokens(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  INLINE_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = INLINE_REGEX.exec(text)) !== null) {
    const matchStart = match.index;

    // Handle leading whitespace before a #tag so we keep spacing intact
    if (match[9] && match[10]) {
      const fullTagMatch = match[9];
      const tagText = match[10];
      const prefixLen = fullTagMatch.length - tagText.length;
      const textEnd = matchStart + prefixLen;
      if (textEnd > lastIndex) {
        tokens.push({ type: 'text', value: text.slice(lastIndex, textEnd) });
      }
      tokens.push({ type: 'tag', tag: tagText });
      lastIndex = matchStart + fullTagMatch.length;
      continue;
    }

    if (matchStart > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, matchStart) });
    }

    if (match[1] && match[2]) {
      const raw = match[2].trim();
      const [targetPart, aliasPart] = raw.split('|');
      const target = (targetPart || raw).trim();
      const label = (aliasPart || target).trim();
      tokens.push({ type: 'wikilink', target, label });
    } else if (match[3] && match[4] !== undefined) {
      tokens.push({ type: 'code', value: match[4] });
    } else if (match[5] && match[6] !== undefined) {
      tokens.push({ type: 'bold', value: match[6] });
    } else if (match[7] && match[8] !== undefined) {
      tokens.push({ type: 'italic', value: match[8] });
    }

    lastIndex = matchStart + match[0].length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

export function toggleChecklistLine(markdown: string, lineIndex: number): string {
  const lines = markdown.split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return markdown;
  const line = lines[lineIndex];
  const checkedMatch = line.match(/^(\s*[-*]\s+)\[([ xX])\](.*)$/);
  if (!checkedMatch) return markdown;
  const nextMark = checkedMatch[2].toLowerCase() === 'x' ? ' ' : 'x';
  lines[lineIndex] = `${checkedMatch[1]}[${nextMark}]${checkedMatch[3]}`;
  return lines.join('\n');
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const startLine = i;
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++; // consume closing fence
      blocks.push({
        type: 'code',
        language,
        code: codeLines.join('\n'),
        lineIndex: startLine,
      });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr', lineIndex: i });
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4;
      blocks.push({
        type: 'heading',
        level,
        tokens: parseInlineTokens(headingMatch[2]),
        lineIndex: i,
      });
      i++;
      continue;
    }

    // Blockquote (consecutive > lines)
    if (trimmed.startsWith('>')) {
      const startLine = i;
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({
        type: 'blockquote',
        tokens: parseInlineTokens(quoteLines.join(' ')),
        lineIndex: startLine,
      });
      continue;
    }

    // Markdown table (header | separator | rows)
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(lines[i + 1].trim())
    ) {
      const startLine = i;
      const headers = splitTableRow(lines[i]).map((cell) => parseInlineTokens(cell));
      i += 2; // skip header and separator
      const rows: InlineToken[][][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(splitTableRow(lines[i]).map((cell) => parseInlineTokens(cell)));
        i++;
      }
      blocks.push({ type: 'table', headers, rows, lineIndex: startLine });
      continue;
    }

    // Checklist items (- [ ] / - [x])
    if (/^\s*[-*]\s+\[[ xX]\]\s+/.test(rawLine)) {
      const items: Array<{ checked: boolean; tokens: InlineToken[]; lineIndex: number }> = [];
      while (i < lines.length) {
        const checkMatch = lines[i].match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/);
        if (!checkMatch) break;
        items.push({
          checked: checkMatch[1].toLowerCase() === 'x',
          tokens: parseInlineTokens(checkMatch[2]),
          lineIndex: i,
        });
        i++;
      }
      blocks.push({ type: 'checklist', items });
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(rawLine)) {
      const items: Array<{ tokens: InlineToken[]; lineIndex: number }> = [];
      while (i < lines.length) {
        const listMatch = lines[i].match(/^\s*[-*+]\s+(.*)$/);
        if (!listMatch || /^\s*[-*]\s+\[[ xX]\]\s+/.test(lines[i])) break;
        items.push({ tokens: parseInlineTokens(listMatch[1]), lineIndex: i });
        i++;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(rawLine)) {
      const items: Array<{ tokens: InlineToken[]; lineIndex: number }> = [];
      while (i < lines.length) {
        const listMatch = lines[i].match(/^\s*\d+\.\s+(.*)$/);
        if (!listMatch) break;
        items.push({ tokens: parseInlineTokens(listMatch[1]), lineIndex: i });
        i++;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Paragraph
    const startLine = i;
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('>') &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length === 0 && i < lines.length) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push({
      type: 'paragraph',
      tokens: parseInlineTokens(paraLines.join(' ')),
      lineIndex: startLine,
    });
  }

  return blocks;
}
