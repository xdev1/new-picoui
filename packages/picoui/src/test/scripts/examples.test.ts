import { describe, expect, it } from 'vitest';

import { exampleModule, pagesModule, parsePage, scriptModule } from '../../../scripts/examples.js';

const block = (language: string, code: string): string => `\`\`\`${language}\n${code}\n\`\`\`\n`;

const exampleMarkdown = `${block('html example', '<ui-tag></ui-tag>')}\n${block('tsx example', '<Tag />;')}`;

describe('parsePage', () => {
  it('splits a page into its views, their texts and their examples of both stacks', () => {
    const blocks = parsePage(`# Tag\n\nA \`tag\`.\n\n## With icon\n\n${exampleMarkdown}\nAnd after.\n`, 'tag.md');

    expect(blocks).toEqual([
      {
        kind: 'text',
        html: '<h1 class="example-page__title">Tag</h1>\n<p>A <code>tag</code>.</p>\n',
      },
      { kind: 'view', id: 'with-icon', label: 'With icon' },
      { kind: 'text', html: '<h2 class="example-page__heading">With icon</h2>\n' },
      { kind: 'example', id: 'with-icon', html: '<ui-tag></ui-tag>', tsx: '<Tag />' },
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
    const blocks = parsePage(`## Icon\n\n${markup}\n${script}\n${tsx}`, 'tag.md');

    expect(blocks.at(-1)).toEqual({
      kind: 'example',
      id: 'icon',
      html: '<ui-tag></ui-tag>',
      ts: 'run();',
      tsx: '<Tag />',
    });

    expect(() => parsePage(`## Icon\n\n${script}\n${tsx}`, 'tag.md')).toThrow('tag.md, "icon"');
  });

  it('takes an example of one stack only when it says so', () => {
    const tsx = block('tsx example only', '<Tag />;');
    const html = block('html example only', '<ui-tag></ui-tag>');
    const script = block('ts example', 'run();');

    expect(parsePage(`## Icon\n\n${tsx}`, 'tag.md').at(-1)).toEqual({ kind: 'example', id: 'icon', tsx: '<Tag />' });

    expect(parsePage(`## Icon\n\n${html}\n${script}`, 'tag.md').at(-1)).toEqual({
      kind: 'example',
      id: 'icon',
      html: '<ui-tag></ui-tag>',
      ts: 'run();',
    });

    expect(() => parsePage(`## Icon\n\n${html}\n${tsx}`, 'tag.md')).toThrow('tag.md, "icon"');
  });

  it('only shows a code block without the mark', () => {
    const [text, ...others] = parsePage(block('html', '<b>'), 'tag.md');

    expect(text).toEqual({ kind: 'text', html: expect.stringContaining('&lt;b&gt;') });
    expect(others).toEqual([]);
  });

  it('throws for an example without its other stack, and names the place', () => {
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
    const script = 'import \'@local/picoui/button\';\n\nimport { rows } from \'./data.js\';\n\nshow(rows);';
    const module = scriptModule(script, 'src/demo/tag/tag.md');

    expect(module).toContain('import \'@local/picoui/button\';');
    expect(module).toContain('import { rows } from \'../../../src/demo/tag/data.js\';');
    expect(module).toContain('export { setup };');
    expect(module).toContain('function setup(document: ExampleDocument): void {\nshow(rows);\n}');
  });
});

describe('pagesModule', () => {
  it('imports the React examples, and has the texts and the sources as strings', () => {
    const module = pagesModule({ tag: parsePage(`## Icon\n\n${exampleMarkdown}`, 'tag.md') });

    expect(module).toContain('import { Example as Example1 } from \'./tag/icon.js\';');
    expect(module).toContain('vanilla: { html: "<ui-tag></ui-tag>" }, react: { code: "<Tag />", component: Example1 }');
  });
});
