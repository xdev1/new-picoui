import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, onTestFinished } from 'vitest';

import { pagePackagesOf } from '../../../scripts/examples.js';

it('finds the packages with pages for the explorer beside its own, none without any', () => {
  const packages = mkdtempSync(join(tmpdir(), 'picoui-'));

  onTestFinished(() => rmSync(packages, { recursive: true }));
  ['picoui', 'others', 'charts'].forEach((name) => mkdirSync(join(packages, name)));

  expect(pagePackagesOf(join(packages, 'picoui'))).toEqual([]);

  writeFileSync(join(packages, 'charts/explorer-pages.ts'), '');

  expect(pagePackagesOf(join(packages, 'picoui'))).toEqual([join(packages, 'charts')]);
});
