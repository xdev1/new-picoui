// The explorer's pages written in Markdown (`src/explorer/**/*.md`, a file per component: its text and its examples in every
// stack), made into modules (`npm run examples`), into `.generated/examples/`: `pages.ts` (every page: its text as
// HTML and its examples), a `.tsx` file per React example and a `.setup.ts` file per script of an example's markup,
// which the explorer runs and `tsc` checks, and a `.vue` file per Vue example and per further component of it, which the
// explorer runs (`tsc` does not read them). A page's overview (`<page>.overview.md`) is text and live demos of the custom
// elements: its HTML and their markup in `pages.ts` too, a `.setup.ts` file per script of a demo. The Markdown is
// rendered here (`marked`), the sources highlighted (Shiki), never in the browser.
// The same of every package beside this one that has pages for the explorer (`explorer-pages.ts`), into the package's own
// `.generated/examples/`: its examples resolve and are checked with its dependencies.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, posix, relative } from 'node:path';
import type { Token, Tokens } from 'marked';
import { Marked } from 'marked';
import { createHighlighter } from 'shiki';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import type { Node } from 'typescript/ast';
import { SyntaxKind } from 'typescript/ast';
import { API, SymbolFlags } from 'typescript/sync';

export type { ParsedBlock, ParsedExample, ParsedOverview, ParsedOverviewDemo, TextBlock, ViewBlock };
export {
  apiDeclarationsModule,
  apiFileOf,
  apiLinksOf,
  apiPreviewsModule,
  decisionsHtml,
  decisionsModule,
  docsMarkdown,
  exampleModule,
  highlight,
  pagePackagesOf,
  pagesModule,
  parseOverview,
  parsePage,
  previewOf,
  scriptModule,
  specFilesModule,
  specNoteOf,
  textSourcesModule,
  textSourcesOf,
  vueModule,
  writeExamples,
};

const SOURCE_FOLDER = 'src/explorer';
const OUTPUT_FOLDER = '.generated/examples';
// What a package beside this one names its pages in (`src/explorer/explorer-pages.ts` finds it).
const PAGES_FILE = 'explorer-pages.ts';
// The components' decisions: an `about.md` in a component's folder, shown by the explorer on the component's page.
// The folders that have them, the most specific first: a component's of the API (`api/elements/tabs/`, its key
// `tabs`), the dialogs' and the toasts' (`api/dialogs/`), an internal part's (`components/shared/menu/`).
const DECISIONS_FOLDERS: readonly string[] = ['src/main/api/elements', 'src/main/api', 'src/main/components'];
const DECISIONS_FILE = 'about.md';
// The end of the name of a page's overview: `date-picker.overview.md` is the overview of the page `date-picker`.
const OVERVIEW_SUFFIX = '.overview';

// The pages of the docs (`docs/`) that the explorer's home shows too, by the id of their overview: one text for
// the documentation site and the explorer.
// The masters of the texts, each with the prefix its keys have in the namespace `ui`: the package's, and the date
// picker core's own.
const textMasters: readonly { file: string; prefix: string }[] = [
  { file: 'src/main/texts/en.ts', prefix: '' },
  { file: 'src/main/components/shared/date-picker/texts/en.ts', prefix: 'datePicker' },
];

const docsOverviews: Readonly<Record<string, string>> = { testing: 'docs/testing.mdx' };

/** A `##` heading: it starts a view of the page, which has all blocks up to the next one. */
type ViewBlock = {
  readonly kind: 'view';
  /** Unique on its page: the heading as a segment of the hash (`with-icon`). */
  readonly id: string;
  readonly label: string;
};

/** A piece of the text. */
type TextBlock = {
  readonly kind: 'text';
  readonly html: string;
};

type ParsedExample = {
  readonly kind: 'example';
  /** Unique on its page: its view's (`badges`, a second one `badges--2`). */
  readonly id: string;
  /** The custom elements' markup; left out for an example of the components only (React, Vue). */
  readonly html?: string;
  /** The markup's script. */
  readonly ts?: string;
  /** The React example; left out for one of the custom elements only. */
  readonly tsx?: string;
  /** The Vue example (a single-file component); there is one exactly when there is a React one. */
  readonly vue?: string;
  /** The further components of the Vue example, by the names of their files (`person-fields.vue`). */
  readonly vueFiles?: Readonly<Record<string, string>>;
};

type ExampleSources = Pick<ParsedExample, 'html' | 'ts' | 'tsx' | 'vue' | 'vueFiles'>;

type ParsedBlock = ViewBlock | TextBlock | ParsedExample;

/** A live demo of an overview: the custom elements' markup, and its script. */
type ParsedOverviewDemo = {
  readonly html: string;
  readonly ts?: string;
};

/** A page's overview: its text as HTML, with an empty place (`data-demo`, its index) per live demo. */
type ParsedOverview = {
  readonly html: string;
  readonly demos: readonly ParsedOverviewDemo[];
};

const highlighter = await createHighlighter({
  themes: ['github-light', 'github-dark'],
  langs: ['html', 'ts', 'tsx', 'vue'],
  // Not the default engine: its WebAssembly does not load in the tests' jsdom.
  engine: createJavaScriptRegexEngine(),
});

// A code block of a text, with the explorer's copy button (`src/explorer/code-block.ts`).
const snippetOf = (text: string, lang: string): string =>
  `<ui-code-block><pre class="example-page__snippet"><code>${highlight(text, lang)}</code></pre></ui-code-block>\n`;

const marked = new Marked({
  renderer: {
    code({ text, lang = '' }) {
      return snippetOf(text, lang);
    },
    // This package's heading (the explorer registers it), its level the Markdown's.
    heading({ tokens, depth }) {
      const className = depth === 1 ? 'example-page__title' : 'example-page__heading';

      return `<ui-heading level="${depth}" class="${className}">${this.parser.parseInline(tokens)}</ui-heading>\n`;
    },
  },
});

