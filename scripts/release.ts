// Makes a release (`npm run release -- 1.2.3`), by the steps of `packages/picoui/CONVENTIONS.md`, "Versions": the
// versions, every check, the release's commit and its tag, then the next `-SNAPSHOT` as a commit of its own. It neither
// publishes nor pushes (neither can be undone): it prints the commands for that. When something fails before the first
// commit, the files are as they were.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Manifest = { version: string; private?: boolean };
type Lock = { version: string; packages: Record<string, { version?: string }> };

const ROOT = join(import.meta.dirname, '..');
const BRANCH = 'main';
const ROOT_MANIFEST = 'package.json';
const PACKAGE = 'packages/picoui';
const PACKAGE_MANIFEST = `${PACKAGE}/package.json`;
const LOCK = 'package-lock.json';

const files = [ROOT_MANIFEST, PACKAGE_MANIFEST, LOCK];
const checks = ['format:check', 'build', 'typecheck', 'test', 'test:browser'];

const read = (file: string) => readFileSync(join(ROOT, file), 'utf8');
const write = (file: string, content: string) => writeFileSync(join(ROOT, file), content);
const writeJson = (file: string, value: unknown) => write(file, `${JSON.stringify(value, null, 2)}\n`);

const git = (...args: string[]) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();

function stop(message: string): never {
  console.error(`\nNo release: ${message}`);
  process.exit(1);
}

// The version of the root and of the package, also in the lock file. Only a release is not private.
function setVersion(version: string, isPrivate: boolean): void {
  const root = JSON.parse(read(ROOT_MANIFEST)) as Manifest;
  const { version: _version, private: _private, ...rest } = JSON.parse(read(PACKAGE_MANIFEST)) as Manifest & {
    name: string;
  };
  const { name, ...others } = rest;
  const lock = JSON.parse(read(LOCK)) as Lock;

  lock.version = version;
  lock.packages['']!.version = version;
  lock.packages[PACKAGE]!.version = version;

  writeJson(ROOT_MANIFEST, { ...root, version });
  writeJson(PACKAGE_MANIFEST, { name, version, ...(isPrivate ? { private: true } : {}), ...others });
  writeJson(LOCK, lock);
}

// After a release the next patch, after a pre-release (`1.2.0-beta.1`) the version it leads to.
function nextVersion(version: string): string {
  const [release = '', label] = version.split('-');
  const [major, minor, patch] = release.split('.');

  return label === undefined ? `${major}.${minor}.${Number(patch) + 1}-SNAPSHOT` : `${release}-SNAPSHOT`;
}

function commit(message: string): void {
  git('add', ...files);
  git('commit', '-m', message);
}

const [version = ''] = process.argv.slice(2);
const tag = `v${version}`;
const label = /^\d+\.\d+\.\d+(?:-(alpha|beta|rc)\.\d+)?$/.exec(version);

if (label === null) {
  stop(`"${version}" is no version. For example: npm run release -- 1.2.3 (or 1.2.3-beta.1)`);
}

if (git('branch', '--show-current') !== BRANCH) {
  stop(`the branch is not "${BRANCH}".`);
}

if (git('status', '--porcelain') !== '') {
  stop('there are changes that are not committed.');
}

if (git('tag', '--list', tag) !== '') {
  stop(`there is a tag ${tag} already.`);
}

const before = files.map((file) => [file, read(file)] as const);

// Ctrl+C ends the check that runs, not this script: it still puts the files back.
process.on('SIGINT', () => {});

try {
  setVersion(version, false);

  for (const check of checks) {
    console.log(`\n--- ${check}`);
    execFileSync('npm', ['run', check], { cwd: ROOT, stdio: 'inherit' });
  }

  // A check that writes a file (the route tree) would leave a change behind.
  const others = git('diff', '--name-only').split('\n').filter((file) => file !== '' && !files.includes(file));

  if (others.length > 0) {
    throw new Error(`the checks changed other files: ${others.join(', ')}`);
  }

  commit(`Release ${tag}`);
} catch (error) {
  git('reset', '--quiet', '--', ...files);
  before.forEach(([file, content]) => write(file, content));
  stop(`${error instanceof Error ? error.message : String(error)}\nThe versions are as they were.`);
}

git('tag', '-a', tag, '-m', `Release ${tag}`);

const next = nextVersion(version);

setVersion(next, true);
commit(`Start v${next}`);

// A pre-release under a tag of its own: `npm install picoui` stays at the last release.
const distTag = label[1] === undefined ? '' : ` --tag ${label[1]}`;

console.log(`
Released ${tag} (a commit and its tag), then started v${next}. To publish it and to push:

  git checkout ${tag} && npm run build && npm publish -w picoui${distTag}
  git checkout ${BRANCH} && git push --follow-tags
`);
