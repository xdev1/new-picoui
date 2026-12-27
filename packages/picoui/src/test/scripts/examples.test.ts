import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  apiDeclarationsModule,
  apiFileOf,
  apiLinksOf,
  decisionsHtml,
  decisionsModule,
  docsMarkdown,
  exampleModule,
  highlight,
  pagesModule,
  parseOverview,
  parsePage,
  scriptModule,
  specFilesModule,
  specNoteOf,
  textSourcesModule,
  textSourcesOf,
  vueModule,
} from '../../../scripts/examples.js';

const block = (language: string, code: string): string => `\`\`\`${language}\n${code}\n\`\`\`\n`;

const vueBlock = block('vue example', '<template>\n  <Tag />\n</template>');
const vue = '<template>\n  <Tag />\n</template>';

const exampleMarkdown = `${block('html example', '<ui-tag></ui-tag>')}\n${
  block('tsx example', '<Tag />;')
}\n${vueBlock}`;

describe('parsePage', () => {
  it('splits a page into its views, their texts and their examples of every stack', () => {
    const blocks = parsePage(`# Tag\n\nA \`tag\`.\n\n## With icon\n\n${exampleMarkdown}\nAnd after.\n`, 'tag.md');

    expect(blocks).toEqual([
      {
        kind: 'text',
        html: '<ui-heading level="1" class="example-page__title">Tag</ui-heading>\n<p>A <code>tag</code>.</p>\n',
      },
      { kind: 'view', id: 'with-icon', label: 'With icon' },
      { kind: 'text', html: '<ui-heading level="2" class="example-page__heading">With icon</ui-heading>\n' },
      { kind: 'example', id: 'with-icon', html: '<ui-tag></ui-tag>', tsx: '<Tag />', vue },
      { kind: 'text', html: '<p>And after.</p>\n' },
    ]);
  });

  it('numbers the further examples of a view, and refuses a second view of the same name', () => {
    const ids = parsePage(`## Icon\n\n${exampleMarkdown}\n${exampleMarkdown}`, 'tag.md')
      .flatMap((each) => each.kind === 'example' ? [each.id] : []);

    expect(ids).toEqual(['icon', 'icon--2']);
    expect(() => parsePage('## Icon\n\n## Icon\n', 'tag.md')).toThrow('tag.md: there is another view "icon"');
  });

  it('takes a script between the markup and the React example', () => {
    const tsx = block('tsx example', '<Tag />;');
    const script = block('ts example', 'run();');
    const markup = block('html example', '<ui-tag></ui-tag>');
    const blocks = parsePage(`## Icon\n\n${markup}\n${script}\n${tsx}\n${vueBlock}`, 'tag.md');

    expect(blocks.at(-1)).toEqual({
      kind: 'example',
      id: 'icon',
      html: '<ui-tag></ui-tag>',
      ts: 'run();',
      tsx: '<Tag />',
      vue,
    });

    expect(() => parsePage(`## Icon\n\n${script}\n${tsx}\n${vueBlock}`, 'tag.md')).toThrow('tag.md, "icon"');
  });

  it('takes the markup without the components, and those without it, only when the example says so', () => {
    const tsx = block('tsx example only', '<Tag />;');
    const html = block('html example only', '<ui-tag></ui-tag>');
    const script = block('ts example', 'run();');

    expect(parsePage(`## Icon\n\n${tsx}\n${vueBlock}`, 'tag.md').at(-1)).toEqual({
      kind: 'example',
      id: 'icon',
      tsx: '<Tag />',
      vue,
    });

    expect(parsePage(`## Icon\n\n${html}\n${script}`, 'tag.md').at(-1)).toEqual({
      kind: 'example',
      id: 'icon',
      html: '<ui-tag></ui-tag>',
      ts: 'run();',
    });

    expect(() => parsePage(`## Icon\n\n${html}\n${tsx}\n${vueBlock}`, 'tag.md')).toThrow('tag.md, "icon"');
  });

  it('takes a React example alone, marked only', () => {
    const blocks = parsePage(`## Icon\n\n${block('tsx example only', '<Tag />;')}\nAnd after.`, 'tag.md');

    expect(blocks.slice(2)).toEqual([
      { kind: 'example', id: 'icon', tsx: '<Tag />' },
      { kind: 'text', html: '<p>And after.</p>\n' },
    ]);
    expect(pagesModule({ tag: blocks.slice(2) })).not.toContain('VueExample');
    expect(() => parsePage(`## Icon\n\n${block('tsx example', '<Tag />;')}`, 'tag.md')).toThrow('tag.md, "icon"');
  });

  it('takes a Vue example with every React one, and only there', () => {
    const tsx = block('tsx example', '<Tag />;');
    const html = block('html example', '<ui-tag></ui-tag>');

    expect(() => parsePage(`## Icon\n\n${html}\n${tsx}`, 'tag.md')).toThrow('tag.md, "icon"');
    expect(() => parsePage(`## Icon\n\n${html}\n${vueBlock}`, 'tag.md')).toThrow('tag.md, "icon"');
    expect(() => parsePage(`## Icon\n\n${vueBlock}`, 'tag.md')).toThrow('tag.md, "icon"');
  });

  it('takes the further components of a Vue example, shown before it', () => {
    const form = block('vue example tag-form.vue', '<template>a form</template>');
    const tsx = block('tsx example only', '<Tag />;');
    const blocks = parsePage(`## Icon\n\n${tsx}\n${form}\n${vueBlock}\nAnd after.`, 'tag.md').slice(2);

    expect(blocks).toEqual([
      {
        kind: 'example',
        id: 'icon',
        tsx: '<Tag />',
        vue,
        vueFiles: { 'tag-form.vue': '<template>a form</template>' },
      },
      { kind: 'text', html: '<p>And after.</p>\n' },
    ]);

    const module = pagesModule({ tag: blocks });
    const shown = [highlight('<!-- tag-form.vue -->\n<template>a form</template>', 'vue'), highlight(vue, 'vue')];

    expect(module).toContain('import VueExample1 from \'./tag/icon.vue\';');
    expect(module).toContain(`highlighted: ${JSON.stringify(shown)}, component: VueExample1 }`);
  });

  it('only shows a code block without the mark', () => {
    const [text, ...others] = parsePage(block('html', '<b>'), 'tag.md');

    expect(text).toEqual({
      kind: 'text',
      html: expect.stringMatching(/^<ui-code-block><pre class="example-page__snippet"><code>/),
    });
    expect(others).toEqual([]);
  });

  it('throws for an example without its other stacks, and names the place', () => {
    const html = block('html example', '<ui-tag></ui-tag>');
    const tsx = block('tsx example', '<Tag />');

    expect(() => parsePage(`## Icon\n\n${html}`, 'tag.md')).toThrow('tag.md, "icon"');
    expect(() => parsePage(`## Icon\n\n${tsx}`, 'tag.md')).toThrow('tag.md, "icon"');
    expect(() => parsePage(`## Icon\n\n${html}\nA text.\n\n${tsx}`, 'tag.md')).toThrow('tag.md, "icon"');
  });
});

