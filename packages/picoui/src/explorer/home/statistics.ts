import type { Coverage, CoverageCount, LineCount, QuickStatistics, Statistics } from '../../../scripts/stats.js';
import { contentIcons } from '../explorer-page.js';
import { icon } from '../icons.js';

export { loadStatistics, statisticsHtml };

// The home's module "Statistics": the project's numbers as `npm run stats` measured them (its lines of code, its
// API, its tests and their coverage, the sizes of what ships). The explorer's server gives all of them only while
// they are up to date (no source file changed since); else those it counts at once from the sources as they
// are, so the module then has no tests, no coverage and no sizes.

/** The statistics, all or the quick ones; `null` where no server gives them. */
async function loadStatistics(): Promise<Statistics | QuickStatistics | null> {
  // Only the development server gives them: the explorer built as a site asks nobody.
  if (!import.meta.env.DEV) {
    return null;
  }

  try {
    const response = await fetch('/__stats', { cache: 'no-store' });

    return response.ok ? ((await response.json()) as Statistics | QuickStatistics | null) : null;
  } catch {
    return null;
  }
}

const numberFormat = new Intl.NumberFormat('en-US');
const sizeFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const percentFormat = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

const number = (value: number) => numberFormat.format(value);
// The share of what the tests ran; nothing to run (a file of types only): a dash.
const percent = (count: CoverageCount | undefined) =>
  count === undefined || count.total === 0 ? '–' : percentFormat.format(count.covered / count.total);
const kilobytes = (bytes: number) => `${sizeFormat.format(bytes / 1024)} kB`;
const escaped = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// The tiles' icons, CSS images: the stacks' from the pages' navigation, the others Tabler's (MIT): `file-code`,
// `circle-check`, `shield-check`, `package`, `message`.
const tileIcons = {
  elements: contentIcons.vanilla,
  react: contentIcons.react,
  vue: contentIcons.vue,
  code: icon(
    `<path d='M14 3v4a1 1 0 0 0 1 1h4M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2M10 13l-1 2l1 2M14 13l1 2l-1 2'/>`,
  ),
  tests: icon(`<path d='M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M9 12l2 2l4-4'/>`),
  coverage: icon(
    `<path d='M11.46 20.846A12 12 0 0 1 3.5 6A12 12 0 0 0 12 3a12 12 0 0 0 8.5 3a12 12 0 0 1-.09 7.06M15 19l2 2l4-4'/>`,
  ),
  dependencies: icon(`<path d='M12 3l8 4.5v9l-8 4.5l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5M16 5.25l-8 4.5'/>`),
  examples: contentIcons.overview,
  texts: icon(
    `<path d='M8 9h8M8 13h6M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-5 3v-3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z'/>`,
  ),
} as const;

// A tile: its icon (drawn as a mask in the accent, on a light ground of it), one number and what it counts, with a
// note below where it has one.
const tile = (image: string, value: string, label: string, note = '') => `
  <div class="explorer__stat">
    <span class="explorer__stat-icon" aria-hidden="true">
      <span style="mask-image: ${image.replaceAll('"', '&quot;')}"></span>
    </span>
    <span class="explorer__stat-value">${value}</span>
    <span class="explorer__stat-label">${label}</span>
    ${note === '' ? '' : `<span class="explorer__stat-note">${note}</span>`}
  </div>
`;

// A table of numbers: its first column the rows' names, the others numbers at the end of their cells.
const table = (columns: readonly string[], rows: readonly (readonly string[])[], sumRow = false) => `
  <table class="explorer__stat-table"${sumRow ? ' data-sum' : ''}>
    <thead><tr>${columns.map((column) => `<th>${column}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>
  </table>
`;

// A bar as long as a value's share of the largest one: a picture of the number beside it, not read by assistive tech.
const bar = (value: number, largest: number) =>
  `<span class="explorer__stat-bar" aria-hidden="true" style="inline-size: ${
    largest === 0 ? 0 : Math.max(1, Math.round((value / largest) * 100))
  }%"></span>`;