// A component's decisions: a text below a page's own headings, so each heading is a level lower than in its file (the
// file's title a section of the page).
const decisionsMarked = new Marked({
  renderer: {
    code({ text, lang = '' }) {
      return snippetOf(text, lang);
    },
    heading({ tokens, depth }) {
      const level = Math.min(depth + 1, 6);
      const className = depth === 1 ? ' class="example-page__heading"' : '';

      return `<ui-heading level="${level}"${className}>${this.parser.parseInline(tokens)}</ui-heading>\n`;
    },
  },
});

// --- A source ---

/**
 * A source as the HTML of a `<code>`: its text unchanged, its tokens in colors for the light and the dark scheme
 * (`light-dark()`). A language that is not loaded above has no colors.
 */
function highlight(code: string, language: string, marks: readonly SourceMark[] = []): string {
  const html = highlighter.codeToHtml(code, {
    lang: highlighter.getLoadedLanguages().includes(language) ? language : 'text',
    themes: { light: 'github-light', dark: 'github-dark' },
    defaultColor: 'light-dark()',
    decorations: marks.map(({ start, end, href, declaration }) =>
      href === undefined
        ? { start, end, properties: { 'data-declaration': declaration } }
        : { start, end, tagName: 'a', properties: { href, class: 'explorer__api-link' } }
    ),
  });

  // Without Shiki's own `<pre>`: the page's has the background and the font.
  return html.replace(/^<pre[^>]*><code>/, '').replace(/<\/code><\/pre>$/, '');
}

// --- A page ---

// A code block that is an example (```html example): its language, its source, whether the markup or the components have
// no counterpart (```tsx example only), and the file of a further component (```vue example person-fields.vue).
type ExampleCode = {
  language: string;
  code: string;
  only: boolean;
  file?: string;
};

// `undefined` for any other block.
function exampleCode(token: Token | undefined): ExampleCode | undefined {
  if (token?.type !== 'code') {
    return undefined;
  }

  const { lang = '', text } = token as Tokens.Code;
  const [language = '', mark, extra = ''] = lang.split(/\s+/);

  return mark === 'example'
    ? { language, code: text, only: extra === 'only', ...(extra.endsWith('.vue') ? { file: extra } : {}) }
    : undefined;
}

// The example that begins at a block, and how many blocks it has; `undefined` when they do not fit together.
function exampleAt(tokens: readonly Token[], index: number): { sources: ExampleSources; length: number } | undefined {
  const blocks: ExampleCode[] = [];

  // Right after each other: the markup, its script, the React example, then the Vue one after its further components.
  for (const language of ['html', 'ts', 'tsx']) {
    const block = exampleCode(tokens[index + blocks.length]);

    if (block?.language === language) {
      blocks.push(block);
    }
  }

  const vueFiles: Record<string, string> = {};
  let length = blocks.length;
  let vue = exampleCode(tokens[index + length]);

  while (vue?.language === 'vue' && vue.file !== undefined) {
    vueFiles[vue.file] = vue.code;
    vue = exampleCode(tokens[index + ++length]);
  }

  const codeOf = (language: string) => blocks.find((block) => block.language === language)?.code;
  const html = codeOf('html');
  const ts = codeOf('ts');
  // The formatter ends a JSX expression with a semicolon.
  const tsx = codeOf('tsx')?.trimEnd().replace(/>;$/, '>');
  const only = blocks.some((block) => block.only);
  const complete = html !== undefined && tsx !== undefined;
  const hasVue = tsx !== undefined && vue?.language === 'vue';
  // React alone (```tsx example only without a `vue` block): what only the React entry has.
  const reactOnly = only && html === undefined && tsx !== undefined && !hasVue && Object.keys(vueFiles).length === 0;

  // The markup or the components are missing exactly when the example says so, a script has its markup, and React and
  // Vue have the same examples, except one of React only.
  if (
    blocks.length === 0
    || only === complete
    || (ts !== undefined && html === undefined)
    || ((tsx !== undefined) !== (vue?.language === 'vue') && !reactOnly)
  ) {
    return undefined;
  }

  return {
    sources: {
      ...(html === undefined ? {} : { html }),
      ...(ts === undefined ? {} : { ts }),
      ...(tsx === undefined ? {} : { tsx }),
      ...(hasVue && vue !== undefined ? { vue: vue.code } : {}),
      ...(Object.keys(vueFiles).length === 0 ? {} : { vueFiles }),
    },
    length: hasVue ? length + 1 : length,
  };
}

function slugOf(text: string): string {
  return text.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-').replaceAll(/^-|-$/g, '');
}

/**
 * The blocks of a page: an example is an `html example` block, where the markup needs a script a `ts example` block,
 * a `tsx example` and a `vue example` block (before it one per further component: `vue example person-fields.vue`), one
 * right after the other; marked `only`, it is the markup without React and Vue, or those two without the markup (React
 * alone without a `vue` block);
 * everything between two examples is one text; a `##` heading starts a view. An example without one of its stacks and a second view of the same name throw; `file` is named in the message.
 */
function parsePage(markdown: string, file: string): ParsedBlock[] {
  const tokens = marked.lexer(markdown).filter((token) => token.type !== 'space');
  const blocks: ParsedBlock[] = [];
  const counts = new Map<string, number>();
  let text: Token[] = [];
  // Before the first view.
  let view = 'page--start';

  const endText = (): void => {
    if (text.length > 0) {
      blocks.push({ kind: 'text', html: marked.parser(text) });
      text = [];
    }
  };

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]!;

    if (exampleCode(token) === undefined) {
      if (token.type === 'heading' && (token as Tokens.Heading).depth === 2) {
        const label = (token as Tokens.Heading).text;

        endText();
        view = slugOf(label);

        if (blocks.some((block) => block.kind === 'view' && block.id === view)) {
          throw new Error(`${file}: there is another view "${view}".`);
        }

        blocks.push({ kind: 'view', id: view, label });
      }

      text.push(token);
      continue;
    }

    const example = exampleAt(tokens, index);

    if (example === undefined) {
      throw new Error(
        `${file}, "${view}": an example is an "html example" block, optionally a "ts example" one, a "tsx example" one `
          + 'and a "vue example" one, right after each other; without the markup, or only with it, its first block is '
          + 'marked "only" ("tsx example only").',
      );
    }

    const count = (counts.get(view) ?? 0) + 1;

    counts.set(view, count);
    endText();

    blocks.push({ kind: 'example', id: count === 1 ? view : `${view}--${count}`, ...example.sources });
    index += example.length - 1;
  }

  endText();

  return blocks;
}