describe('exampleModule', () => {
  it('makes a JSX expression the result of a component, after its imports', () => {
    const module = exampleModule('import {\n  Tag,\n} from \'x\';\n\n<Tag />', 'tag.md');

    expect(module).toContain('import {\n  Tag,\n} from \'x\';');
    expect(module).toContain('function Example() {\n  return (\n<Tag />\n  );\n}');
    expect(module).toContain('export { Example };');
  });

  it('takes a function Example() as it is', () => {
    const module = exampleModule('import { Tag } from \'x\';\n\nfunction Example() {\n  return <Tag />;\n}', 'tag.md');

    expect(module).toContain('export { Example };\n\nfunction Example() {\n  return <Tag />;\n}');
  });

  it('throws for anything else', () => {
    expect(() => exampleModule('const tag = 1;', 'tag.md')).toThrow('tag.md');
  });
});

describe('scriptModule', () => {
  it('makes the script a function of its document, its relative imports those beside the page\'s file', () => {
    const script = 'import \'picoui/button\';\n\nimport { rows } from \'./data.js\';\n\nshow(document, rows);';
    const module = scriptModule(script, 'src/explorer/tag/tag.md');

    expect(module).toContain('import \'picoui/button\';');
    expect(module).toContain('import { rows } from \'../../../src/explorer/tag/data.js\';');
    expect(module).toContain('export { setup };');
    expect(module).toContain('function setup(document: ExampleDocument): void {\nshow(document, rows);\n}');
  });

  it('marks the document as unused where the script does not name it', () => {
    expect(scriptModule('show();', 'src/explorer/tag/tag.md')).toContain(
      'function setup(_document: ExampleDocument): void {\nshow();\n}',
    );
  });

  it('takes the types from the explorer\'s package, for a page of a package beside it', () => {
    const module = scriptModule('show();', 'src/explorer/tag/tag.md', '../picoui');

    expect(scriptModule('show();', 'src/explorer/tag/tag.md')).toContain(
      'from \'../../../src/explorer/example-block.js\';',
    );
    expect(module).toContain('from \'../../../../picoui/src/explorer/example-block.js\';');
  });
});

