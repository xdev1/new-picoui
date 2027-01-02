// The project's statistics (`npm run stats`): its lines of code, what its API has, its tests and the sizes of
// what it ships, as one file, `.generated/stats/stats.json`. The explorer's home shows them, and only while
// they are up to date: the file has the fingerprint of the sources it was measured from (`sourceFingerprint`), which
// the explorer's server compares with the sources as they are (`currentStatistics`). After a change of a source
// it gives only what is counted at once (`quickStatistics`), from the sources as they are (`shownStatistics`).
//
// The command builds the library and runs every test (and again, for their coverage), so it takes a few minutes.
// It has no relative import, so the Vite config and the tests import its functions.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import sloc from 'sloc';

export type {
  ApiStatistics,
  Coverage,
  CoverageCount,
  CoverageSummary,
  DevelopmentDependency,
  EntrySize,
  LineCount,
  QuickStatistics,
  Statistics,
  TestStatistics,
};
export {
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
};

/** The lines of some files: those of code, those of comments, and all (with the empty ones). */
type LineCount = {
  readonly name: string;
  readonly files: number;
  readonly source: number;
  readonly comment: number;
  readonly total: number;
};

/** What the library's API has. */
type ApiStatistics = {
  readonly elements: number;
  readonly formAssociated: number;
  readonly properties: number;
  readonly events: number;
  readonly slots: number;
  readonly parts: number;
  readonly reactComponents: number;
  readonly vueComponents: number;
};

/** A run of tests. */
type TestStatistics = {
  readonly name: string;
  readonly files: number;
  readonly tests: number;
  readonly passed: number;
};

/** Of some lines, branches or functions: how many the tests ran, and all. */
type CoverageCount = {
  readonly covered: number;
  readonly total: number;
};

/** How much of some files the tests ran. */
type Coverage = {
  readonly name: string;
  readonly lines: CoverageCount;
  readonly branches: CoverageCount;
  readonly functions: CoverageCount;
};

/** A built entry with everything it loads, as it ships and compressed (gzip), in bytes. */
type EntrySize = {
  readonly name: string;
  readonly bytes: number;
  readonly gzip: number;
};

/** A development dependency: the version its `package.json` declares, and the one installed (`''`: none). */
type DevelopmentDependency = {
  readonly name: string;
  readonly declared: string;
  readonly installed: string;
  /** What the project uses it for (`''`: not said yet). */
  readonly usedFor: string;
};

/** What is counted at once, without a build and without a test run. */
type QuickStatistics = {
  /** The fingerprint of the sources they were measured from. */
  readonly fingerprint: string;
  readonly version: string;
  /** The whole project by its parts, the last row their sum. */
  readonly project: readonly LineCount[];
  /** The library by its parts, the last row their sum. */
  readonly library: readonly LineCount[];
  /** The library's components, a row per folder. */
  readonly components: readonly LineCount[];
  readonly api: ApiStatistics;
  readonly explorer: { readonly pages: number; readonly examples: number; readonly agentNotes: number };
  readonly texts: { readonly keys: number; readonly languages: number };
  readonly runtimeDependencies: number;
  /** The optional peer dependencies, by their packages' names. */
  readonly optionalPeerDependencies: readonly string[];
  /** The development dependencies of the package and of the repository's root, by name. */
  readonly developmentDependencies: readonly DevelopmentDependency[];
};

/** All of them: also what needs the built library and a run of every test. */
type Statistics = QuickStatistics & {
  /** The day they were measured (`2026-12-19`). */
  readonly date: string;
  /** The hooks the React entry and the composables the Vue entry export (`use…`). */
  readonly hooks: { readonly react: number; readonly vue: number };
  readonly tests: readonly TestStatistics[];
  /**
   * How much of the library every test together ran: the library by its parts (the last row all of it), and its
   * components, a row per folder; the names are those of `library` and `components`.
   */
  readonly coverage: { readonly library: readonly Coverage[]; readonly components: readonly Coverage[] };
  readonly sizes: readonly EntrySize[];
};

const STATISTICS_FILE = '.generated/stats/stats.json';

// The packages beside this one that have demo apps, found like the explorer finds them: by their `demo-apps.ts`, which
// here must export `demoApps` (a file with only links to sites has no app of its own). As paths from this package.
function demoPackagesOf(root: string): string[] {
  return readdirSync(join(root, '..'))
    .filter((name) => {
      const file = join(root, '..', name, 'demo-apps.ts');

      return existsSync(file) && /export \{[^}]*\bdemoApps\b/.test(readFileSync(file, 'utf8'));
    })
    .sort()
    .map((name) => `../${name}`);
}

