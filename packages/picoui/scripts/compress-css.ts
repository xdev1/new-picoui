import type { Plugin } from 'vite';

export { compressCss, compressCssPlugin, compressCssSources };

// The library's CSS is text in its code, so the minifier leaves it as it is. This build step takes the comments and the
// indentation out of it: of every template marked as CSS, by `/* css */` before it or the tag `css`.

// Stands for a `${…}` while the pieces of a template are handled as one text.
const GAP = '\0';

// What stays as it is (strings, an unquoted `url(…)`), else a comment or whitespace.
const commentPattern = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|url\([^"')]*\))|\/\*[\s\S]*?\*\//g;
const spacePattern = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|url\([^"')]*\))|\s*([{};])\s*|\s+/g;

/** A CSS text without its comments and its indentation; the pieces around the `${…}` of a template, one by one. */
function compressCss(pieces: readonly string[]): string[] {
  const withoutComments = pieces.join(GAP).replace(commentPattern, (match, kept: string | undefined) => {
    if (kept === undefined && match.includes(GAP)) {
      throw new Error(`A CSS comment has a \${…} in it: ${match.replaceAll(GAP, '${…}')}`);
    }

    return kept ?? ' ';
  });

  return withoutComments
    .replace(spacePattern, (_match, kept: string | undefined, sign: string | undefined) => kept ?? sign ?? ' ')
    .split(GAP);
}

type SyntaxNode = { type: string; start: number; end: number; [key: string]: unknown };
type TemplateNode = SyntaxNode & { quasis: readonly (SyntaxNode & { value: { raw: string } })[] };

const isNode = (value: unknown): value is SyntaxNode =>
  typeof value === 'object' && value !== null && typeof (value as SyntaxNode).type === 'string';

function cssTemplatesOf(node: SyntaxNode, code: string): TemplateNode[] {
  const isCss = (node.type === 'TemplateLiteral' && /\/\*\s*css\s*\*\/\s*$/.test(code.slice(0, node.start)))
    || (node.type === 'TaggedTemplateExpression' && (node['tag'] as { name?: string }).name === 'css');

  const own = isCss ? [(node.type === 'TemplateLiteral' ? node : node['quasi']) as TemplateNode] : [];
  const children = Object.values(node).flatMap((value) => Array.isArray(value) ? value : [value]).filter(isNode);

  return [...own, ...children.flatMap((child) => cssTemplatesOf(child, code))];
}

/** A module's source with the CSS of its marked templates compressed. `parse`: the syntax tree of it. */
function compressCssSources(code: string, parse: (code: string) => unknown): string {
  const edits = cssTemplatesOf(parse(code) as SyntaxNode, code).flatMap(({ quasis }) => {
    const pieces = compressCss(quasis.map(({ value }) => value.raw));

    return quasis.map(({ start, value }, index) => {
      // A piece's place may begin with its delimiter.
      const from = code.indexOf(value.raw, start);

      return { from, to: from + value.raw.length, text: pieces[index]! };
    });
  });

  // From the end, so the places before stay right.
  return edits
    .sort((a, b) => b.from - a.from)
    .reduce((result, { from, to, text }) => result.slice(0, from) + text + result.slice(to), code);
}

/** The build step, for the modules of `src/main`. */
function compressCssPlugin(): Plugin {
  return {
    name: 'compress-css',
    apply: 'build',
    enforce: 'pre',
    transform: {
      filter: { id: /\/src\/main\/.*\.tsx?$/, code: /css/ },
      handler(code, id) {
        const lang = id.endsWith('x') ? 'tsx' : 'ts';

        return { code: compressCssSources(code, (source) => this.parse(source, { lang })), map: null };
      },
    },
  };
}