describe('vueModule', () => {
  it('keeps the source, its relative imports those beside the page\'s file or the example\'s further components', () => {
    const source = [
      '<script setup lang="ts">',
      'import { Tag } from \'picoui/vue\';',
      'import { rows } from \'./data.js\';',
      'import TagForm from \'./tag-form.vue\';',
      '</script>',
    ].join('\n');

    const module = vueModule(source, 'src/explorer/tag/tag.md', 'icon', { 'tag-form.vue': '' });

    expect(module).toContain('from \'picoui/vue\';');
    expect(module).toContain('from \'../../../src/explorer/tag/data.js\';');
    expect(module).toContain('from \'./icon.tag-form.vue\';');
    expect(module.endsWith('</script>\n')).toBe(true);
  });
});

describe('pagesModule', () => {
  it('imports the React examples, and has the texts and the sources as strings', () => {
    const module = pagesModule({ tag: parsePage(`## Icon\n\n${exampleMarkdown}`, 'tag.md') });

    expect(module).toContain('import { Example as Example1 } from \'./tag/icon.js\';');
    expect(module).toContain(
      `vanilla: { html: "<ui-tag></ui-tag>", highlighted: [${
        JSON.stringify(highlight('<ui-tag></ui-tag>', 'html'))
      }] }`,
    );
    expect(module).toContain('react: { code: "<Tag />", highlighted: [');
  });
});

describe('docsMarkdown', () => {
  const page = (text: string) => `---\ntitle: Testing\ndescription: How to test.\n---\n\n${text}`;

  it('is the page\'s text below its title as the heading', () => {
    expect(docsMarkdown(page('A text.\n\n## In jsdom\n'), 'docs/testing.mdx')).toBe(
      '# Testing\n\nA text.\n\n## In jsdom\n',
    );
  });

  it('leaves imports and components in code alone', () => {
    const code = block('tsx', 'import { TextField } from \'picoui/react\';\n\n<TextField label="Name" />;');
    const text = `With \`<TextField>\`.\n\n${code}`;

    expect(docsMarkdown(page(text), 'docs/testing.mdx')).toBe(`# Testing\n\n${text}`);
  });

  it('throws for a page with an import, a component or no title', () => {
    const plain = 'so it is plain Markdown';

    expect(() => docsMarkdown(page('import Example from \'./example.astro\';\n\nText.\n'), 'docs/a.mdx')).toThrow(
      plain,
    );
    expect(() => docsMarkdown(page('Text.\n\n<Example multiple />\n'), 'docs/a.mdx')).toThrow(plain);
    expect(() => docsMarkdown('Text.\n', 'docs/a.mdx')).toThrow('docs/a.mdx: a page of the docs has a front matter');
  });
});