// The lines of some parts, with a bar per row; `sumRow`: the last row is their sum (no bar). With `coverage` (the
// parts' by their names), a column of how many of a part's lines the tests ran.
function linesTable(
  first: string,
  rows: readonly LineCount[],
  sumRow: boolean,
  coverage?: readonly Coverage[],
): string {
  const parts = sumRow ? rows.slice(0, -1) : rows;
  const largest = Math.max(0, ...parts.map((row) => row.source));

  return table(
    [first, 'Files', 'Code', 'Comments', ...(coverage === undefined ? [] : ['Coverage']), ''],
    rows.map((row, index) => [
      escaped(row.name),
      number(row.files),
      number(row.source),
      number(row.comment),
      ...(coverage === undefined ? [] : [percent(coverage.find((each) => each.name === row.name)?.lines)]),
      index < parts.length ? bar(row.source, largest) : '',
    ]),
    sumRow,
  );
}

// The parts that only the command measures: the tests, their coverage and the sizes of what ships.
function measuredHtml(measured: Statistics): string {
  const { tests } = measured;
  const covered = measured.coverage.library.at(-1);

  return `
      <ui-heading level="2" class="example-page__heading">Tests</ui-heading>
      ${
    table(
      ['Run in', 'Files', 'Tests', 'Passed'],
      tests.map((run) => [escaped(run.name), number(run.files), number(run.tests), number(run.passed)]),
    )
  }

      <ui-heading level="3" class="example-page__heading">Coverage</ui-heading>
      <p>
        What every test together ran of the library (<code>src/main/</code>), measured by V8 in a run of its own.
      </p>
      ${
    table(
      ['Of the library\'s', 'Run', 'Coverage'],
      (['lines', 'branches', 'functions'] as const).map((kind) => [
        kind[0]!.toUpperCase() + kind.slice(1),
        `${number(covered?.[kind].covered ?? 0)} of ${number(covered?.[kind].total ?? 0)}`,
        percent(covered?.[kind]),
      ]),
    )
  }

      <ui-heading level="2" class="example-page__heading">Sizes</ui-heading>
      <p>
        An entry with everything it loads, without React and Vue: as it ships (not minified: the app's bundler does
        that; the UMD file is), and compressed.
      </p>
      ${
    table(
      ['Entry', 'Size', 'gzip'],
      measured.sizes.map((entry) => [escaped(entry.name), kilobytes(entry.bytes), kilobytes(entry.gzip)]),
    )
  }
  `;
}