// The source of a code block marked `live` in an overview (```html live), of that language, and whether it is shown too
// (```ts live shown); `undefined` for any other block.
function liveCode(token: Token | undefined, language: string): { code: string; shown: boolean } | undefined {
  if (token?.type !== 'code') {
    return undefined;
  }

  const { lang = '', text } = token as Tokens.Code;
  const [blockLanguage, mark, extra] = lang.split(/\s+/);

  return mark === 'live' && blockLanguage === language ? { code: text, shown: extra === 'shown' } : undefined;
}

/**
 * A page's overview: its text, its headings and code blocks as a page's, and its live demos, each an "html live" block
 * with an optional "ts live" one right after it (the markup's script, as an example's), which runs in a frame at its
 * place and shows no source, but a script marked "ts live shown", below its demo. An example in it, or a script without
 * markup, throws; `file` is named in the message.
 */
/**
 * A page of the docs as an overview's Markdown: its front matter's `title` as the heading, then its text. Only a
 * page of plain Markdown: one with an import or a component (the documentation site's, which the explorer does not
 * have) throws; `file` is named in the message.
 */
function docsMarkdown(mdx: string, file: string): string {
  const parts = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(mdx);
  const title = /^title:\s*(.+)$/m.exec(parts?.[1] ?? '')?.[1]?.trim();
  const text = parts?.[2] ?? '';

  if (title === undefined || title === '') {
    throw new Error(`${file}: a page of the docs has a front matter with its title.`);
  }

  // What is not in a code block: there an import or a tag is only shown.
  const outsideCode = marked.lexer(text)
    .filter((token) => token.type !== 'code')
    .map((token) => token.raw.replaceAll(/`[^`\n]*`/g, ''))
    .join('');

  if (/^(import|export)\s/m.test(outsideCode) || /<[A-Z][\w.]*[\s/>]/.test(outsideCode)) {
    throw new Error(`${file}: the explorer shows this page too, so it is plain Markdown: no imports, no components.`);
  }

  return `# ${title}\n\n${text.trimStart()}`;
}

function parseOverview(markdown: string, file: string): ParsedOverview {
  const tokens = marked.lexer(markdown).filter((token) => token.type !== 'space');
  const demos: ParsedOverviewDemo[] = [];
  const text: Token[] = [];

  if (tokens.some((token) => exampleCode(token) !== undefined)) {
    throw new Error(`${file}: an overview has no examples, they are the page's.`);
  }

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]!;
    const html = liveCode(token, 'html');

    if (html === undefined) {
      if (liveCode(token, 'ts') !== undefined) {
        throw new Error(`${file}: a "ts live" block comes right after its "html live" block.`);
      }

      text.push(token);
      continue;
    }

    const ts = liveCode(tokens[index + 1], 'ts');
    const place = `<div class="example-page__example"><div class="example-page__preview" data-demo="${demos.length}">`
      + '</div></div>\n';

    text.push({ type: 'html', raw: place, text: place, block: true, pre: false });
    demos.push({ html: html.code, ...(ts === undefined ? {} : { ts: ts.code }) });

    if (ts?.shown === true) {
      text.push({ ...tokens[index + 1]!, lang: 'ts' } as Tokens.Code);
    }

    index += ts === undefined ? 0 : 1;
  }

  return { html: marked.parser(text), demos };
}

// The module of the script of an overview's demo, in its page's folder.
function demoFileOf(page: string, index: number): string {
  return join(page, `overview.demo-${index + 1}.setup.ts`);
}

// --- The modules ---

// A source's imports and the rest. A relative import is one beside the page's file (`folder`: the way there from the
// module's folder).
function splitImports(source: string, folder: string): { imports: string; body: string } {
  const imports = /^(?:import\s[^;]*;\s*)*/.exec(source)?.[0] ?? '';

  return {
    imports: moveImports(imports, (path) => posix.join(folder, path)),
    body: source.slice(imports.length),
  };
}

// A source with each path of a relative import replaced.
function moveImports(source: string, pathOf: (path: string) => string): string {
  return source.replaceAll(
    /((?:from|import)\s+')(\.\.?\/[^']*)'/g,
    (_match, start: string, path: string) => `${start}${pathOf(path)}'`,
  );
}

// The way from the folder of a page's modules to the one of its file
// (`src/explorer/components/tree-view/tree-view.md`).
function sourceFolderOf(file: string): string {
  return posix.join(posix.relative(`${OUTPUT_FOLDER}/page`, '.'), posix.dirname(file));
}

// The module of the examples' types, from a folder of modules; `explorer`: the way from the package of the pages to the
// explorer's.
function typesPathOf(folder: string, explorer: string): string {
  return posix.join(posix.relative(folder, '.'), explorer, `${SOURCE_FOLDER}/example-block.js`);
}

/** The module of the script of an example's markup, which exports it as `setup`, a function of its `document`. */
function scriptModule(ts: string, file: string, explorer = '.'): string {
  const { imports, body } = splitImports(ts, sourceFolderOf(file));
  // A script that only defines the app's elements needs no place (`tsc` reports an unused parameter).
  const place = /\bdocument\b/.test(body) ? 'document' : '_document';

  return [
    `// From ${file}, by \`npm run examples\`.`,
    `import type { ExampleDocument } from '${typesPathOf(`${OUTPUT_FOLDER}/page`, explorer)}';`,
    `${imports.trimEnd()}\n`,
    'export { setup };\n',
    `function setup(${place}: ExampleDocument): void {\n${body}\n}\n`,
  ].join('\n');
}

