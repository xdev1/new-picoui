import { globSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const PACKAGES = join(import.meta.dirname, '../../packages');
const SHARED = 'app-api';

// The demo apps' package too: the file center is an app of the shell.
const DEMO_APPS = '../../picoui-demo-apps';

const folders = [...globSync('*/package.json', { cwd: PACKAGES }).map(dirname), DEMO_APPS];
const manifestOf = (folder: string) => JSON.parse(readFileSync(join(PACKAGES, folder, 'package.json'), 'utf8'));
const names = ['pico-apps', ...folders.map((folder) => manifestOf(folder).name as string)];

const importsOf = (file: string) =>
  [...readFileSync(file, 'utf8').matchAll(/(?:\bfrom|\bimport)\s*\(?\s*'([^']+)'/g)].map((match) => match[1]!);

// What makes an app one that may be built and installed on its own.
describe.each(folders)('The package %s', (folder) => {
  const root = join(PACKAGES, folder);
  const { dependencies = {}, devDependencies = {}, peerDependencies = {} } = manifestOf(folder);
  const files = globSync('src/**/*.{ts,tsx}', { cwd: root }).map((file) => join(root, file));
  const forbidden = names.filter((name) => name !== SHARED);

  it('has sources to check', () => {
    expect(files.flatMap(importsOf)).not.toHaveLength(0);
  });

  it('imports neither the shell nor another app', () => {
    const wrong = files.flatMap((file) =>
      importsOf(file)
        .filter((path) =>
          path.startsWith('.')
            ? relative(root, join(dirname(file), path)).startsWith('..')
            : forbidden.some((name) => path === name || path.startsWith(`${name}/`))
        )
        .map((path) => `${relative(root, file)}: ${path}`)
    );

    expect(wrong).toEqual([]);
  });

  it('depends on neither of them', () => {
    const all = Object.keys({ ...dependencies, ...devDependencies, ...peerDependencies });

    expect(all.filter((name) => forbidden.includes(name))).toEqual([]);
  });
});
