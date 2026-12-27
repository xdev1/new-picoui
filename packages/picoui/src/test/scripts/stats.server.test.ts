import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  apiStatistics,
  coverageStatistics,
  currentStatistics,
  dependencyUses,
  developmentDependencies,
  entryHooks,
  entrySizes,
  lineStatistics,
  quickStatistics,
  shownStatistics,
  sourceFingerprint,
} from '../../../scripts/stats.js';

// A made-up package in a folder of its own.
let root = '';

const write = (path: string, text: string): void => {
  mkdirSync(join(root, path, '..'), { recursive: true });
  writeFileSync(join(root, path), text);
};

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'statistics-'));
  write('package.json', '{}');
  write('src/main/components/button/button-element.ts', '// A button.\nconst one = 1;\n\nconst two = 2;\n');
  write('src/main/components/shared/combo/create-combo.ts', 'const combo = 1;\n');
  write('src/main/react/button.tsx', 'const button = 1;\n');
  write('src/test/button.test.ts', 'const test = 1;\nconst more = 2;\n');
});

afterEach(() => rmSync(root, { recursive: true }));

describe('sourceFingerprint', () => {
  it('stays the same while no source file changes', () => {
    expect(sourceFingerprint(root)).toBe(sourceFingerprint(root));
  });

  it('changes with a file\'s content, a new file and a file\'s name', () => {
    const start = sourceFingerprint(root);

    write('src/test/button.test.ts', 'const test = 2;\n');

    const changed = sourceFingerprint(root);

    write('src/test/other.test.ts', '');

    expect(changed).not.toBe(start);
    expect(sourceFingerprint(root)).not.toBe(changed);
  });

  it('leaves out what tools write', () => {
    const start = sourceFingerprint(root);

    write('.generated/stats/stats.json', '{}');
    write('src/node_modules/x/index.js', '');

    expect(sourceFingerprint(root)).toBe(start);
  });
});

describe('currentStatistics', () => {
  it('gives the file only while its fingerprint is the sources\'', () => {
    expect(currentStatistics(root)).toBeUndefined();

    write('.generated/stats/stats.json', JSON.stringify({ fingerprint: sourceFingerprint(root) }));

    expect(JSON.parse(currentStatistics(root)!)).toEqual({ fingerprint: sourceFingerprint(root) });

    write('src/main/react/button.tsx', 'const button = 2;\n');

    expect(currentStatistics(root)).toBeUndefined();
  });
});

describe('quickStatistics', () => {
  const writeReference = (): void => {
    write('.generated/elements/custom-elements.json', JSON.stringify({ modules: [] }));
    write('.generated/elements/react.json', JSON.stringify({ components: [] }));
    write('.generated/elements/vue.json', JSON.stringify({ components: [] }));
    write('locales/en.json', JSON.stringify({ loading: 'Loading…', retry: 'Retry' }));
    write('package.json', JSON.stringify({ version: '1.2.3' }));
  };

  it('counts what needs no build and no test run', () => {
    writeReference();

    const quick = quickStatistics(root)!;

    expect(quick.fingerprint).toBe(sourceFingerprint(root));
    expect(quick.version).toBe('1.2.3');
    expect(quick.library.at(-1)).toMatchObject({ name: 'All', files: 3 });
    expect(quick.texts).toEqual({ keys: 2, languages: 1 });
    expect(quick).not.toHaveProperty('tests');
    expect(quick).not.toHaveProperty('coverage');
    expect(quick).not.toHaveProperty('sizes');
  });

  it('gives nothing without the reference of the elements', () => {
    expect(quickStatistics(root)).toBeUndefined();
    expect(shownStatistics(root)).toBeUndefined();
  });

  it('is what the explorer shows while the command\'s file is out of date, counted anew with each change', () => {
    writeReference();

    expect(JSON.parse(shownStatistics(root)!)).toEqual(quickStatistics(root));
    expect(JSON.parse(shownStatistics(root)!).library.at(-1).source).toBe(4);

    write('src/main/react/link.tsx', 'const link = 1;\n');

    expect(JSON.parse(shownStatistics(root)!).library.at(-1).source).toBe(5);

    write('.generated/stats/stats.json', JSON.stringify({ fingerprint: sourceFingerprint(root), tests: [] }));

    expect(JSON.parse(shownStatistics(root)!)).toEqual({ fingerprint: sourceFingerprint(root), tests: [] });
  });
});

describe('lineStatistics', () => {
  it('counts the project, the library and the components', () => {
    const { project, library, components } = lineStatistics(root);

    expect(project.map((row) => [row.name, row.files, row.source])).toEqual([
      ['Library', 3, 4],
      ['Tests', 1, 2],
      ['All', 4, 6],
    ]);
    expect(library.find((row) => row.name === 'Components')).toMatchObject({ files: 2, source: 3, comment: 1 });
    expect(library.find((row) => row.name === 'React wrappers')).toMatchObject({ files: 1, source: 1 });
    expect(library.at(-1)).toMatchObject({ name: 'All', files: 3, source: 4 });
    expect(components.map((row) => row.name)).toEqual(['button', 'shared/combo']);
  });
});