describe('parseOverview', () => {
  it('is the text as HTML, the mark of the playground kept, and has no examples', () => {
    const overview = parseOverview(
      '# Tag\n\n## Playground\n\n<!-- playground -->\n\n## When to use\n',
      'tag.overview.md',
    );

    expect(overview.html).toContain(
      '<ui-heading level="2" class="example-page__heading">Playground</ui-heading>\n<!-- playground -->',
    );
    expect(overview.demos).toEqual([]);
    expect(pagesModule({}, { tag: overview })).toContain(
      `const pageOverviews: PageOverviews = {\n  "tag": { html: ${JSON.stringify(overview.html)}, demos: [\n  ] },\n};`,
    );
    expect(() => parseOverview(exampleMarkdown, 'tag.overview.md')).toThrow(
      'tag.overview.md: an overview has no examples',
    );
  });

  it('has a place per live demo in the text, the markup and its script apart', () => {
    const overview = parseOverview(
      [
        '# Tag',
        '',
        'A tag.',
        '',
        '```html live',
        '<ui-tag></ui-tag>',
        '```',
        '',
        '```ts live',
        'document.querySelector(\'ui-tag\')!.items = [];',
        '```',
        '',
        '```html live',
        '<ui-tag label="Second"></ui-tag>',
        '```',
        '',
        '```html',
        '<ui-tag label="Only shown"></ui-tag>',
        '```',
      ].join('\n'),
      'tag.overview.md',
    );

    expect(overview.demos).toEqual([
      { html: '<ui-tag></ui-tag>', ts: 'document.querySelector(\'ui-tag\')!.items = [];' },
      { html: '<ui-tag label="Second"></ui-tag>' },
    ]);
    expect(overview.html).toContain(
      '<p>A tag.</p>\n<div class="example-page__example"><div class="example-page__preview" data-demo="0"></div></div>',
    );
    expect(overview.html).toContain('data-demo="1"');
    expect(overview.html).not.toContain('items = []');
    expect(overview.html).toContain('example-page__snippet');

    const module = pagesModule({}, { tag: overview });

    expect(module).toContain('import { setup as setup1 } from \'./tag/overview.demo-1.setup.js\';');
    expect(module).toContain('    { html: "<ui-tag></ui-tag>", setup: setup1 },');
    expect(module).toContain('    { html: "<ui-tag label=\\"Second\\"></ui-tag>" },');
  });

  it('shows the script of a demo below it where it is marked so', () => {
    const { html, demos } = parseOverview(
      '```html live\n<ui-tag></ui-tag>\n```\n\n```ts live shown\nconst answer = 42;\n```',
      'tag.overview.md',
    );

    expect(demos).toEqual([{ html: '<ui-tag></ui-tag>', ts: 'const answer = 42;' }]);
    expect(html.indexOf('data-demo="0"')).toBeLessThan(html.indexOf('example-page__snippet'));
    expect(html).toContain('answer');
  });

  it('throws for a script without its markup', () => {
    expect(() => parseOverview('```ts live\nconst a = 1;\n```', 'tag.overview.md')).toThrow(
      'tag.overview.md: a "ts live" block comes right after its "html live" block.',
    );
  });
});

// A highlighted source's text.
function textOf(html: string): string {
  const code = document.createElement('code');

  code.innerHTML = html;

  return code.textContent;
}

describe('highlight', () => {
  it.each(['html', 'ts', 'tsx', 'vue'])(
    'colors a source of "%s" for both schemes, its text unchanged',
    (language) => {
      const source = '<script setup lang="ts">\nconst a = \'<b> & c\';\n\n</script>';
      const html = highlight(source, language);

      expect(textOf(html)).toBe(source);
      expect(html).toContain('light-dark(');
    },
  );

  it('only escapes a source of another language', () => {
    expect(textOf(highlight('a < b', 'unknown'))).toBe('a < b');
  });
});