// The repository's root, which has the workspace's `package.json`, its lock file and `node_modules`.
const REPOSITORY = '../..';

// What the statistics are measured from, in the package's folder: a change of any file in these is a change of the
// fingerprint.
const sources = [
  'src',
  'locales',
  'scripts',
  'package.json',
  'vite.config.ts',
  'vite.umd.config.ts',
  `${REPOSITORY}/package.json`,
  `${REPOSITORY}/package-lock.json`,
];

// Folders that are no sources: what is installed and what tools write.
const noSources = ['node_modules', '.generated', 'dist', '.git'];

/**
 * The fingerprint of the package's sources (and the demo apps' packages'): a hash of their paths and contents. The same
 * as long as no source file changed, came or went.
 */
function sourceFingerprint(root: string): string {
  const hash = createHash('sha256');

  for (const path of [...sources, ...demoPackagesOf(root)].flatMap((source) => filesOf(root, source))) {
    hash.update(path).update('\0').update(readFileSync(join(root, path))).update('\0');
  }

  return hash.digest('hex').slice(0, 32);
}

// The files of a source: itself, or all in its folder, in a fixed order.
function filesOf(root: string, source: string): string[] {
  if (!existsSync(join(root, source))) {
    return [];
  }

  if (!statSync(join(root, source)).isDirectory()) {
    return [source];
  }

  return readdirSync(join(root, source), { withFileTypes: true })
    .filter((entry) => !noSources.includes(entry.name))
    .flatMap((entry) => {
      const path = `${source}/${entry.name}`;

      return entry.isDirectory() ? filesOf(root, path) : [path];
    })
    .sort();
}

/**
 * The statistics as the command wrote them, as JSON; `undefined` when there are none, or when a source changed
 * since.
 */
function currentStatistics(root: string, fingerprint = sourceFingerprint(root)): string | undefined {
  const file = join(root, STATISTICS_FILE);

  if (!existsSync(file)) {
    return undefined;
  }

  const text = readFileSync(file, 'utf8');
  const measured = JSON.parse(text) as Statistics;

  return measured.fingerprint === fingerprint ? text : undefined;
}

// The quick statistics counted last, as JSON: counted once per change of the sources, not per request.
let countedLast: { readonly root: string; readonly fingerprint: string; readonly text: string } | undefined;

/**
 * What the explorer shows, as JSON: the statistics as the command wrote them while they are up to date, else
 * the quick ones of the sources as they are; `undefined` where these cannot be counted either.
 */
function shownStatistics(root: string): string | undefined {
  const fingerprint = sourceFingerprint(root);
  const current = currentStatistics(root, fingerprint);

  if (current !== undefined) {
    return current;
  }

  if (countedLast?.root !== root || countedLast.fingerprint !== fingerprint) {
    const quick = quickStatistics(root, fingerprint);

    if (quick === undefined) {
      return undefined;
    }

    countedLast = { root, fingerprint, text: JSON.stringify(quick) };
  }

  return countedLast.text;
}

// The parts of the library, by their folders in `src/main/`; a file in none of them is one of "Entries, texts, themes".
const libraryParts = [
  { name: 'Components', folder: 'src/main/components/' },
  { name: 'API types', folder: 'src/main/api/' },
  { name: 'React wrappers', folder: 'src/main/react/' },
  { name: 'Vue wrappers', folder: 'src/main/vue/' },
  { name: 'Lit entry', folder: 'src/main/lit/' },
  { name: 'React, Vue and Lit, shared', folder: 'src/main/wrappers/' },
] as const;

const otherLibraryPart = 'Entries, texts, themes';

// The parts of the project, by their folders.
const projectParts = [
  { name: 'Library', folder: 'src/main/' },
  { name: 'Tests', folder: 'src/test/' },
  { name: 'Explorer', folder: 'src/explorer/' },
  { name: 'Scripts', folder: 'scripts/' },
] as const;

const libraryPartNames = [...libraryParts.map((part) => part.name), otherLibraryPart];

const LIBRARY = 'src/main/';
const COMPONENTS = 'src/main/components/';

// The part of the library a file of it belongs to.
function libraryPartOf(path: string): string {
  return libraryParts.find((part) => path.startsWith(part.folder))?.name ?? otherLibraryPart;
}

