export { plainTextOf };

const blocks = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'PRE', 'UL', 'OL', 'BLOCKQUOTE']);

// A node's text: a line per break, a paragraph per block, a list's items marked, a quote's lines with `> `.
function textOf(node: Node): string {
  if (!(node instanceof Element)) {
    return node.textContent ?? '';
  }

  const inner = () => Array.from(node.childNodes, textOf).join('');

  switch (node.tagName) {
    case 'BR':
      return '\n';
    case 'HR':
      return '---\n\n';
    case 'LI': {
      const list = node.parentElement;
      const mark = list?.tagName === 'OL' ? `${Array.from(list.children).indexOf(node) + 1}. ` : '- ';

      return `${mark}${inner().trim().replaceAll('\n', '\n  ')}\n`;
    }
    case 'BLOCKQUOTE':
      return `${inner().trim().split('\n').map((line) => `> ${line}`.trimEnd()).join('\n')}\n\n`;
    case 'A': {
      const text = inner();
      const address = node.getAttribute('href') ?? '';

      return address === '' || address === text ? text : `${text} (${address})`;
    }
    default:
      return blocks.has(node.tagName) ? `${inner().trimEnd()}\n\n` : inner();
  }
}

/** A written message without its markup, for a reader that shows none; `''` for a message of nothing. */
function plainTextOf(html: string): string {
  const content = new DOMParser().parseFromString(html, 'text/html');

  return textOf(content.body).replace(/\n{3,}/g, '\n\n').trim();
}
