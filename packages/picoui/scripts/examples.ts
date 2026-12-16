// The demo's pages written in Markdown (`src/demo/**/*.md`, a file per component: its text and its examples in both
// stacks), made into modules (`npm run examples`), into `.generated/examples/`: `pages.ts` (every page: its text as
// HTML and its examples), a `.tsx` file per React example and a `.setup.ts` file per script of an example's markup,
// which the demo runs and `tsc` checks, a `.ts` file per Angular example (`tsc` checks its class, not its template), and
// a `.vue` file per Vue example, which the demo runs (`tsc` does not read it). The Markdown is rendered here (`marked`), the sources highlighted (Shiki), never in the browser.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, posix } from 'node:path';
import type { Token, Tokens } from 'marked';
import { Marked } from 'marked';
import { createHighlighter } from 'shiki';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

export type { ParsedBlock, ParsedExample, TextBlock, ViewBlock };
export { angularModule, exampleModule, highlight, pagesModule, parsePage, scriptModule, writeExamples };

const SOURCE_FOLDER = 'src/demo';
const OUTPUT_FOLDER = '.generated/examples';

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
  /** The custom elements' markup; left out for an example of React only. */
  readonly html?: string;
  /** The markup's script. */
  readonly ts?: string;
  /** The React example; left out for one of the custom elements only. */
  readonly tsx?: string;
  /** The Vue example (a single-file component), which has no other stack beside it. */
  readonly vue?: string;
  /** The Angular example (a module with a component `Example`), which has no other stack beside it. */
  readonly angular?: string;
};

type ExampleSources = Pick<ParsedExample, 'html' | 'ts' | 'tsx' | 'vue' | 'angular'>;

type ParsedBlock = ViewBlock | TextBlock | ParsedExample;

const highlighter = await createHighlighter({
  themes: ['github-light', 'github-dark'],
  langs: ['html', 'ts', 'tsx', 'vue', 'angular-html', 'angular-ts'],
  // Not the default engine: its WebAssembly does not load in the tests' jsdom.
  engine: createJavaScriptRegexEngine(),
});