// A folder of components with parts of their own inside: `shared/combo`, `shared/date-picker`.
const nestedComponents = ['shared'];

// The component a file belongs to: its folder below `components/`; one level deeper where the folder holds parts of
// their own (the rest of it under the folder's name).
function componentOf(path: string): string {
  const [folder = '', sub, ...rest] = path.slice(COMPONENTS.length).split('/');

  return nestedComponents.includes(folder) && sub !== undefined && rest.length > 0 ? `${folder}/${sub}` : folder;
}

/** The lines of code of the project, of the library and of its components. */
function lineStatistics(root: string): Pick<Statistics, 'project' | 'library' | 'components'> {
  const demoPackages = demoPackagesOf(root);
  const counted = ['src', 'scripts', ...demoPackages]
    .flatMap((source) => filesOf(root, source))
    // `extensions` is typed as its own names; any extension is checked against it.
    .filter((path) => (sloc.extensions as readonly string[]).includes(extname(path).slice(1)))
    .map((path) => ({ path, ...sloc(readFileSync(join(root, path), 'utf8'), extname(path).slice(1)) }));

  const sum = (name: string, items: typeof counted): LineCount => ({
    name,
    files: items.length,
    source: items.reduce((total, item) => total + item.source, 0),
    comment: items.reduce((total, item) => total + item.comment, 0),
    total: items.reduce((total, item) => total + item.total, 0),
  });

  const within = (folder: string) => counted.filter((item) => item.path.startsWith(folder));
  const library = within(LIBRARY);
  const components = within(COMPONENTS);

  return {
    project: [
      ...[
        ...projectParts.map((part) => sum(part.name, within(part.folder))),
        sum('Demo apps', demoPackages.flatMap((folder) => within(`${folder}/`))),
      ].filter((row) => row.files > 0),
      sum('All', counted),
    ],
    library: [
      ...libraryPartNames.map((name) => sum(name, library.filter((item) => libraryPartOf(item.path) === name))),
      sum('All', library),
    ],
    components: [...new Set(components.map((item) => componentOf(item.path)))]
      .sort()
      .map((name) => sum(name, components.filter((item) => componentOf(item.path) === name))),
  };
}

// What the statistics read of the files of `npm run elements`.
type ElementsManifest = {
  readonly modules: readonly {
    readonly declarations: readonly {
      readonly formAssociated?: boolean;
      readonly members?: readonly unknown[];
      readonly events?: readonly unknown[];
      readonly slots?: readonly unknown[];
      readonly cssParts?: readonly unknown[];
    }[];
  }[];
};

type ComponentsFile = { readonly components: readonly unknown[] };

/** What the API has, from the files of `npm run elements`: the elements' manifest, the React and the Vue components. */
function apiStatistics(manifest: ElementsManifest, react: ComponentsFile, vue: ComponentsFile): ApiStatistics {
  const elements = manifest.modules.flatMap((module) => module.declarations);
  const count = (key: 'members' | 'events' | 'slots' | 'cssParts') =>
    elements.reduce((total, element) => total + (element[key]?.length ?? 0), 0);

  return {
    elements: elements.length,
    formAssociated: elements.filter((element) => element.formAssociated === true).length,
    properties: count('members'),
    events: count('events'),
    slots: count('slots'),
    parts: count('cssParts'),
    reactComponents: react.components.length,
    vueComponents: vue.components.length,
  };
}

// The built entries whose sizes are shown, by their files in `dist/`.
const sizedEntries = [
  { name: 'picoui (the main entry)', file: 'index.js' },
  { name: 'picoui/all (every element)', file: 'all.js' },
  { name: 'picoui/button', file: 'button.js' },
  { name: 'picoui/text-field', file: 'text-field.js' },
  { name: 'picoui/date-picker', file: 'date-picker.js' },
  { name: 'picoui/data-table', file: 'data-table.js' },
  { name: 'picoui/react', file: 'react.js' },
  { name: 'picoui/vue', file: 'vue.js' },
  { name: 'picoui/lit', file: 'lit.js' },
  { name: 'picoui/themes', file: 'themes.js' },
  { name: 'picoui.umd.js (for a script tag)', file: 'picoui.umd.js' },
] as const;

/**
 * The sizes of the built entries in the folder `dist`, each with every file of the build it imports (not React,
 * Vue and Lit, which the app has).
 */