describe('decisionsHtml', () => {
  it('renders a component\'s decisions with each heading a level lower, its title a section of the page', () => {
    const html = decisionsHtml('# The tag\n\n- A `tag`.\n\n## Open\n\nNothing.\n');

    expect(html).toBe(
      '<ui-heading level="2" class="example-page__heading">The tag</ui-heading>\n<ul>\n<li>A <code>tag</code>.</li>\n</ul>\n<ui-heading level="3">Open</ui-heading>\n<p>Nothing.</p>\n',
    );
  });

  it('is written as a module of the decisions by their folders', () => {
    expect(decisionsModule({ 'shared/menu': { file: 'src/menu/about.md', html: '<p>"a"</p>' } })).toContain(
      '  "shared/menu": { file: "src/menu/about.md", html: "<p>\\"a\\"</p>" },',
    );
  });
});

describe('specNoteOf', () => {
  it('gives a file of notes its id, its place in the list, its title and the rest of its text as HTML', () => {
    expect(specNoteOf('# The badge\n\nText.\n', 'src/main/api/elements/badge/about.md')).toEqual({
      id: 'elements/badge/about',
      group: 'src/main/api',
      folder: 'elements/badge',
      name: 'about.md',
      file: 'src/main/api/elements/badge/about.md',
      lines: 3,
      kind: 'notes',
      title: 'The badge',
      html: '<p>Text.</p>\n',
    });
  });

  it('places the package\'s own notes under "General", an internal part\'s under "Internal"', () => {
    const placeOf = (file: string) => {
      const note = specNoteOf('# Title\n', file);

      return note && [note.id, note.group, note.folder];
    };

    expect(placeOf('AGENTS.md')).toEqual(['package', 'General', undefined]);
    expect(placeOf('CONVENTIONS.md')).toEqual(['conventions', 'General', undefined]);
    expect(placeOf('src/main/components/shared/menu/about.md')).toEqual(['internal/menu/about', 'Internal', 'menu']);
    expect(placeOf('src/main/api/dialogs/about.md')).toEqual(['types/dialogs/about', 'src/main/api', 'dialogs']);
    expect(placeOf('README.md')).toBeUndefined();
  });
});

describe('apiFileOf', () => {
  it('gives a file of the API its id, its group, its name and its highlighted source', () => {
    const file = apiFileOf('type Tone = "a" | "b";\n', 'src/main/api/elements/badge/badge-element.ts')!;

    expect(file).toMatchObject({
      id: 'elements/badge/badge-element',
      group: 'src/main/api',
      folder: 'elements/badge',
      name: 'badge-element.ts',
      file: 'src/main/api/elements/badge/badge-element.ts',
      lines: 1,
      kind: 'source',
    });
    expect(textOf(file.html)).toBe('type Tone = "a" | "b";');
    expect(file.html).toContain('<span');
  });

  it('places a file by its folders in the package, the elements\' declarations not among the types\' ids', () => {
    const placeOf = (path: string) => {
      const file = apiFileOf('', path);

      return file && [file.id, file.group, file.folder];
    };

    expect(placeOf('src/main/api/common/theme.ts')).toEqual(['types/theme', 'src/main/api', 'common']);
    expect(placeOf('src/main/api/elements/data-table/column.ts')).toEqual([
      'elements/data-table/column',
      'src/main/api',
      'elements/data-table',
    ]);
    expect(placeOf('src/main/react/api/elements.ts')).toEqual(['react/elements', 'src/main/react/api', undefined]);
    expect(placeOf('src/main/vue/api/elements.ts')).toEqual(['vue/elements', 'src/main/vue/api', undefined]);
    expect(placeOf('src/main/wrappers/api/overlays.ts')).toBeUndefined();
  });

  it('is written as a module of the files', () => {
    const file = {
      id: 'types/theme',
      group: 'src/main/api',
      folder: 'common',
      name: 'theme.ts',
      file: 'src/main/api/common/theme.ts',
      lines: 1,
      kind: 'source' as const,
      html: '"a"',
    };

    expect(specFilesModule([file])).toContain(`  ${JSON.stringify(file)},`);
  });
});