/** The module's content; of quick statistics without the tests, the coverage and the sizes. */
function statisticsHtml(statistics: Statistics | QuickStatistics): string {
  const { api, explorer, texts } = statistics;
  // All of them: as the command measured them.
  const measured = 'tests' in statistics ? statistics : undefined;
  const coverage = measured?.coverage;
  const covered = coverage?.library.at(-1);
  const coverageNote = `of the library's lines; ${percent(covered?.branches)} of its branches`;
  const peers = statistics.optionalPeerDependencies;
  const peersNote = peers.length === 0 ? '' : `optional peers: ${escaped(peers.join(', '))}`;
  // React's word is "hook", Vue's "composable".
  const countNote = (count: number | undefined, one: string) =>
    count === undefined ? '' : `${number(count)} ${one}${count === 1 ? '' : 's'}`;
  const library = statistics.library.at(-1);
  // The tests' lines: the project's part of that name.
  const testLines = statistics.project.find((row) => row.name === 'Tests')?.source ?? 0;
  const tests = measured?.tests ?? [];
  const allTests = tests.reduce((total, run) => total + run.tests, 0);
  const failed = allTests - tests.reduce((total, run) => total + run.passed, 0);
  const testsNote = `${failed === 0 ? 'all passed' : `${number(failed)} failed`}, ${number(testLines)} lines of code`;
  const components = statistics.components.toSorted((one, other) => other.source - one.source);

  const intro = measured === undefined
    ? `pico:ui ${escaped(statistics.version)} in numbers, counted from the sources as they are now. Run
        <code>npm run stats</code> for tests, coverage and sizes.`
    : `pico:ui ${escaped(statistics.version)} in numbers, measured on
        ${dateFormat.format(new Date(measured.date))} by <code>npm run stats</code>.`;

  return `
    <div class="example-page explorer__statistics">
      <ui-heading level="1" class="example-page__title">Statistics</ui-heading>
      <p>${intro}</p>
      <div class="explorer__stats">
        ${
    tile(tileIcons.elements, number(api.elements), 'Custom elements', `${number(api.formAssociated)} form-associated`)
  }
        ${
    tile(tileIcons.react, number(api.reactComponents), 'React components', countNote(measured?.hooks.react, 'hook'))
  }
        ${
    tile(tileIcons.vue, number(api.vueComponents), 'Vue components', countNote(measured?.hooks.vue, 'composable'))
  }
        ${
    tile(
      tileIcons.code,
      number(library?.source ?? 0),
      'Lines of library code',
      `in ${number(library?.files ?? 0)} files`,
    )
  }
        ${measured === undefined ? '' : tile(tileIcons.tests, number(allTests), 'Tests', testsNote)}
        ${
    measured === undefined ? '' : tile(tileIcons.coverage, percent(covered?.lines), 'Test coverage', coverageNote)
  }
        ${tile(tileIcons.dependencies, number(statistics.runtimeDependencies), 'Runtime dependencies', peersNote)}
        ${
    tile(
      tileIcons.examples,
      number(explorer.examples),
      'Examples',
      `on ${number(explorer.pages)} pages, in three stacks`,
    )
  }
        ${tile(tileIcons.texts, number(texts.keys), 'Texts', `in ${number(texts.languages)} languages`)}
      </div>

      <ui-heading level="2" class="example-page__heading">Code</ui-heading>
      <p>
        Lines of code and of comments, without the empty ones.
        ${
    measured === undefined
      ? ''
      : 'The coverage: how many of the lines that run (not types, not declarations) every test together ran.'
  }
      </p>
      ${linesTable('Part', statistics.project, true)}
      <ui-heading level="3" class="example-page__heading">The library</ui-heading>
      ${linesTable('Part', statistics.library, true, coverage?.library)}
      <ui-heading level="3" class="example-page__heading">The components</ui-heading>
      <p>A row per folder of <code>src/main/components/</code>, the largest first.</p>
      ${linesTable('Component', components, false, coverage?.components)}

      <ui-heading level="2" class="example-page__heading">API</ui-heading>
      ${
    table(['', 'Count'], [
      ['Custom elements', number(api.elements)],
      ['Their properties', number(api.properties)],
      ['Their events', number(api.events)],
      ['Their slots', number(api.slots)],
      ['Their parts', number(api.parts)],
      ['React components', number(api.reactComponents)],
      ...(measured === undefined ? [] : [['React hooks', number(measured.hooks.react)]]),
      ['Vue components', number(api.vueComponents)],
      ...(measured === undefined ? [] : [['Vue composables', number(measured.hooks.vue)]]),
      ['Files of notes for coding agents', number(explorer.agentNotes)],
    ])
  }

      ${measured === undefined ? '' : measuredHtml(measured)}

      <ui-heading level="2" class="example-page__heading">Development dependencies</ui-heading>
      <p>
        ${number(statistics.developmentDependencies.length)} packages to build, test and show the project; none of
        them ships. The version that <code>package.json</code> declares, and the one installed.
      </p>
      ${
    table(
      ['Package', 'Declared', 'Installed', 'Used for'],
      statistics.developmentDependencies.map((dependency) => [
        escaped(dependency.name),
        escaped(dependency.declared),
        escaped(dependency.installed),
        escaped(dependency.usedFor),
      ]),
    )
  }
    </div>
  `;
}
