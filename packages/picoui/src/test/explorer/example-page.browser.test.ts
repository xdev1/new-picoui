import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { nextTick } from 'vue';

import { decisionsHtml } from '../../explorer/decisions.js';
import { createExplorerPage } from '../../explorer/explorer-page.js';
import { examplePages } from '../../explorer/explorer-pages.js';
import { ExamplePage, overviewHtml, runOverviewDemos } from '../../explorer/react/example-page.js';
import { chooseStack } from '../../explorer/stack.js';
import type {
  CheckboxElement,
  CockpitElement,
  NumberFieldElement,
  TextFieldElement,
  TreeViewElement,
} from '../../main/index.js';
import '../../main/ui/index.js';
import { click, closed, dialogHost, openDialog } from '../components/dialogs/helpers.js';

customElements.define('test-example-page', class extends ExamplePage {});

function mount(page: string, stack: string): HTMLElement {
  document.body.innerHTML = `<test-example-page page="${page}" stack="${stack}"></test-example-page>`;

  return document.querySelector('test-example-page')!;
}

const previewsOf = (page: HTMLElement) => [...page.querySelectorAll('.example-page__preview')];
const sourcesOf = (page: HTMLElement) =>
  [...page.querySelectorAll('.example-page__code')].map((each) => each.textContent);

// The text of a highlighted source.
const textOf = (html: string) => {
  const code = document.createElement('code');

  code.innerHTML = html;

  return code.textContent;
};