function entrySizes(dist: string): EntrySize[] {
  // The files an entry loads: itself and, in turn, what each imports from its folder.
  const loaded = (file: string, seen: Set<string>): Set<string> => {
    if (seen.has(file)) {
      return seen;
    }

    seen.add(file);

    for (const [, imported] of readFileSync(join(dist, file), 'utf8').matchAll(/(?:from|import)\s*"\.\/([^"]+)"/g)) {
      loaded(imported!, seen);
    }

    return seen;
  };

  return sizedEntries.filter((entry) => existsSync(join(dist, entry.file))).map((entry) => {
    // The UMD file is one file, and a text in it that looks like an import is none.
    const files = entry.file.endsWith('.umd.js') ? [entry.file] : [...loaded(entry.file, new Set())];
    const contents = files.map((file) => readFileSync(join(dist, file)));

    return {
      name: entry.name,
      bytes: contents.reduce((total, content) => total + content.length, 0),
      gzip: contents.reduce((total, content) => total + gzipSync(content).length, 0),
    };
  });
}

/** How many hooks (Vue: composables) a built entry exports: its exports named `use…`. */
function entryHooks(dist: string, file: string): number {
  const exports = readFileSync(join(dist, file), 'utf8').match(/export\s*\{[^}]*\}/g) ?? [];
  // An export is `name` or `local as name`.
  const names = exports.flatMap((each) => each.slice(each.indexOf('{') + 1, -1).split(',')).map((each) =>
    each.trim().split(/\s+as\s+/).at(-1) ?? ''
  );

  return new Set(names.filter((name) => /^use[A-Z]/.test(name))).size;
}

// What the project uses each development dependency for. A new one gets its line here (a test checks it).
const dependencyUses: Readonly<Record<string, string>> = {
  '@biomejs/biome': 'Sorts the imports',
  '@fontsource-variable/inter': 'The explorer\'s font, Inter, which the default theme names first',
  '@custom-elements-manifest/analyzer': 'Reads the elements\' declarations for the API reference',
  '@testing-library/dom': 'Finds elements and fires events in tests',
  '@testing-library/react': 'Renders the React components in tests',
  '@testing-library/user-event': 'Types and clicks like a user, in the test of the docs\' testing recipe',
  '@types/node': 'The types of Node\'s API, for the scripts and the configs',
  '@types/react': 'React\'s types, for the React wrappers',
  '@types/react-dom': 'The types of React\'s DOM renderer',
  '@types/sloc': 'The types of the line counter',
  '@vitejs/plugin-react': 'The explorer\'s and the tests\' React examples (JSX)',
  '@vitejs/plugin-vue': 'The explorer\'s and the tests\' Vue examples (.vue files)',
  '@vitest/browser-playwright': 'Runs the browser tests in Chromium',
  '@vitest/coverage-v8': 'The tests\' coverage',
  dprint: 'Formats the code',
  jsdom: 'The DOM of the tests that run in Node',
  lit: 'The entry for Lit is built and tested against it',
  marked: 'Renders the explorer\'s Markdown pages',
  playwright: 'Drives Chromium for the browser tests',
  react: 'The React wrappers are built and tested against it',
  'react-dom': 'Renders React in the explorer and the tests',
  'shadow-dom-testing-library': 'Finds elements in shadow roots, in the test of the docs\' testing recipe',
  shiki: 'Highlights the syntax of the explorer\'s sources',
  sloc: 'Counts the lines of code',
  typescript: 'Checks the types, writes the type declarations, reads the types for the API reference',
  vite: 'Builds the library and serves the explorer',
  vitest: 'Runs the tests',
  vue: 'The Vue wrappers are built and tested against it',
  zod: 'A schema library for the form validation\'s tests and examples',
};

/**
 * The development dependencies that the `package.json` files of the given folders declare, by name, each with its
 * installed version: that of the first of these folders that has it in its `node_modules`.
 */
function developmentDependencies(folders: readonly string[]): DevelopmentDependency[] {
  const read = (file: string) =>
    JSON.parse(readFileSync(file, 'utf8')) as {
      version?: string;
      devDependencies?: Record<string, string>;
    };

  const installed = (name: string): string => {
    const file = folders.map((folder) => join(folder, 'node_modules', name, 'package.json')).find((each) =>
      existsSync(each)
    );

    return file === undefined ? '' : read(file).version ?? '';
  };

  return folders
    .filter((folder) => existsSync(join(folder, 'package.json')))
    .flatMap((folder) => Object.entries(read(join(folder, 'package.json')).devDependencies ?? {}))
    .map(([name, declared]) => ({ name, declared, installed: installed(name), usedFor: dependencyUses[name] ?? '' }))
    .sort((one, other) => one.name.localeCompare(other.name));
}