const marked = new Marked({
  renderer: {
    code({ text, lang = '' }) {
      return `<pre class="example-page__snippet"><code>${highlight(text, lang)}</code></pre>\n`;
    },
    heading({ tokens, depth }) {
      const className = depth === 1 ? 'example-page__title' : 'example-page__heading';

      return `<h${depth} class="${className}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
    },
  },
});

// --- A source ---

/**
 * A source as the HTML of a `<code>`: its text unchanged, its tokens in colors for the light and the dark scheme
 * (`light-dark()`). A language that is not loaded above has no colors.
 */
function highlight(code: string, language: string): string {
  const html = highlighter.codeToHtml(code, {
    lang: highlighter.getLoadedLanguages().includes(language) ? language : 'text',
    themes: { light: 'github-light', dark: 'github-dark' },
    defaultColor: 'light-dark()',
  });

  // Without Shiki's own `<pre>`: the page's has the background and the font.
  return html.replace(/^<pre[^>]*><code>/, '').replace(/<\/code><\/pre>$/, '');
}

// --- A page ---

// A code block that is an example (```html example): its language, its source, and whether it is one without the other
// stack (```tsx example only).
type ExampleCode = {
  language: string;
  code: string;
  only: boolean;
};

// `undefined` for any other block.
function exampleCode(token: Token | undefined): ExampleCode | undefined {
  if (token?.type !== 'code') {
    return undefined;
  }

  const { lang = '', text } = token as Tokens.Code;
  const [language = '', mark, only] = lang.split(/\s+/);

  return mark === 'example' ? { language, code: text, only: only === 'only' } : undefined;
}

// The example that begins at a block, and how many blocks it has; `undefined` when they do not fit together.
function exampleAt(tokens: readonly Token[], index: number): { sources: ExampleSources; length: number } | undefined {
  const first = exampleCode(tokens[index]);

  // One on its own: a guide's, not a component's page with both stacks.
  if (first?.language === 'vue') {
    return { sources: { vue: first.code }, length: 1 };
  }

  if (first?.language === 'angular-ts') {
    return { sources: { angular: first.code }, length: 1 };
  }

  const blocks: ExampleCode[] = [];

  // Up to three, right after each other: the markup, its script, the React example.
  for (const language of ['html', 'ts', 'tsx']) {
    const block = exampleCode(tokens[index + blocks.length]);

    if (block?.language === language) {
      blocks.push(block);
    }
  }

  const codeOf = (language: string) => blocks.find((block) => block.language === language)?.code;
  const html = codeOf('html');
  const ts = codeOf('ts');
  // The formatter ends a JSX expression with a semicolon.
  const tsx = codeOf('tsx')?.trimEnd().replace(/>;$/, '>');
  const only = blocks.some((block) => block.only);
  const complete = html !== undefined && tsx !== undefined;

  // The other stack is missing exactly when the example says so, and a script has its markup.
  if (blocks.length === 0 || only === complete || (ts !== undefined && html === undefined)) {
    return undefined;
  }

  return {
    sources: {
      ...(html === undefined ? {} : { html }),
      ...(ts === undefined ? {} : { ts }),
      ...(tsx === undefined ? {} : { tsx }),
    },
    length: blocks.length,
  };
}

function slugOf(text: string): string {
  return text.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-').replaceAll(/^-|-$/g, '');
}

/**
 * The blocks of a page: an example is an `html example` block, where the markup needs a script a `ts example` block,
 * and a `tsx example` block, one right after the other; marked `only`, it is of one stack; a `vue example` and an
 * `angular-ts example` block are one on their own; everything between two examples is one text; a `##` heading starts a view. An example without its other stack and a second view
 * of the same name throw; `file` is named in the message.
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
        `${file}, "${view}": an example is an "html example" block, optionally a "ts example" one, and a "tsx example" `
          + 'one, right after each other; one of a single stack is marked "only" ("tsx example only").',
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

// --- The modules ---

// A source's imports and the rest. A relative import is one beside the page's file (`folder`: the way there from the
// module's folder).
function splitImports(source: string, folder: string): { imports: string; body: string } {
  const imports = /^(?:import\s[^;]*;\s*)*/.exec(source)?.[0] ?? '';

  return {
    imports: imports.replaceAll(
      /((?:from|import)\s+')(\.\.?\/[^']*)'/g,
      (_match, start: string, path: string) => `${start}${posix.join(folder, path)}'`,
    ),
    body: source.slice(imports.length),
  };
}

// The way from the folder of a page's modules to the one of its file (`src/demo/tree-view/tree-view.md`).
function sourceFolderOf(file: string): string {
  return posix.join(posix.relative(`${OUTPUT_FOLDER}/page`, '.'), posix.dirname(file));
}

/** The module of the script of an example's markup, which exports it as `setup`, a function of its `document`. */
function scriptModule(ts: string, file: string): string {
  const { imports, body } = splitImports(ts, sourceFolderOf(file));

  return [
    `// From ${file}, by \`npm run examples\`.`,
    'import type { ExampleDocument } from \'../../../src/demo/example-block.js\';',
    `${imports.trimEnd()}\n`,
    'export { setup };\n',
    `function setup(document: ExampleDocument): void {\n${body}\n}\n`,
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

/** The module of an Angular example, which exports its component: the class `Example`; without one it throws. */
function angularModule(ts: string, file: string): string {
  const { imports, body } = splitImports(ts, sourceFolderOf(file));

  if (!/^class Example\b/m.test(body)) {
    throw new Error(`${file}: an "angular-ts example" has a component "class Example".`);
  }

  return `// From ${file}, by \`npm run examples\`.\n${imports}export { Example };\n\n${body}\n`;
}

// An example of one source: as it is, and highlighted.
function codeFields(code: string, language: string): string {
  return `code: ${JSON.stringify(code)}, highlighted: ${JSON.stringify([highlight(code, language)])}`;
}

/**
 * The module of all pages (`examplePages`): their texts and sources as strings (the sources also highlighted), the React
 * and the Vue examples imported.
 */
function pagesModule(pages: Readonly<Record<string, readonly ParsedBlock[]>>): string {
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
        imports.push(`import Example${number} from './${page}/${block.id}.vue';`);
        stacks.push(`vue: { ${codeFields(block.vue, 'vue')}, component: Example${number} }`);
      }

      // Loaded with the page that shows it: Angular and its compiler are large.
      if (block.angular !== undefined) {
        const load = `() => import('./${page}/${block.id}.js').then((module) => module.Example)`;

        stacks.push(`angular: { ${codeFields(block.angular, 'angular-ts')}, load: ${load} }`);
      }

      return `    { kind: 'example', ${stacks.join(', ')} },`;
    });

    return [`  ${JSON.stringify(page)}: [`, ...lines, '  ],'].join('\n');
  });

  return [
    '// The demo\'s pages written in Markdown, by `npm run examples`.',
    'import type { ExamplePages } from \'../../src/demo/example-block.js\';',
    ...imports,
    '',
    'export { examplePages };',
    '',
    'const examplePages: ExamplePages = {',
    ...entries,
    '};',
    '',
  ].join('\n');
}

// --- The command ---

/**
 * Writes the modules of every page below the package's folder `root`; gives the number of pages. Only what changed is
 * written (a running demo reloads what is), and files of examples that are gone are removed.
 */
function writeExamples(root: string): number {
  const sourceFolder = join(root, SOURCE_FOLDER);
  const outputFolder = join(root, OUTPUT_FOLDER);
  const pages: Record<string, readonly ParsedBlock[]> = {};
  const files = new Map<string, string>();

  const sources = readdirSync(sourceFolder, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.md'))
    .sort();

  for (const source of sources) {
    const page = basename(source, '.md');
    const file = `${SOURCE_FOLDER}/${source}`;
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
          files.set(join(page, `${block.id}.setup.ts`), scriptModule(block.ts, file));
        }

        if (block.angular !== undefined) {
          files.set(join(page, `${block.id}.ts`), angularModule(block.angular, file));
        }

        if (block.vue !== undefined) {
          files.set(join(page, `${block.id}.vue`), `${block.vue}\n`);
        }
      }
    }
  }

  files.set('pages.ts', pagesModule(pages));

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

  return sources.length;
}

if (import.meta.main) {
  console.log(`${writeExamples(join(import.meta.dirname, '..'))} pages of examples: ${OUTPUT_FOLDER}/`);
}