describe('a page\'s overview', () => {
  it.each(Object.keys(examplePages))('shows the component of the page "%s": a live demo or a playground', (page) => {
    document.body.innerHTML = `<div class="test-overview">${overviewHtml(page) ?? ''}</div>`;

    const overview = document.querySelector<HTMLElement>('.test-overview')!;
    const demos = [...overview.querySelectorAll('[data-demo]')];

    runOverviewDemos(page, overview);

    expect(demos.length + overview.querySelectorAll('.explorer__playground').length).toBeGreaterThan(0);
    expect(demos.every((demo) => demo.childElementCount > 0)).toBe(true);
    // Every tag of the markup is one the package registers.
    expect(overview.querySelector('[data-demo] :not(:defined)')).toBeNull();
    // In its first section ("Live demo", "Playground"): at most that section's heading is before it.
    const first = overview.querySelector('[data-demo], .explorer__playground')!;
    const headingsBefore = [...overview.querySelectorAll('ui-heading[level="2"]')].filter(
      (heading) => (heading.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    );

    expect(headingsBefore.length).toBeLessThanOrEqual(1);
  });
});

describe('ExamplePage', () => {
  it.each(Object.keys(examplePages))(
    'runs every example of the page "%s" in every stack, with its source',
    async (page) => {
      const examples = examplePages[page]!.filter((block) => block.kind === 'example');
      const vanilla = mount(page, 'vanilla');

      expect(examples.length).toBeGreaterThan(0);
      expect(sourcesOf(vanilla)).toEqual(
        examples.flatMap(({ vanilla }) =>
          vanilla === undefined ? [] : [vanilla.html, ...(vanilla.script === undefined ? [] : [vanilla.script.code])]
        ),
      );
      expect(previewsOf(vanilla).every((preview) => preview.childElementCount > 0)).toBe(true);
      // Every tag of the markup is one the package registers.
      expect(vanilla.querySelector('.example-page__preview :not(:defined)')).toBeNull();

      const react = mount(page, 'react');

      expect(sourcesOf(react)).toEqual(
        examples.flatMap(({ react: example }) => example === undefined ? [] : [example.code]),
      );
      await vi.waitFor(() => expect(previewsOf(react).every((preview) => preview.childElementCount > 0)).toBe(true));

      const warn = vi.spyOn(console, 'warn');
      const vue = mount(page, 'vue');

      onTestFinished(() => warn.mockRestore());
      expect(sourcesOf(vue)).toEqual(
        examples.flatMap(({ vue: example }) => example === undefined ? [] : example.highlighted.map(textOf)),
      );
      expect(sourcesOf(vue).filter((source) => !source.startsWith('<!-- ')))
        .toEqual(examples.flatMap(({ vue: example }) => example === undefined ? [] : [example.code]));
      expect(previewsOf(vue)).toHaveLength(examples.filter((example) => example.vue !== undefined).length);
      expect(previewsOf(vue).every((preview) => preview.childElementCount > 0)).toBe(true);
      expect(vue.querySelector('.example-page__preview :not(:defined)')).toBeNull();
      // Vue names a wrong prop, an unknown component and an error of a render there.
      await nextTick();
      expect(warn).not.toHaveBeenCalled();
      vue.remove();
      expect(previewsOf(vue).every((preview) => preview.childElementCount === 0)).toBe(true);
    },
  );

  const outputOf = (preview: HTMLElement) => preview.querySelector('output')!.textContent;

  // What the user's typing does: the inner input's text and its event.
  const type = (field: Element, text: string): void => {
    const input = field.shadowRoot!.querySelector('input')!;

    input.value = text;
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  };

  describe('with Vue', () => {
    const viewOf = (page: string, id: string) =>
      mount(page, 'vue').querySelector(`[data-view="${id}"]`)!.querySelector<HTMLElement>('.example-page__preview')!;

    // The elements of one of the Vue components, by the name in its internal tag.
    const elementsOf = <E extends HTMLElement>(root: ParentNode, name: string) =>
      [...root.querySelectorAll<E>('*')].filter((each) => each.localName.startsWith(`internal-${name}-`));

    const textFieldOf = (root: ParentNode) => elementsOf<TextFieldElement>(root, 'text-field')[0]!;
    const buttonsOf = (root: ParentNode) => elementsOf(root, 'button');

    it('binds a field by v-model', async () => {
      const preview = viewOf('inputs', 'value');

      type(textFieldOf(preview), 'Grace');
      await vi.waitFor(() => expect(outputOf(preview)).toBe('Grace'));
    });

    it('keeps a number field without a value empty', async () => {
      const preview = viewOf('inputs', 'number');
      const [amount] = elementsOf<NumberFieldElement>(preview, 'number-field');

      expect(amount!.value).toBe(1250);
      type(amount!, '');
      await vi.waitFor(() => expect(outputOf(preview)).toBe('none'));
      expect(amount!.value).toBeNull();
    });

    it('shows the error of the app until the value changes', async () => {
      const userName = textFieldOf(viewOf('inputs', 'errors-of-the-app'));

      type(userName, 'admin');
      await vi.waitFor(() => expect(userName.validationMessage).toBe('This user name is taken.'));
      type(userName, 'ada');
      await vi.waitFor(() => expect(userName.validationMessage).toBe(''));
    });

    it('submits a form only when its fields are valid', async () => {
      const preview = viewOf('checkbox', 'in-a-form');
      const form = preview.querySelector('form')!;

      form.requestSubmit();
      await nextTick();
      expect(outputOf(preview)).toBe('nothing yet');

      elementsOf<CheckboxElement>(preview, 'checkbox')[0]!.shadowRoot!.querySelector('input')!.click();
      form.requestSubmit();
      await vi.waitFor(() => expect(outputOf(preview)).toBe('{"consent":"given"}'));
    });

    it('follows the choice and the expanded nodes of a tree view', async () => {
      const selection = viewOf('tree-view', 'selection');
      const [tree] = elementsOf<TreeViewElement>(selection, 'tree-view');

      tree!.shadowRoot!.querySelector<HTMLElement>('[role="treeitem"] > *')!.click();
      await vi.waitFor(() => expect(outputOf(selection)).toBe(tree!.nodes[0]!.id));

      const expanded = viewOf('tree-view', 'expanded-nodes');

      buttonsOf(expanded)[0]!.click();
      await vi.waitFor(() => expect(outputOf(expanded)).toBe('5'));
    });

    it('renders a component into a dialog, anew for the next one', async () => {
      const preview = viewOf('dialogs', 'form');

      for (const name of ['Ada', 'Grace']) {
        buttonsOf(preview)[0]!.click();
        await openDialog();

        const field = await vi.waitFor(() => {
          const found = textFieldOf(dialogHost()!);

          expect(found).toBeDefined();

          return found;
        });

        expect(field.value).toBe('');
        type(field, name);
        await click('OK');
        await vi.waitFor(() => expect(outputOf(preview)).toBe(name));
        await closed();
      }
    });

    it('ends a `using` of a scope after its last dialog', async () => {
      const preview = viewOf('dialogs', 'scope');

      buttonsOf(preview)[0]!.click();
      await openDialog();
      await click('Cancel');
      await vi.waitFor(() => expect(outputOf(preview)).toBe('Canceled'));
      await closed();
    });

    it('shows a toast with content of Vue', async () => {
      const preview = viewOf('toasts', 'content');

      buttonsOf(preview)[0]!.click();
      await vi.waitFor(() => expect(preview.querySelector('strong')?.textContent).toBe('report.pdf'));
    });

    it('renders the cells of a table by a slot', async () => {
      const preview = viewOf('data-table', 'cells');

      await vi.waitFor(() => expect(elementsOf(preview, 'badge')).toHaveLength(5));
      expect(['Active', 'Inactive']).toContain(elementsOf(preview, 'badge')[0]!.textContent);
    });

    it('opens and closes the items of the cockpit', async () => {
      const preview = viewOf('cockpit', 'open-items');
      const [cockpit] = elementsOf<CockpitElement>(preview, 'cockpit');

      cockpit!.dispatchEvent(new CustomEvent('navigate', { cancelable: true, detail: { id: 'roles', href: '' } }));
      await vi.waitFor(() => expect([cockpit!.active, cockpit!.open]).toEqual(['roles', ['home', 'time', 'roles']]));
      cockpit!.dispatchEvent(new CustomEvent('close', { detail: { id: 'roles' } }));
      await vi.waitFor(() => expect([cockpit!.active, cockpit!.open]).toEqual(['time', ['home', 'time']]));
    });
  });

  it('shows the same page header in every stack', async () => {
    const headings = (page: HTMLElement) =>
      previewsOf(page).map((preview) =>
        [...preview.querySelectorAll('*')].find((each) => each.shadowRoot?.querySelector('[part="heading"]'))
          ?.shadowRoot?.querySelector('[part="heading"]')?.textContent
      );

    expect(headings(mount('page-header', 'vanilla'))).toEqual(Array(5).fill('Supervisory Board'));

    const react = mount('page-header', 'react');

    await vi.waitFor(() => expect(headings(react)).toEqual(Array(5).fill('Supervisory Board')));
    expect(headings(mount('page-header', 'vue'))).toEqual(Array(5).fill('Supervisory Board'));
  });

  it('is shown by the explorer\'s page one view at a time, the introduction above each, the same one in every stack', () => {
    const content = (stack: string) => `<test-example-page page="page-header" stack="${stack}"></test-example-page>`;
    const page = createExplorerPage({
      id: 'page-header',
      title: 'Page header',
      vanilla: content('vanilla'),
      components: { react: content('react'), vue: content('vue') },
      api: '',
    });

    document.body.replaceChildren(page.element);
    onTestFinished(page.destroy);

    // The stack is the explorer's: back to the custom elements.
    onTestFinished(() => chooseStack('vanilla'));

    const shown = () =>
      [...page.element.querySelectorAll<HTMLElement>('[data-view]')]
        .filter((view) => view.checkVisibility())
        .map((view) => view.dataset['label']);

    expect(shown()).toEqual(['Title']);

    page.choose(['badges']);
    expect(shown()).toEqual(['Badges']);
    expect(page.hash()).toBe('#page-header/badges');
    expect(page.side('vanilla').querySelector('.example-page__title')!.checkVisibility()).toBe(true);

    for (const stack of ['react', 'vue'] as const) {
      chooseStack(stack);
      expect(shown()).toEqual(['Badges']);
      expect(page.side(stack).checkVisibility()).toBe(true);
      expect(page.hash()).toBe('#page-header/badges');
    }
  });

  it('opens with a page\'s overview, the first item of its navigation, and gives the examples a segment each', async () => {
    const page = createExplorerPage({
      id: 'page-header',
      title: 'Page header',
      overview: '<p class="test-overview">What it is for.</p>',
      vanilla: '<test-example-page page="page-header" stack="vanilla"></test-example-page>',
      components: { react: '', vue: '' },
      api: '',
    });

    document.body.replaceChildren(page.element);
    onTestFinished(page.destroy);

    const overview = page.side('overview');
    const shown = () =>
      [...page.element.querySelectorAll<HTMLElement>('[data-view]')]
        .filter((view) => view.checkVisibility())
        .map((view) => view.dataset['label']);

    expect(overview.querySelector('.test-overview')!.checkVisibility()).toBe(true);
    expect(page.hash()).toBe('#page-header');
    expect(shown()).toEqual([]);

    const tree = page.element.querySelector('ui-nav-tree')!;

    // The navigation follows the sides' parts a frame later.
    await vi.waitFor(() => expect(tree.items[1]).toMatchObject({ label: 'Title', href: '#page-header/title' }));
    expect(tree.items[0]).toMatchObject({ id: 'overview', label: 'Overview', href: '#page-header' });

    page.choose(['title']);
    expect(shown()).toEqual(['Title']);
    expect(overview.checkVisibility()).toBe(false);
    expect(page.hash()).toBe('#page-header/title');

    page.choose(['badges']);
    expect(shown()).toEqual(['Badges']);
    expect(page.hash()).toBe('#page-header/badges');

    page.choose([]);
    expect(overview.checkVisibility()).toBe(true);
    expect(page.hash()).toBe('#page-header');
  });

  it('lists the sections of a page\'s overview as its parts, each after `overview` in the hash', async () => {
    const page = createExplorerPage({
      id: 'page-header',
      title: 'Page header',
      overview: `
        <div class="example-page">
          <ui-heading level="1" class="example-page__title">Page header</ui-heading>
          <ui-heading level="2" class="example-page__heading">Playground</ui-heading>
          <ui-heading level="2" class="example-page__heading">When to use</ui-heading>
          <ui-heading level="3" class="example-page__heading">When not</ui-heading>
        </div>
      `,
      vanilla: '<test-example-page page="page-header" stack="vanilla"></test-example-page>',
      components: { react: '', vue: '' },
      api: '',
    });

    document.body.replaceChildren(page.element);
    onTestFinished(page.destroy);

    const tree = page.element.querySelector('ui-nav-tree')!;

    await vi.waitFor(() =>
      expect(tree.items.slice(0, 3)).toMatchObject([
        { id: 'overview/playground', label: 'Playground', href: '#page-header', folder: 'Overview' },
        { id: 'overview/when-to-use', label: 'When to use', href: '#page-header/overview/when-to-use' },
        { label: 'Title', href: '#page-header/title', folder: 'Examples' },
      ])
    );

    page.choose(['overview', 'when-to-use']);
    expect(page.side('overview').checkVisibility()).toBe(true);
    expect(tree.active).toBe('overview/when-to-use');
    expect(page.hash()).toBe('#page-header/overview/when-to-use');

    page.choose([]);
    expect(tree.active).toBe('overview/playground');
    expect(page.hash()).toBe('#page-header');
  });

  it('has a page\'s playground as a side of its own, right after the overview', async () => {
    const page = createExplorerPage({
      id: 'page-header',
      title: 'Page header',
      overview: '<p class="test-overview">What it is for.</p>',
      playground: true,
      vanilla: '<test-example-page page="page-header" stack="vanilla"></test-example-page>',
      components: { react: '', vue: '' },
      api: '',
    });

    document.body.replaceChildren(page.element);
    onTestFinished(page.destroy);

    const tree = page.element.querySelector('ui-nav-tree')!;
    const playground = page.side('playground');

    await vi.waitFor(() =>
      expect(tree.items.slice(0, 3)).toMatchObject([
        { id: 'overview', label: 'Overview', href: '#page-header' },
        { id: 'playground', label: 'Playground', href: '#page-header/playground' },
        { label: 'Title', href: '#page-header/title', folder: 'Examples' },
      ])
    );
    expect(playground.querySelector('.explorer__playground')).not.toBeNull();
    expect(playground.querySelector('ui-heading[level="2"]')!.textContent).toBe('Page header playground');
    expect(playground.checkVisibility()).toBe(false);

    page.choose(['playground']);
    expect(playground.checkVisibility()).toBe(true);
    expect(page.side('overview').checkVisibility()).toBe(false);
    expect(tree.active).toBe('playground');
    expect(page.hash()).toBe('#page-header/playground');
  });

  it('shows and hides the source of one example by its button', () => {
    const page = mount('page-header', 'vanilla');
    const sources = [...page.querySelectorAll<HTMLElement>('.example-page__source')];
    const button = page.querySelector<HTMLElement>('.example-page__bar ui-button')!;

    expect(sources.every((source) => source.hidden)).toBe(true);
    expect(button.textContent).toBe('Show code');

    button.click();
    expect(sources.map((source) => source.hidden)).toEqual([false, true, true, true, true]);
    expect(sources[0]!.checkVisibility()).toBe(true);
    expect(button.textContent).toBe('Hide code');

    button.click();
    expect(sources.every((source) => source.hidden)).toBe(true);
  });

  it('runs the scripts of the tree view\'s examples, each on its own elements', async () => {
    const page = mount('tree-view', 'vanilla');
    const previews = previewsOf(page);
    const trees = previews.map((preview) => preview.querySelector('ui-tree-view')!);
    const labelsOf = (tree: Element) =>
      [...tree.shadowRoot!.querySelectorAll('[role="treeitem"]')].map((item) => item.textContent);

    expect(previews).toHaveLength(7);
    expect(trees.every((tree) => labelsOf(tree).length > 0)).toBe(true);
    expect(trees[0]!.nodes.map((node) => node.label)).toEqual(['Documents', 'Projects']);
    expect(trees[2]!.nodes.map((node) => node.badge?.text)).toEqual(['4', '128']);
    expect(trees[3]!.nodes.map((node) => node.label)).toEqual(['Marketing', 'Projects']);

    previews[6]!.querySelector<HTMLElement>('[data-expand]')!.click();
    expect(previews[6]!.querySelector('output')!.value).toBe('5');
    expect(trees[5]!.expanded).not.toEqual(trees[6]!.expanded);
  });

  it('leaves out a view whose example is of other stacks only', () => {
    const viewsOf = (page: HTMLElement) =>
      [...page.querySelectorAll<HTMLElement>('[data-view]')].map((view) => view.dataset['view']);

    const react = viewsOf(mount('dialogs', 'react'));

    expect(react).toContain('form-component');
    expect(viewsOf(mount('dialogs', 'vue'))).toEqual(react);
    expect(viewsOf(mount('dialogs', 'vanilla'))).toEqual(react.filter((view) => view !== 'form-component'));
  });

  it('ends its React roots when removed, and runs again when put back', async () => {
    const page = mount('page-header', 'react');
    const filled = () => expect(previewsOf(page).every((each) => each.childElementCount > 0)).toBe(true);

    await vi.waitFor(filled);
    page.remove();
    expect(previewsOf(page).every((each) => each.childElementCount === 0)).toBe(true);
    document.body.append(page);
    await vi.waitFor(filled);
  });

  it('shows the decisions of a page\'s components as its last side, a part per component', async () => {
    const decisions = decisionsHtml('menus');

    expect(decisions).toContain('The menu button');
    expect(decisions).toContain('<code>src/main/components/shared/menu/about.md</code>');
    expect(decisionsHtml('no-such-page')).toBeUndefined();

    const page = createExplorerPage({
      id: 'menus',
      title: 'Menus',
      vanilla: '',
      components: { react: '', vue: '' },
      api: '',
      decisions: decisions!,
    });

    document.body.replaceChildren(page.element);
    onTestFinished(page.destroy);

    page.choose(['decisions', 'the-menu']);

    expect(page.side('decisions').checkVisibility()).toBe(true);
    expect(page.side('vanilla').checkVisibility()).toBe(false);
    expect(page.hash()).toBe('#menus/decisions/the-menu');

    const parts = [...page.side('decisions').querySelectorAll('ui-heading[level="2"]')].map((heading) =>
      heading.textContent
    );

    expect(parts).toEqual(['The menu button', 'The context menu', 'The menu']);
  });
});