// What the statistics read of Vitest's JSON report.
type TestReport = {
  readonly numTotalTests: number;
  readonly numPassedTests: number;
  readonly numFailedTests: number;
  readonly testResults: readonly unknown[];
};

// Runs a command of the package and ends the script when it fails.
function run(root: string, command: string, args: readonly string[]): void {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });

  if (result.status !== 0) {
    throw new Error(`"${command} ${args.join(' ')}" failed: no statistics written.`);
  }
}

// Runs the tests of some of Vitest's projects and gives their numbers. A run that broke off without a failed test (now
// and then the browser loses its connection to Vitest) is made once more.
function runTests(root: string, name: string, projects: readonly string[]): TestStatistics {
  const report = join('.generated/stats', `tests-${projects[0]}.json`);

  const args = [
    'vitest',
    'run',
    ...projects.flatMap((project) => ['--project', project]),
    '--reporter=default',
    '--reporter=json',
    `--outputFile.json=${report}`,
  ];

  // Its report, `undefined` without one; not the one of an earlier run.
  const attempt = (): { ok: boolean; result: TestReport | undefined } => {
    rmSync(join(root, report), { force: true });

    const { status } = spawnSync('npx', args, { cwd: root, stdio: 'inherit' });

    return {
      ok: status === 0,
      result: existsSync(join(root, report))
        ? JSON.parse(readFileSync(join(root, report), 'utf8')) as TestReport
        : undefined,
    };
  };

  let { ok, result } = attempt();

  if (!ok && (result?.numFailedTests ?? 0) === 0) {
    console.log(`The tests (${name}) broke off without a failed one: once more.`);
    ({ ok, result } = attempt());
  }

  if (!ok || result === undefined) {
    throw new Error(`The tests (${name}) failed: no statistics written.`);
  }

  const { numTotalTests, numPassedTests, testResults } = result;

  return { name, files: testResults.length, tests: numTotalTests, passed: numPassedTests };
}

// The file Vitest's reporter `json-summary` writes (`vite.config.ts`, `coverage`): per file, by its absolute path
// (and under `total` for all), what the tests ran of it.
type CoverageSummary = Readonly<Record<string, Readonly<Record<'lines' | 'branches' | 'functions', CoverageCount>>>>;

const COVERAGE_FILE = '.generated/coverage/coverage-summary.json';

/** The coverage of the library by its parts and of its components, from the summary of its files. */
function coverageStatistics(root: string, summary: CoverageSummary): Statistics['coverage'] {
  const files = Object.entries(summary)
    .filter(([path]) => path !== 'total')
    .map(([path, counts]) => ({ path: relative(resolve(root), path).replaceAll('\\', '/'), counts }))
    .filter((file) => file.path.startsWith(LIBRARY));

  const count = (items: typeof files, kind: 'lines' | 'branches' | 'functions'): CoverageCount => ({
    covered: items.reduce((total, item) => total + item.counts[kind].covered, 0),
    total: items.reduce((total, item) => total + item.counts[kind].total, 0),
  });

  const sum = (name: string, items: typeof files): Coverage => ({
    name,
    lines: count(items, 'lines'),
    branches: count(items, 'branches'),
    functions: count(items, 'functions'),
  });

  const components = files.filter((file) => file.path.startsWith(COMPONENTS));

  return {
    library: [
      ...libraryPartNames.map((name) => sum(name, files.filter((file) => libraryPartOf(file.path) === name))),
      sum('All', files),
    ],
    components: [...new Set(components.map((file) => componentOf(file.path)))]
      .sort()
      .map((name) => sum(name, components.filter((file) => componentOf(file.path) === name))),
  };
}

// Runs every test once more, measuring what of the library they run, and gives the summary. Not the runs that
// count the tests: measuring slows the code down, so a test of a duration may fail here, which fails nothing.
function measureCoverage(root: string): CoverageSummary {
  rmSync(join(root, COVERAGE_FILE), { force: true });
  console.log('The coverage, in a run of its own: a test that fails only here (one of a duration) fails nothing.');
  spawnSync('npx', ['vitest', 'run', '--coverage', '--coverage.reportOnFailure', '--reporter=dot'], {
    cwd: root,
    stdio: 'inherit',
  });

  if (!existsSync(join(root, COVERAGE_FILE))) {
    throw new Error('The tests\' coverage was not measured: no statistics written.');
  }

  return JSON.parse(readFileSync(join(root, COVERAGE_FILE), 'utf8')) as CoverageSummary;
}