describe('coverageStatistics', () => {
  it('sums the files of the library by its parts and by its components', () => {
    const file = (lines: number, covered: number) => ({
      lines: { total: lines, covered },
      branches: { total: 4, covered: 2 },
      functions: { total: 2, covered: 1 },
    });

    const { library, components } = coverageStatistics(root, {
      total: file(100, 100),
      [join(root, 'src/main/components/button/button-element.ts')]: file(10, 9),
      [join(root, 'src/main/components/button/styles.ts')]: file(10, 1),
      [join(root, 'src/main/components/shared/combo/create-combo.ts')]: file(20, 20),
      [join(root, 'src/main/react/button.tsx')]: file(5, 5),
      [join(root, 'src/main/index.ts')]: file(0, 0),
      [join(root, 'src/test/setup.ts')]: file(50, 0),
    });

    expect(library.map((row) => [row.name, row.lines.covered, row.lines.total])).toEqual([
      ['Components', 30, 40],
      ['API types', 0, 0],
      ['React wrappers', 5, 5],
      ['Vue wrappers', 0, 0],
      ['Lit entry', 0, 0],
      ['React, Vue and Lit, shared', 0, 0],
      ['Entries, texts, themes', 0, 0],
      ['All', 35, 45],
    ]);
    expect(library.at(-1)).toMatchObject({
      branches: { covered: 10, total: 20 },
      functions: { covered: 5, total: 10 },
    });
    expect(components.map((row) => [row.name, row.lines.covered, row.lines.total])).toEqual([
      ['button', 10, 20],
      ['shared/combo', 20, 20],
    ]);
  });
});

describe('apiStatistics', () => {
  it('counts what the elements declare, and the components', () => {
    const manifest = {
      modules: [{
        declarations: [
          { formAssociated: true, members: [{}, {}], events: [{}], slots: [{}], cssParts: [{}, {}, {}] },
          { members: [{}] },
        ],
      }],
    };

    expect(apiStatistics(manifest, { components: [{}, {}] }, { components: [{}] })).toEqual({
      elements: 2,
      formAssociated: 1,
      properties: 3,
      events: 1,
      slots: 1,
      parts: 3,
      reactComponents: 2,
      vueComponents: 1,
    });
  });
});

describe('developmentDependencies', () => {
  it('lists what the folders declare, by name, with the installed versions', () => {
    write('package.json', JSON.stringify({ devDependencies: { vite: '^8.4.0', typescript: '7.1.1-rc' } }));
    write('node_modules/vite/package.json', JSON.stringify({ version: '8.4.1' }));
    write('root/package.json', JSON.stringify({ devDependencies: { biome: '2.5.15' } }));
    write('root/node_modules/typescript/package.json', JSON.stringify({ version: '7.1.1-rc' }));

    expect(developmentDependencies([root, join(root, 'root')])).toEqual([
      { name: 'biome', declared: '2.5.15', installed: '', usedFor: '' },
      { name: 'typescript', declared: '7.1.1-rc', installed: '7.1.1-rc', usedFor: dependencyUses['typescript'] },
      { name: 'vite', declared: '^8.4.0', installed: '8.4.1', usedFor: dependencyUses['vite'] },
    ]);
  });

  it('says what every development dependency of the project is used for, and of no other', () => {
    const packageFolder = join(import.meta.dirname, '../../..');
    const names = developmentDependencies([packageFolder, join(packageFolder, '../..')]).map((each) => each.name);

    expect(Object.keys(dependencyUses).sort()).toEqual(names.sort());
  });
});

describe('entryHooks', () => {
  it('counts the exports named like a hook, each once', () => {
    write(
      'dist/react.js',
      'export { a as Button, b as useDialogs, useToasts };\nexport { c as user, b as useDialogs };\n',
    );

    expect(entryHooks(join(root, 'dist'), 'react.js')).toBe(2);
  });
});

describe('entrySizes', () => {
  it('counts an entry with the files it imports, each once', () => {
    const files = {
      'button.js': 'import { a } from "./chunk-a.js";\nimport "./app-root.js";\nimport { b } from "react";\n',
      'app-root.js': 'import { a } from "./chunk-a.js";\n',
      'chunk-a.js': 'export const a = 1;\n',
    };

    for (const [file, text] of Object.entries(files)) {
      write(`dist/${file}`, text);
    }

    const [button, ...others] = entrySizes(join(root, 'dist'));

    expect(others).toEqual([]);
    expect(button).toMatchObject({ name: 'picoui/button', bytes: Object.values(files).join('').length });
    expect(button!.gzip).toBeGreaterThan(0);
  });
});