describe('apiLinksOf', () => {
  const root = join(import.meta.dirname, '../../..');
  const files = ['src/main/api/elements/badge/badge-element.ts', 'src/main/api/elements/nav-tree/nav-tree-element.ts'];
  const links = apiLinksOf(root, join(root, 'tsconfig.json'), files);
  const sourceOf = (file: string) => readFileSync(join(root, file), 'utf8');
  const textAt = (file: string, mark: { start: number; end: number }) => sourceOf(file).slice(mark.start, mark.end);

  it('links a name to its declaration in another file of the API, through its import', () => {
    const file = 'src/main/api/elements/nav-tree/nav-tree-element.ts';
    const marks = links.marks.get(file)!.filter((mark) => mark.href !== undefined);

    const hrefs = new Map(marks.map((mark) => [textAt(file, mark), mark.href]));

    expect(hrefs.get('BadgeTone')).toBe('#home/specs/elements/badge/badge-element/BadgeTone');
    // In the same file (the type of a property).
    expect(hrefs.get('NavTreeItem')).toBe('#home/specs/elements/nav-tree/nav-tree-element/NavTreeItem');
    expect(marks.every((mark) => mark.href.endsWith(`/${textAt(file, mark)}`))).toBe(true);
  });

  it('marks a file\'s declarations as places, and knows every declaration\'s files', () => {
    const file = 'src/main/api/elements/badge/badge-element.ts';
    const places = links.marks.get(file)!.filter((mark) => mark.declaration !== undefined);

    expect(places.map((mark) => textAt(file, mark))).toEqual(places.map((mark) => mark.declaration));
    expect(places.map((mark) => mark.declaration)).toContain('BadgeElement');
    expect(links.declarations['BadgeTone']).toEqual(['elements/badge/badge-element']);
    expect(links.declarations['BadgeElement']).toEqual(['elements/badge/badge-element']);
  });

  it('gives the links and the places to the highlighted source', () => {
    const file = 'src/main/api/elements/badge/badge-element.ts';
    const html = apiFileOf(sourceOf(file), file, links.marks.get(file))!.html;

    expect(html).toContain('href="#home/specs/elements/badge/badge-element/BadgeTone"');
    expect(html).toContain('data-declaration="BadgeElement"');
    expect(textOf(html)).toBe(sourceOf(file).trimEnd());
  });

  it('writes the declarations as a module', () => {
    expect(apiDeclarationsModule({ BadgeTone: ['types/badge'] })).toContain('  "BadgeTone": ["types/badge"],');
  });
});

describe('textSourcesOf', () => {
  const master = [
    'const number = (value: number) => String(value);',
    '',
    'const en = {',
    '  // A comment between two entries.',
    '  retry: (_params: null) => \'Try again\',',
    '  tooShort: ({ count }: { count: number }) =>',
    '    `At least ${number(count)} ${count === 1 ? \'character\' : \'characters\'}.`,',
    '} as const;',
    '',
  ].join('\n');

  it('gives each key the source of its function, without the comments and the commas between them', () => {
    expect(textSourcesOf(master)).toEqual({
      retry: '(_params: null) => \'Try again\'',
      tooShort:
        '({ count }: { count: number }) =>\n  `At least ${number(count)} ${count === 1 ? \'character\' : \'characters\'}.`',
    });
  });

  it('names the keys of a part with its prefix in the namespace', () => {
    expect(Object.keys(textSourcesOf(master, 'datePicker'))).toEqual(['datePickerRetry', 'datePickerTooShort']);
  });

  it('has a default for every key of the messages', () => {
    const root = join(import.meta.dirname, '../../..');
    const read = (file: string) => readFileSync(join(root, file), 'utf8');

    const keys = Object.keys({
      ...textSourcesOf(read('src/main/texts/en.ts')),
      ...textSourcesOf(read('src/main/components/shared/date-picker/texts/en.ts'), 'datePicker'),
    });

    expect(keys.toSorted()).toEqual(Object.keys(JSON.parse(read('locales/en.json'))).toSorted());
  });

  it('writes the module of the highlighted sources', () => {
    const module = textSourcesModule({ retry: '() => \'Try again\'' });

    expect(module).toContain('export { textSources };');
    expect(module).toContain('"retry": "<span class=');
  });
});
