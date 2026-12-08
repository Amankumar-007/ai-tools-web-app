/**
 * Text comparison (diff) with the Myers algorithm: the smallest set of lines to delete and insert to turn the left
 * text into the right one. Changed lines that pair up are also compared word by word. Pure and synchronous; inputs are
 * capped by the caller so a huge paste cannot freeze the page.
 */

export type Op = 'equal' | 'delete' | 'insert';
export interface Edit<T> { op: Op; value: T }

/** Shortest edit script between two arrays (Myers 1986, O((N+M)·D)). */
export function diffSeq<T>(a: T[], b: T[], eq: (x: T, y: T) => boolean = (x, y) => x === y): Edit<T>[] {
  const n = a.length, m = b.length, max = n + m;
  const offset = max + 1;
  const v = new Int32Array(2 * max + 3);
  const trace: Int32Array[] = [];
  let found = false;
  for (let d = 0; d <= max && !found; d++) {
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1]) ? v[offset + k + 1] : v[offset + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && eq(a[x], b[y])) { x++; y++; }
      v[offset + k] = x;
      if (x >= n && y >= m) { found = true; break; }
    }
  }
  if (!found) return [];
  trace.push(v);
  // Walk the trace backwards to recover the edits.
  const edits: Edit<T>[] = [];
  let x = n, y = m;
  for (let d = trace.length - 2; d >= 0; d--) {
    const vd = trace[d];
    const k = x - y;
    const prevK = k === -d || (k !== d && vd[offset + k - 1] < vd[offset + k + 1]) ? k + 1 : k - 1;
    const prevX = d === 0 ? 0 : vd[offset + prevK];
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) { edits.push({ op: 'equal', value: a[x - 1] }); x--; y--; }
    if (d === 0) break;
    if (x === prevX) edits.push({ op: 'insert', value: b[y - 1] });
    else edits.push({ op: 'delete', value: a[x - 1] });
    x = prevX; y = prevY;
  }
  while (x > 0 && y > 0) { edits.push({ op: 'equal', value: a[x - 1] }); x--; y--; }
  return edits.reverse();
}

export interface DiffOptions { ignoreCase: boolean; ignoreWhitespace: boolean }

export interface LineRow {
  kind: 'same' | 'added' | 'removed' | 'changed';
  left?: { no: number; text: string };
  right?: { no: number; text: string };
  /** Word-level pieces for changed rows. */
  words?: Edit<string>[];
}

export interface DiffSummary { rows: LineRow[]; added: number; removed: number; changed: number; same: number }

const norm = (s: string, o: DiffOptions) => {
  let t = o.ignoreWhitespace ? s.replace(/\s+/g, ' ').trim() : s;
  if (o.ignoreCase) t = t.toLowerCase();
  return t;
};

/** Words and the spaces between them, so a word diff can be drawn back as the original text. */
export function tokenize(line: string): string[] {
  return line.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? [];
}

export function diffLines(left: string, right: string, opts: DiffOptions): DiffSummary {
  const a = left.replace(/\r\n?/g, '\n').split('\n');
  const b = right.replace(/\r\n?/g, '\n').split('\n');
  const edits = diffSeq(a.map((s, i) => ({ s, i })), b.map((s, i) => ({ s, i })), (x, y) => norm(x.s, opts) === norm(y.s, opts));
  const rows: LineRow[] = [];
  let i = 0;
  while (i < edits.length) {
    const e = edits[i];
    if (e.op === 'equal') { rows.push({ kind: 'same', left: { no: e.value.i + 1, text: e.value.s } }); i++; continue; }
    // Gather a block of deletes and inserts, then pair them up as changed lines.
    const dels: Array<{ s: string; i: number }> = []; const ins: Array<{ s: string; i: number }> = [];
    while (i < edits.length && edits[i].op !== 'equal') { (edits[i].op === 'delete' ? dels : ins).push(edits[i].value); i++; }
    const pairs = Math.min(dels.length, ins.length);
    for (let p = 0; p < pairs; p++) {
      const words = diffSeq(tokenize(dels[p].s), tokenize(ins[p].s), (x, y) => norm(x, opts) === norm(y, opts));
      rows.push({ kind: 'changed', left: { no: dels[p].i + 1, text: dels[p].s }, right: { no: ins[p].i + 1, text: ins[p].s }, words });
    }
    for (let p = pairs; p < dels.length; p++) rows.push({ kind: 'removed', left: { no: dels[p].i + 1, text: dels[p].s } });
    for (let p = pairs; p < ins.length; p++) rows.push({ kind: 'added', right: { no: ins[p].i + 1, text: ins[p].s } });
  }
  // "same" rows need the right-hand line number too.
  let rightNo = 0;
  for (const r of rows) {
    if (r.kind === 'same' || r.kind === 'changed' || r.kind === 'added') {
      rightNo = r.right ? r.right.no : rightNo + 1;
      if (r.kind === 'same' && r.left) r.right = { no: rightNo, text: b[rightNo - 1] ?? r.left.text };
    }
  }
  return {
    rows,
    added: rows.filter((r) => r.kind === 'added').length,
    removed: rows.filter((r) => r.kind === 'removed').length,
    changed: rows.filter((r) => r.kind === 'changed').length,
    same: rows.filter((r) => r.kind === 'same').length,
  };
}