/**
 * The module of a React example, which exports it as `Example`. Its source: its imports, then either one JSX
 * expression, which becomes the component's result, or a `function Example()`. Anything else throws.
 */
function exampleModule(tsx: string, file: string): string {
  const { imports, body } = splitImports(tsx, sourceFolderOf(file));
  const head = `// From ${file}, by \`npm run examples\`.\n${imports}`;

  if (body.startsWith('<')) {
    return `${head}export { Example };\n\nfunction Example() {\n  return (\n${body}\n  );\n}\n`;
  }

  if (/^function Example\(/m.test(body)) {
    return `${head}export { Example };\n\n${body}\n`;
  }

  throw new Error(`${file}: a "tsx example" is, after its imports, one JSX expression or a "function Example()".`);
}

/**
 * The module of a Vue example, or of a further component of it: as it is, only its relative imports moved. One of a
 * further component (`files`, by their names) is the file beside it, named after the example (`vueFileOf`).
 */
function vueModule(vue: string, file: string, id: string, files: Readonly<Record<string, string>> = {}): string {
  const folder = sourceFolderOf(file);

  const moved = moveImports(vue, (path) => {
    const name = posix.basename(path);

    return path === `./${name}` && files[name] !== undefined ? `./${vueFileOf(id, name)}` : posix.join(folder, path);
  });

  return `${moved}\n`;
}

// The file of a further component of a Vue example.
function vueFileOf(id: string, name: string): string {
  return `${id}.${name}`;
}

// An example of one stack: its source as it is, and highlighted; before it, each with its name, its further files.
function codeFields(code: string, language: string, files: Readonly<Record<string, string>> = {}): string {
  const sources = [...Object.entries(files).map(([name, source]) => `<!-- ${name} -->\n${source}`), code];

  return `code: ${JSON.stringify(code)}, highlighted: ${
    JSON.stringify(sources.map((source) => highlight(source, language)))
  }`;
}

/**
 * The module of all pages (`examplePages`): their texts and sources as strings (the sources also highlighted), the React
 * and the Vue examples imported; and of their overviews (`pageOverviews`: the HTML and the demos of each, by its page).
 */
function pagesModule(
  pages: Readonly<Record<string, readonly ParsedBlock[]>>,
  overviews: Readonly<Record<string, ParsedOverview>> = {},
  explorer = '.',
): string {
  const imports: string[] = [];
  let count = 0;

  const entries = Object.entries(pages).map(([page, blocks]) => {
    const lines = blocks.map((block) => {
      if (block.kind === 'view') {
        return `    { kind: 'view', id: ${JSON.stringify(block.id)}, label: ${JSON.stringify(block.label)} },`;
      }

      if (block.kind === 'text') {
        return `    { kind: 'text', html: ${JSON.stringify(block.html)} },`;
      }

      const number = ++count;
      const stacks: string[] = [];

      if (block.html !== undefined) {
        const sources = [highlight(block.html, 'html')];
        let script = '';

        if (block.ts !== undefined) {
          imports.push(`import { setup as setup${number} } from './${page}/${block.id}.setup.js';`);
          sources.push(highlight(block.ts, 'ts'));
          script = `, script: { code: ${JSON.stringify(block.ts)}, setup: setup${number} }`;
        }

        stacks.push(
          `vanilla: { html: ${JSON.stringify(block.html)}${script}, highlighted: ${JSON.stringify(sources)} }`,
        );
      }

      if (block.tsx !== undefined) {
        imports.push(`import { Example as Example${number} } from './${page}/${block.id}.js';`);
        stacks.push(`react: { ${codeFields(block.tsx, 'tsx')}, component: Example${number} }`);
      }

      if (block.vue !== undefined) {
        imports.push(`import VueExample${number} from './${page}/${block.id}.vue';`);
        stacks.push(`vue: { ${codeFields(block.vue, 'vue', block.vueFiles)}, component: VueExample${number} }`);
      }

      return `    { kind: 'example', ${stacks.join(', ')} },`;
    });

    return [`  ${JSON.stringify(page)}: [`, ...lines, '  ],'].join('\n');
  });

  const overviewEntries = Object.entries(overviews).map(([page, { html, demos }]) => {
    const lines = demos.map((demo, index) => {
      if (demo.ts === undefined) {
        return `    { html: ${JSON.stringify(demo.html)} },`;
      }

      const number = ++count;

      imports.push(`import { setup as setup${number} } from './${page}/overview.demo-${index + 1}.setup.js';`);

      return `    { html: ${JSON.stringify(demo.html)}, setup: setup${number} },`;
    });

    return [`  ${JSON.stringify(page)}: { html: ${JSON.stringify(html)}, demos: [`, ...lines, '  ] },'].join('\n');
  });

  return [
    '// The explorer\'s pages written in Markdown, by `npm run examples`.',
    `import type { ExamplePages, PageOverviews } from '${typesPathOf(OUTPUT_FOLDER, explorer)}';`,
    ...imports,
    '',
    'export { examplePages, pageOverviews };',
    '',
    'const examplePages: ExamplePages = {',
    ...entries,
    '};',
    '',
    'const pageOverviews: PageOverviews = {',
    ...overviewEntries,
    '};',
    '',
  ].join('\n');
}

// --- The decisions ---

/** The key of a component's decisions, by the folder of its `about.md`: `tabs`, `shared/menu`; `.` for none. */
function decisionsKeyOf(file: string): string {
  const folder = DECISIONS_FOLDERS.find((each) => file.startsWith(`${each}/`));

  return folder === undefined ? '.' : dirname(file.slice(folder.length + 1));
}

/** A component's decisions (its `about.md`) as HTML: its title a section's heading, the others a level lower. */
function decisionsHtml(markdown: string): string {
  return decisionsMarked.parse(markdown, { async: false });
}

// The files of notes in the package's folder, by their names, before the components' (`about.md`); `CLAUDE.md` only
// includes them.
const generalNoteFiles: readonly string[] = ['AGENTS.md', 'CONVENTIONS.md'];

// The ids of the package's own files of notes, by their names.
const generalNoteIds: Readonly<Record<string, string>> = { 'AGENTS.md': 'package', 'CONVENTIONS.md': 'conventions' };

// The list's headings of the package's own files of notes and of the internal parts' (`src/main/components/shared`).
const GENERAL_GROUP = 'General';
const INTERNAL_GROUP = 'Internal';
const INTERNAL_FOLDER = 'src/main/components/shared';

/**
 * A file of notes as a file of the specs (`SpecFile`): `file` is its path in the package. Its id: `package` and
 * `conventions` for the package's own files, an internal part's `internal/menu/about`, else the API's
 * (`elements/badge/about`). Its title is its first heading, its HTML the rest. `undefined`: no file of notes.
 */
function specNoteOf(markdown: string, file: string): SpecFile | undefined {
  const title = /^# (.+)$/m.exec(markdown)?.[1] ?? file;
  const html = marked.parse(markdown.replace(/^# .+\n+/m, ''), { async: false });
  const name = posix.basename(file);
  const lines = linesOf(markdown);

  if (generalNoteIds[file] !== undefined) {
    return { id: generalNoteIds[file], group: GENERAL_GROUP, name, file, lines, kind: 'notes', title, html };
  }

  if (file.startsWith(`${INTERNAL_FOLDER}/`)) {
    const folder = posix.dirname(file.slice(INTERNAL_FOLDER.length + 1));

    return {
      id: `internal/${folder}/about`,
      group: INTERNAL_GROUP,
      folder,
      name,
      file,
      lines,
      kind: 'notes',
      title,
      html,
    };
  }

  const place = apiPlaceOf(file);

  return place === undefined ? undefined : { ...place, name, file, lines, kind: 'notes', title, html };
}

/**
 * The module of the components' decisions (`componentDecisions`), by their folders (`shared/menu`): of each its file
 * (the path in the package) and its HTML.
 */
function decisionsModule(decisions: Readonly<Record<string, { file: string; html: string }>>): string {
  const entries = Object.entries(decisions).map(([folder, { file, html }]) =>
    `  ${JSON.stringify(folder)}: { file: ${JSON.stringify(file)}, html: ${JSON.stringify(html)} },`
  );

  return [
    '// The components\' decisions (their `about.md`), by `npm run examples`.',
    'export { componentDecisions };',
    '',
    'const componentDecisions: Readonly<Record<string, { file: string; html: string }>> = {',
    ...entries,
    '};',
    '',
  ].join('\n');
}

// --- The specs: the files of notes and the API's files ---

// The folders of the API's files in the package, each a heading of the explorer's list (its folders below it: its
// files' own folders, `data-table/`), in this order.
const apiRoots: readonly string[] = ['src/main/api', 'src/main/react/api', 'src/main/vue/api'];

// The first segment of the API's files' ids, by their folders: a file has the first folder that has it (the
// elements' declarations are not among the types).
const apiFolders: readonly { readonly folder: string; readonly id: string }[] = [
  { folder: 'src/main/api/elements', id: 'elements' },
  { folder: 'src/main/api/common', id: 'types' },
  { folder: 'src/main/api', id: 'types' },
  { folder: 'src/main/react/api', id: 'react' },
  { folder: 'src/main/vue/api', id: 'vue' },
];

/**
 * A file of the specs (the home's module "Specs"): its id (the segments of the hash, `elements/badge/badge-element`),
 * its place in the list (its heading: the folder of the API it is in, "General" or "Internal"; its folder below that
 * one, if any), its name, its path in the package, its number of lines (without empty ones at its end), and its
 * kind: `notes` (with its title, its Markdown as HTML) or `source` (the HTML of a `<code>`).
 */
type SpecFile = {
  readonly id: string;
  readonly group: string;
  readonly folder?: string;
  readonly name: string;
  readonly file: string;
  readonly lines: number;
  readonly kind: 'notes' | 'source';
  readonly title?: string;
  readonly html: string;
};

/** The number of lines of a file's text, without empty ones at its end. */
function linesOf(text: string): number {
  return text.trimEnd().split('\n').length;
}

/**
 * A place in a source (its offsets, as a string counts them): a name that refers to a declaration of the API, with
 * the hash of that declaration (`href`), or the name of a declaration, which such a hash scrolls to.
 */
type SourceMark =
  & { readonly start: number; readonly end: number }
  & (
    | { readonly href: string; readonly declaration?: undefined }
    | { readonly href?: undefined; readonly declaration: string }
  );

/** The places of the API's files (`apiLinksOf`): per file the marks of its source, and every declaration's files. */
type ApiLinks = {
  readonly marks: ReadonlyMap<string, readonly SourceMark[]>;
  /** Per name of a declaration the ids of the files that declare it (`TableColumn`: the main entry's, React's). */
  readonly declarations: Readonly<Record<string, readonly string[]>>;
  /** Per declaration (its file's id and its name, `elements/badge/badge-element/BadgeTone`) its preview's source (`previewOf`). */
  readonly previews: Readonly<Record<string, string>>;
};

// The most lines of a declaration's preview: its TSDoc and its start, enough to see what it is.
const PREVIEW_LINES = 16;

// Where a statement's code starts in `text`, from `start` (its full start): past the spaces and comments before it.
function codeStartOf(text: string, start: number): number {
  let index = start;

  for (;;) {
    const rest = text.slice(index);
    const skipped = /^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)/.exec(rest)?.[0].length ?? 0;

    if (skipped === 0) {
      return index;
    }

    index += skipped;
  }
}

/**
 * A declaration's preview: its TSDoc (the last `/** … *\/` right before it) and its code, at most `PREVIEW_LINES`
 * lines, then `…`. `start` and `end`: the statement's full start (with what is before it) and its end.
 */
function previewOf(text: string, start: number, end: number): string {
  const code = codeStartOf(text, start);
  const before = text.slice(start, code);
  const doc = /\/\*\*[\s\S]*?\*\/\s*$/.exec(before);
  const source = text.slice(doc === null ? code : start + doc.index, end);
  const lines = source.split('\n');

  return lines.length > PREVIEW_LINES ? [...lines.slice(0, PREVIEW_LINES), '…'].join('\n') : source;
}

/**
 * The id of a file in the API's folders (`elements/badge/badge-element`, `elements/badge/about`); `undefined`: in
 * none of them.
 */
function apiIdOf(file: string): string | undefined {
  const place = apiFolders.find(({ folder }) => file.startsWith(`${folder}/`));

  return place === undefined
    ? undefined
    : `${place.id}/${file.slice(place.folder.length + 1).replace(/\.(ts|md)$/, '')}`;
}

/** A file's id and its place in the list, in the API's folders; `undefined`: in none of them. */
function apiPlaceOf(file: string): { id: string; group: string; folder?: string } | undefined {
  const root = apiRoots.find((folder) => file.startsWith(`${folder}/`));
  const id = apiIdOf(file);

  if (root === undefined || id === undefined) {
    return undefined;
  }

  const folder = posix.dirname(file.slice(root.length + 1));

  return { id, group: root, ...(folder === '.' ? {} : { folder }) };
}

/** The hash of a declaration in a file of the API: `#home/specs/types/menu/MenuEntry`. */
function apiHrefOf(id: string, name: string): string {
  return `#home/specs/${id}/${name}`;
}

// The kinds of a declaration with a name of its own at the top of a module.
const declarationKinds: ReadonlySet<SyntaxKind> = new Set([
  SyntaxKind.InterfaceDeclaration,
  SyntaxKind.TypeAliasDeclaration,
  SyntaxKind.ClassDeclaration,
  SyntaxKind.EnumDeclaration,
  SyntaxKind.FunctionDeclaration,
  SyntaxKind.ModuleDeclaration,
  SyntaxKind.VariableDeclaration,
]);

// The name of a declaration at the top of its module (a variable's through its statement); `undefined` for any other
// node (a member, a parameter, a declaration in `declare global`).
function topLevelName(node: Node): Node | undefined {
  if (!declarationKinds.has(node.kind)) {
    return undefined;
  }

  const statement = node.kind === SyntaxKind.VariableDeclaration ? node.parent?.parent : node;

  if (statement?.parent?.kind !== SyntaxKind.SourceFile) {
    return undefined;
  }

  const name = (node as Node & { name?: Node }).name;

  return name?.kind === SyntaxKind.Identifier ? name : undefined;
}

function textOf(node: Node): string {
  return (node as Node & { text: string }).text;
}

/**
 * The places of the API's files, read with the compiler's API (the program of the files, with the options of the
 * tsconfig `configFile`; `root` is the package's folder, `files` the paths in it): a name that refers to a
 * declaration at the top of one of the files (through its imports too) links to it; a declaration's name is its
 * anchor (the first one of a name, in a file with overloads).
 */
function apiLinksOf(root: string, configFile: string, files: readonly string[]): ApiLinks {
  using api = new API();
  using program = api.createProgram(files.map((file) => join(root, file)), api.parseConfigFile(configFile).options);

  const project = program.getProject();
  const checker = project.checker;
  const ids = new Map(files.map((file) => [join(root, file), apiIdOf(file)]));
  const marks = new Map<string, SourceMark[]>();
  const declarations: Record<string, string[]> = {};
  const previews: Record<string, string> = {};

  for (const file of files) {
    const path = join(root, file);
    const id = ids.get(path);
    const source = program.getSourceFile(path);

    if (id === undefined || source === undefined) {
      continue;
    }

    const text = readFileSync(path, 'utf8');
    const names: Node[] = [];
    const visit = (node: Node): void => {
      if (node.kind === SyntaxKind.Identifier) {
        names.push(node);
      }

      node.forEachChild(visit);
    };

    (source as unknown as Node).forEachChild(visit);

    const fileMarks: SourceMark[] = [];
    const anchors = new Set<string>();
    const symbols = checker.getSymbolAtLocation(names);

    names.forEach((name, index) => {
      const end = name.end;
      const start = end - textOf(name).length;

      // The compiler's offsets, as a string counts them: else no mark would be at its name.
      if (text.slice(start, end) !== textOf(name)) {
        throw new Error(`${file}: the compiler's place of "${textOf(name)}" is not in the source.`);
      }

      const own = name.parent === undefined ? undefined : topLevelName(name.parent);

      if (own === name) {
        if (!anchors.has(textOf(name))) {
          const declaration = name.parent!;
          const statement = declaration.kind === SyntaxKind.VariableDeclaration
            ? declaration.parent!.parent!
            : declaration;

          anchors.add(textOf(name));
          fileMarks.push({ start, end, declaration: textOf(name) });
          (declarations[textOf(name)] ??= []).push(id);
          previews[`${id}/${textOf(name)}`] = previewOf(text, statement.pos, statement.end);
        }

        return;
      }

      const symbol = symbols[index];
      const target = symbol === undefined || (symbol.flags & SymbolFlags.Alias) === 0
        ? symbol
        : checker.getAliasedSymbol(symbol);
      const declaration = (target?.declarations ?? []).map((each) => each.resolve(project)).find((each) =>
        each !== undefined && topLevelName(each) !== undefined
      );
      const targetName = declaration === undefined ? undefined : topLevelName(declaration);
      const targetId = declaration === undefined ? undefined : ids.get(declaration.getSourceFile().fileName);

      if (targetName !== undefined && targetId !== undefined) {
        fileMarks.push({ start, end, href: apiHrefOf(targetId, textOf(targetName)) });
      }
    });

    marks.set(file, fileMarks);
  }

  return { marks, declarations, previews };
}

/** A file of the API with its `source`; `file` is its path in the package. `undefined`: in none of the API's folders. */
function apiFileOf(source: string, file: string, marks: readonly SourceMark[] = []): SpecFile | undefined {
  const place = apiPlaceOf(file);

  if (place === undefined) {
    return undefined;
  }

  // Without the line break at its end, which would show as an empty last line.
  const code = source.trimEnd();

  return {
    ...place,
    name: posix.basename(file),
    file,
    lines: linesOf(code),
    kind: 'source',
    html: highlight(code, 'ts', marks.filter(({ end }) => end <= code.length)),
  };
}

/** The module of the specs' files (`specFiles`), in the order given. */
function specFilesModule(files: readonly SpecFile[]): string {
  return [
    '// The specs: the files of notes and the API\'s files (`src/main/api/`, the wrappers\' `api/`), by `npm run examples`.',
    'export { specFiles };',
    '',
    'const specFiles: readonly {',
    '  id: string;',
    '  group: string;',
    '  folder?: string;',
    '  name: string;',
    '  file: string;',
    '  lines: number;',
    '  kind: \'notes\' | \'source\';',
    '  title?: string;',
    '  html: string;',
    '}[] = [',
    ...files.map((file) => `  ${JSON.stringify(file)},`),
    '];',
    '',
  ].join('\n');
}

/** The module of the API's declarations (`apiDeclarations`: per name the ids of the files that declare it). */
function apiDeclarationsModule(declarations: Readonly<Record<string, readonly string[]>>): string {
  return [
    '// The declarations of the API\'s files (`spec-files.ts`): per name the ids of its files, by `npm run examples`.',
    'export { apiDeclarations };',
    '',
    'const apiDeclarations: Readonly<Record<string, readonly string[]>> = {',
    ...Object.keys(declarations).sort().map((name) =>
      `  ${JSON.stringify(name)}: ${JSON.stringify(declarations[name])},`
    ),
    '};',
    '',
  ].join('\n');
}

/** The module of the declarations' previews (`apiPreviews`: per declaration its highlighted source). */
function apiPreviewsModule(previews: Readonly<Record<string, string>>): string {
  return [
    '// The previews of the API\'s declarations (`spec-files.ts`), per declaration, by `npm run examples`.',
    'export { apiPreviews };',
    '',
    'const apiPreviews: Readonly<Record<string, string>> = {',
    ...Object.keys(previews).sort().map((key) =>
      `  ${JSON.stringify(key)}: ${JSON.stringify(highlight(previews[key]!, 'ts'))},`
    ),
    '};',
    '',
  ].join('\n');
}

// --- The texts ---

/**
 * The texts of a master (`const en = { … }`): per key the source of its function, as it is written there, without
 * the comments between the entries. With a `prefix` the keys are those of the namespace (`navNextMonth` with
 * `datePicker`: `datePickerNavNextMonth`).
 */
function textSourcesOf(source: string, prefix = ''): Record<string, string> {
  const lines = source.split('\n');
  const start = lines.findIndex((line) => line.startsWith('const en = {'));
  const end = lines.findIndex((line, index) => index > start && line.startsWith('}'));
  const sources: Record<string, string> = {};
  let key = '';

  if (start === -1 || end === -1) {
    throw new Error('A master of the texts has no `const en = { … }`.');
  }

  for (const line of lines.slice(start + 1, end)) {
    const entry = /^ {2}(\w+): (.*)$/.exec(line);

    if (entry !== null) {
      const name = entry[1]!;

      key = prefix === '' ? name : `${prefix}${name[0]!.toUpperCase()}${name.slice(1)}`;
      sources[key] = entry[2]!;
    } else if (key !== '' && !/^ {2}\/\//.test(line)) {
      // A further line of the entry, two columns less indented: the entry starts at the margin.
      sources[key] += `\n${line.replace(/^ {2}/, '')}`;
    }
  }

  for (const [name, text] of Object.entries(sources)) {
    sources[name] = text.replace(/,\s*$/, '');
  }

  return sources;
}

/** The module of the texts' defaults (`textSources`: per key the highlighted source of its function), in their order. */
function textSourcesModule(sources: Readonly<Record<string, string>>): string {
  return [
    '// The defaults of the texts (the masters\' functions), per key of the namespace `ui`, by `npm run examples`.',
    'export { textSources };',
    '',
    'const textSources: Readonly<Record<string, string>> = {',
    ...Object.entries(sources).map(([key, source]) =>
      `  ${JSON.stringify(key)}: ${JSON.stringify(highlight(source, 'ts'))},`
    ),
    '};',
    '',
  ].join('\n');
}

// --- The command ---

/** The folders of the packages beside the one in `root` that have pages for the explorer. */
function pagePackagesOf(root: string): readonly string[] {
  const packages = join(root, '..');

  return readdirSync(packages)
    .map((name) => join(packages, name))
    .filter((folder) => existsSync(join(folder, PAGES_FILE)))
    .sort();
}

/**
 * The modules of the pages of the package in `root`, by their paths in its output folder, without `pages.ts`; `explorer`:
 * the way from there to the explorer's package.
 */
function pageFilesOf(root: string, explorer: string): {
  files: Map<string, string>;
  pages: Record<string, readonly ParsedBlock[]>;
  overviews: Record<string, ParsedOverview>;
} {
  const sourceFolder = join(root, SOURCE_FOLDER);
  const pages: Record<string, readonly ParsedBlock[]> = {};
  const overviews: Record<string, ParsedOverview> = {};
  const files = new Map<string, string>();

  const sources = readdirSync(sourceFolder, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.md'))
    .sort();

  for (const source of sources) {
    const page = basename(source, '.md');
    const file = `${SOURCE_FOLDER}/${source}`;

    if (page.endsWith(OVERVIEW_SUFFIX)) {
      const overviewPage = page.slice(0, -OVERVIEW_SUFFIX.length);
      const overview = parseOverview(readFileSync(join(sourceFolder, source), 'utf8'), file);

      overviews[overviewPage] = overview;

      overview.demos.forEach((demo, index) => {
        if (demo.ts !== undefined) {
          files.set(demoFileOf(overviewPage, index), scriptModule(demo.ts, file, explorer));
        }
      });

      continue;
    }

    const blocks = parsePage(readFileSync(join(sourceFolder, source), 'utf8'), file);

    if (pages[page] !== undefined) {
      throw new Error(`${file}: there is another page "${page}".`);
    }

    pages[page] = blocks;

    for (const block of blocks) {
      if (block.kind === 'example') {
        if (block.tsx !== undefined) {
          files.set(join(page, `${block.id}.tsx`), exampleModule(block.tsx, file));
        }

        if (block.ts !== undefined) {
          files.set(join(page, `${block.id}.setup.ts`), scriptModule(block.ts, file, explorer));
        }

        if (block.vue !== undefined) {
          files.set(join(page, `${block.id}.vue`), vueModule(block.vue, file, block.id, block.vueFiles));
        }

        for (const [name, source] of Object.entries(block.vueFiles ?? {})) {
          files.set(join(page, vueFileOf(block.id, name)), vueModule(source, file, block.id, block.vueFiles));
        }
      }
    }
  }

  return { files, pages, overviews };
}

/**
 * Writes the modules of every page of the package in `root` and of the packages beside it; gives the number of pages.
 * Only what changed is written (a running explorer reloads what is), and files of examples that are gone are removed.
 */
function writeExamples(root: string): number {
  const { files, pages, overviews } = pageFilesOf(root, '.');
  const ids = new Set(Object.keys(pages));

  const others = pagePackagesOf(root).map((folder) => {
    const explorer = relative(folder, root).replaceAll('\\', '/');
    const other = pageFilesOf(folder, explorer);

    for (const id of Object.keys(other.pages)) {
      if (ids.has(id)) {
        throw new Error(`${basename(folder)}: there is another page "${id}".`);
      }

      ids.add(id);
    }

    other.files.set('pages.ts', pagesModule(other.pages, other.overviews, explorer));

    return { folder, files: other.files };
  });

  for (const [id, file] of Object.entries(docsOverviews)) {
    if (overviews[id] !== undefined) {
      throw new Error(`${file}: there is another overview "${id}".`);
    }

    overviews[id] = parseOverview(docsMarkdown(readFileSync(join(root, file), 'utf8'), file), file);
  }

  files.set('pages.ts', pagesModule(pages, overviews));

  const decisions: Record<string, { file: string; html: string }> = {};

  const decisionFiles = readdirSync(join(root, 'src/main'), { recursive: true, encoding: 'utf8' })
    .filter((path) => basename(path) === DECISIONS_FILE)
    .map((path) => `src/main/${path.replaceAll('\\', '/')}`)
    .sort();

  for (const file of decisionFiles) {
    decisions[decisionsKeyOf(file)] = { file, html: decisionsHtml(readFileSync(join(root, file), 'utf8')) };
  }

  files.set('decisions.ts', decisionsModule(decisions));

  // The API's folders' files (their sources and their notes), the folders in their order; a folder's own files before
  // those of its folders, its notes first (`about.md`).
  const apiPaths = apiRoots.flatMap((folder) =>
    readdirSync(join(root, folder), { recursive: true, encoding: 'utf8' })
      .filter((path) => path.endsWith('.ts') || basename(path) === DECISIONS_FILE)
      .map((path) => path.replaceAll('\\', '/'))
      .sort((one, other) => Number(one.includes('/')) - Number(other.includes('/')) || one.localeCompare(other))
      .map((path) => `${folder}/${path}`)
  );

  const sourcePaths = apiPaths.filter((path) => path.endsWith('.ts'));
  const links = apiLinksOf(root, join(root, 'tsconfig.json'), sourcePaths);
  const specOf = (file: string): SpecFile | undefined => {
    const text = readFileSync(join(root, file), 'utf8');

    return file.endsWith('.md') ? specNoteOf(text, file) : apiFileOf(text, file, links.marks.get(file));
  };

  // The package's own notes, the API's folders, the internal parts' notes.
  const notePaths = generalNoteFiles.filter((name) => existsSync(join(root, name)));
  const internalPaths = decisionFiles.filter((file) => file.startsWith(`${INTERNAL_FOLDER}/`));

  files.set(
    'spec-files.ts',
    specFilesModule([...notePaths, ...apiPaths, ...internalPaths].flatMap((file) => specOf(file) ?? [])),
  );
  files.set('api-declarations.ts', apiDeclarationsModule(links.declarations));
  files.set('api-previews.ts', apiPreviewsModule(links.previews));
  files.set(
    'text-sources.ts',
    textSourcesModule(
      Object.assign(
        {},
        ...textMasters.map(({ file, prefix }) => textSourcesOf(readFileSync(join(root, file), 'utf8'), prefix)),
      ),
    ),
  );

  [{ folder: root, files }, ...others].forEach((each) => writeFiles(each.folder, each.files));

  return ids.size;
}

// Writes a package's modules, and removes those of examples that are gone.
function writeFiles(root: string, files: ReadonlyMap<string, string>): void {
  const outputFolder = join(root, OUTPUT_FOLDER);

  for (const [path, content] of files) {
    const target = join(outputFolder, path);

    if (!existsSync(target) || readFileSync(target, 'utf8') !== content) {
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content);
    }
  }

  for (const path of readdirSync(outputFolder, { recursive: true, encoding: 'utf8' })) {
    if (/\.(?:tsx?|vue)$/.test(path) && !files.has(path)) {
      rmSync(join(outputFolder, path));
    }
  }
}

if (import.meta.main) {
  console.log(`${writeExamples(join(import.meta.dirname, '..'))} pages of examples: ${OUTPUT_FOLDER}/`);
}
