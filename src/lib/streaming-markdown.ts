/** Helpers to show Markdown that is still being written, without its raw symbols (`**`, `|`, `#`) showing through. */

const FENCE = /^ {0,3}(`{3,}|~{3,})/;

/** Tracks code fences line by line. Returns the open fence's marker after each line, or ''. */
function fenceAfter(line: string, open: string): string {
  const mark = FENCE.exec(line)?.[1];
  if (!mark) return open;
  if (!open) return mark;
  return mark[0] === open[0] && mark.length >= open.length && /^\s*[`~]+\s*$/.test(line) ? '' : open;
}

/** Closes or holds back the unfinished Markdown at the end of the text, so it never shows as plain symbols. */
export function settleMarkdown(text: string): string {
  const lines = text.split('\n');
  let open = '';
  for (const line of lines) open = fenceAfter(line, open);
  if (open) {
    // A code block being written renders as code already. Hold back a closing fence that is only half there.
    if (/^\s*(`{1,2}|~{1,2})$/.test(lines[lines.length - 1])) lines.pop();
    return lines.join('\n');
  }

  // A table header waits for the line under it, also right after its own line break.
  if (lines.length > 1 && !lines[lines.length - 1].trim() && /^\s*\|/.test(lines[lines.length - 2]) && !/^\s*\|/.test(lines[lines.length - 3] ?? '')) {
    return lines.slice(0, -2).join('\n');
  }
  const last = lines[lines.length - 1];
  // Symbols that only start something: a heading, bullet, number, rule or fence without its words yet.
  if (/^\s*(#{1,6}|[-*+_]{1,3}|\d{1,3}[.)]?|>+|`{1,3}\w*|~{1,3})\s*$/.test(last) || /^\s*([-*+>]|\d{1,3}[.)])\s+[*~`_]{1,3}$/.test(last)) return lines.slice(0, -1).join('\n');

  if (/^\s*\|/.test(last)) {
    let start = lines.length - 1;
    while (start > 0 && /^\s*\|/.test(lines[start - 1])) start -= 1;
    const rows = lines.length - start;
    // A table appears once its header and separator are complete, then row by row, with the row being written included.
    const separatorDone = rows > 2 || (rows === 2 && /^\s*\|(\s*:?-+:?\s*\|)+\s*$/.test(last) && last.split('|').length === lines[start].split('|').length);
    if (!separatorDone) return lines.slice(0, start).join('\n');
  }

  lines[lines.length - 1] = closeInline(last);
  return lines.join('\n');
}

/** Finishes bold, italics, inline code and links on the line being written. */
function closeInline(line: string): string {
  // A link whose address is still arriving shows as its text.
  let out = line.replace(/!?\[([^\]]*)\]\([^)]*$/, '$1').replace(/!?\[([^\]]*)\]?$/, '$1');
  const start = /^\s*(?:[-*+]\s+|>\s*)*/.exec(out)![0].length;
  const open: string[] = [];
  for (let i = start; i < out.length; ) {
    if (out[i] === '`') {
      const end = out.indexOf('`', i + 1);
      if (end === -1) { out = i === out.length - 1 ? out.slice(0, i) : `${out}\``; break; }
      i = end + 1;
      continue;
    }
    const run = /^(\*{1,3}|~~)/.exec(out.slice(i))?.[0];
    if (!run) { i += 1; continue; }
    const before = i > start ? out[i - 1] : ' ';
    const after = out[i + run.length];
    const atEnd = after === undefined;
    if (open.at(-1) === run && /\S/.test(before)) open.pop();
    else if (atEnd && /\S/.test(before) && open.at(-1)?.startsWith(run)) {
      out += open.pop()!.slice(run.length); // a closing mark that is half there
      break;
    } else if (atEnd) {
      if (/\s/.test(before) || i === start || !/\w/.test(before)) out = out.slice(0, i); // has only just opened
      break;
    } else if (/\S/.test(after)) open.push(run);
    i += run.length;
  }
  const tail = /\s*$/.exec(out)![0];
  return out.slice(0, out.length - tail.length) + open.reverse().join('') + tail;
}

/**
 * Splits Markdown at blank lines between top-level blocks. Lists stay whole (a blank line inside a list does not end it),
 * as does everything inside a code fence.
 */
export function splitBlocks(text: string): string[] {
  const blocks: string[] = [];
  let current: string[] = [];
  let open = '';
  let blank = false;
  const isListLine = (line: string) => /^\s*([-*+]|\d{1,9}[.)])\s/.test(line);
  for (const line of text.split('\n')) {
    const continuesList = current.length > 0 && isListLine(current[0]) && (isListLine(line) || /^\s+\S/.test(line));
    if (!open && blank && line.trim() && current.length && !continuesList) { blocks.push(current.join('\n')); current = []; }
    open = fenceAfter(line, open);
    blank = !line.trim();
    if (current.length || !blank) current.push(line);
  }
  if (current.length) blocks.push(current.join('\n'));
  return blocks;
}
