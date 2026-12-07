/** Minimal Atlassian Document Format helpers. */

export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return '\n';
  if (node.type === 'mention') return node.attrs?.text || '';
  const inner = (node.content || []).map(adfToText).join(node.type === 'doc' ? '\n' : '');
  return ['paragraph', 'heading', 'listItem', 'codeBlock'].includes(node.type) ? `${inner}\n` : inner;
}

export const doc = (...content) => ({ type: 'doc', version: 1, content });
export const p = (...parts) => ({ type: 'paragraph', content: parts.map((x) => (typeof x === 'string' ? text(x) : x)).filter((x) => x.text !== '') });
export const text = (t, marks) => (marks ? { type: 'text', text: t, marks } : { type: 'text', text: t });
export const strong = (t) => text(t, [{ type: 'strong' }]);
export const code = (t) => text(t, [{ type: 'code' }]);
export const heading = (level, t) => ({ type: 'heading', attrs: { level }, content: [text(t)] });

export function table(headerRow, rows) {
  const cell = (type) => (value) => ({ type, content: [p(String(value ?? ''))] });
  return {
    type: 'table',
    attrs: { isNumberColumnEnabled: false, layout: 'default' },
    content: [
      { type: 'tableRow', content: headerRow.map(cell('tableHeader')) },
      ...rows.map((r) => ({ type: 'tableRow', content: r.map(cell('tableCell')) })),
    ],
  };
}