// The explorer's pages and their examples, from their Markdown files; and the files of notes for coding agents.
function explorerStatistics(root: string): Statistics['explorer'] {
  const files = filesOf(root, 'src/explorer');
  const pages = files.filter((path) =>
    path.endsWith('.md') && !path.endsWith('.overview.md') && !path.includes('/home/')
  );
  // An example is its markup's block, or its React block where it has no markup.
  const examples = pages.flatMap((path) =>
    readFileSync(join(root, path), 'utf8').match(/^```(html example|tsx example only)/gm) ?? []
  );

  const notes = [
    ...['AGENTS.md', 'CONVENTIONS.md'].filter((file) => existsSync(join(root, file))),
    ...filesOf(root, 'src/main').filter((path) => path.endsWith('/about.md')),
  ];

  return { pages: pages.length, examples: examples.length, agentNotes: notes.length };
}

/**
 * The statistics that need no build and no test run, of the sources as they are; `undefined` without the files
 * of `npm run elements` (the API's numbers are counted from them).
 */
function quickStatistics(root: string, fingerprint = sourceFingerprint(root)): QuickStatistics | undefined {
  const json = <T>(path: string) => JSON.parse(readFileSync(join(root, path), 'utf8')) as T;
  const elements = ['custom-elements.json', 'react.json', 'vue.json'].map((file) => `.generated/elements/${file}`);

  if (!elements.every((file) => existsSync(join(root, file)))) {
    return undefined;
  }

  const packageJson = json<{
    version: string;
    dependencies?: Record<string, string>;
    peerDependenciesMeta?: Record<string, { optional?: boolean }>;
  }>('package.json');
  const locales = filesOf(root, 'locales').filter((path) => path.endsWith('.json'));

  return {
    fingerprint,
    version: packageJson.version,
    ...lineStatistics(root),
    api: apiStatistics(
      json('.generated/elements/custom-elements.json'),
      json('.generated/elements/react.json'),
      json('.generated/elements/vue.json'),
    ),
    explorer: explorerStatistics(root),
    texts: { keys: Object.keys(json<object>('locales/en.json')).length, languages: locales.length },
    runtimeDependencies: Object.keys(packageJson.dependencies ?? {}).length,
    optionalPeerDependencies: Object.entries(packageJson.peerDependenciesMeta ?? {})
      .filter(([, meta]) => meta.optional === true)
      .map(([name]) => name),
    developmentDependencies: developmentDependencies([root, join(root, REPOSITORY)]),
  };
}

// The whole command: builds, tests, measures and writes the file.
function writeStatistics(root: string): void {
  const fingerprint = sourceFingerprint(root);

  mkdirSync(join(root, '.generated/stats'), { recursive: true });

  // The build first: it writes the elements' reference, the examples and `dist/`, which the tests and the sizes need.
  run(root, 'npm', ['run', 'build']);

  const tests = [
    runTests(root, 'jsdom and Node', ['jsdom', 'server']),
    runTests(root, 'Chromium', ['browser']),
  ];
  const coverage = coverageStatistics(root, measureCoverage(root));
  const quick = quickStatistics(root, fingerprint);

  if (quick === undefined) {
    throw new Error('The build wrote no reference of the elements: no statistics written.');
  }

  const statistics: Statistics = {
    ...quick,
    date: new Date().toISOString().slice(0, 10),
    hooks: { react: entryHooks(join(root, 'dist'), 'react.js'), vue: entryHooks(join(root, 'dist'), 'vue.js') },
    tests,
    coverage,
    sizes: entrySizes(join(root, 'dist')),
  };

  // Measured from other sources than it started with: the statistics would never count as up to date.
  if (sourceFingerprint(root) !== fingerprint) {
    throw new Error('A source file changed while the statistics were measured: no statistics written.');
  }

  writeFileSync(join(root, STATISTICS_FILE), `${JSON.stringify(statistics, null, 2)}\n`);
  console.log(`The statistics: ${STATISTICS_FILE}`);
}

if (import.meta.main) {
  writeStatistics(join(import.meta.dirname, '..'));
}
