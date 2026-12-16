import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { examplePages } from '../../../.generated/examples/pages.js';
import { createDemoPage } from '../../demo/demo-page.js';
import { ExamplePage } from '../../demo/react/example-page.js';
import { chooseStack } from '../../demo/stack.js';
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

describe('ExamplePage', () => {
  it.each(Object.keys(examplePages))(
    'runs every example of the page "%s" in both stacks, with its source',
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
    },
  );

  const outputOf = (preview: HTMLElement) => preview.querySelector('output')!.textContent;

  // What the user's typing does: the inner input's text and its event.
  const type = (field: Element, text: string): void => {
    const input = field.shadowRoot!.querySelector('input')!;

    input.value = text;
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  };

  describe('the Angular guide', () => {
    // Angular is loaded with the page.
    const started = (page: HTMLElement) =>
      vi.waitFor(
        () =>
          expect(previewsOf(page).every((preview) => preview.querySelector('[ng-version] > *') !== null)).toBe(true),
        { timeout: 10_000 },
      );

    const viewOf = async (id: string): Promise<HTMLElement> => {
      const page = mount('angular', 'angular');

      await started(page);

      return page.querySelector<HTMLElement>(`[data-view="${id}"] .example-page__preview`)!;
    };

    it('runs each example with its source, every tag registered, and ends it', async () => {
      const error = vi.spyOn(console, 'error');
      const page = mount('angular', 'angular');
      const examples = examplePages['angular']!.filter((block) => block.kind === 'example');

      expect(sourcesOf(page)).toEqual(examples.map((example) => example.angular!.code));
      await started(page);
      expect(page.querySelector('.example-page__preview :not(:defined)')).toBeNull();
      expect(error).not.toHaveBeenCalled();
      page.remove();
      expect(previewsOf(page).every((preview) => preview.childElementCount === 0)).toBe(true);
    });

    it('binds properties and events, an empty number field as `null`', async () => {
      const preview = await viewOf('properties-and-events');
      const amount = preview.querySelector('ui-number-field')!;

      expect(amount.value).toBe(5);
      type(preview.querySelector('ui-text-field')!, 'Grace');
      type(amount, '12');
      preview.querySelector('ui-checkbox')!.shadowRoot!.querySelector('input')!.click();
      await vi.waitFor(() => expect(outputOf(preview)).toBe('Grace, 12, false'));

      preview.querySelector('ui-button')!.click();
      await vi.waitFor(() => expect(outputOf(preview)).toBe('Grace, none, false'));
      expect(amount.value).toBeNull();
    });

    it('gives a tree view its nodes, and follows its choice', async () => {
      const preview = await viewOf('objects');
      const tree = preview.querySelector('ui-tree-view')!;

      preview.querySelector('ui-button')!.click();
      await vi.waitFor(() => expect(tree.nodes.map((node) => node.label)).toEqual(['Documents', 'Folder 1']));

      const row = [...tree.shadowRoot!.querySelectorAll('[role="treeitem"]')].at(-1)!.firstElementChild as HTMLElement;

      row.click();
      await vi.waitFor(() => expect(outputOf(preview)).toBe('folder-1'));
    });

    it('renders into a dialog, again for the next one', async () => {
      const preview = await viewOf('dialogs');

      for (const name of ['Ada', 'Grace']) {
        preview.querySelector('ui-button')!.click();
        await openDialog();

        const field = dialogHost()!.querySelector('ui-text-field')!;

        await vi.waitFor(() => expect(field.value).toBe(''));
        type(field, name);
        await vi.waitFor(() => expect(field.nextElementSibling!.textContent).toContain(`Dear ${name}`));
        await click('Invite');
        await vi.waitFor(() => expect(outputOf(preview)).toBe(name));
        await closed();
      }
    });

    it('connects the fields to a form by the directive', async () => {
      const preview = await viewOf('forms');
      const form = preview.querySelector('form')!;
      const name = preview.querySelector('ui-text-field')!;
      const guests = preview.querySelector('ui-number-field')!;
      const vegetarian = preview.querySelector('ui-checkbox')!;

      // The required name is missing: the browser holds the form back.
      form.requestSubmit();
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(outputOf(preview)).toBe('–');

      type(name, 'Ada');
      type(guests, '3');
      vegetarian.shadowRoot!.querySelector('input')!.click();
      form.requestSubmit();

      await vi.waitFor(() =>
        expect(outputOf(preview)).toBe(JSON.stringify({ name: 'Ada', guests: 3, vegetarian: true }))
      );

      [...preview.querySelectorAll('ui-button')].at(-1)!.click();
      await vi.waitFor(() => expect([name.value, guests.value, vegetarian.checked]).toEqual(['', null, false]));
    });
  });

  describe('the Vue guide', () => {
    const viewOf = (id: string) =>
      mount('vue', 'vue').querySelector(`[data-view="${id}"]`)!.querySelector<HTMLElement>('.example-page__preview')!;

    it('runs each example with its source, every tag registered', () => {
      const warn = vi.spyOn(console, 'warn');
      const page = mount('vue', 'vue');
      const examples = examplePages['vue']!.filter((block) => block.kind === 'example');

      expect(sourcesOf(page)).toEqual(examples.map((example) => example.vue!.code));
      expect(previewsOf(page).every((preview) => preview.childElementCount > 0)).toBe(true);
      expect(page.querySelector('.example-page__preview :not(:defined)')).toBeNull();
      expect(warn).not.toHaveBeenCalled();
      page.remove();
      expect(previewsOf(page).every((preview) => preview.childElementCount === 0)).toBe(true);
    });

    it('binds texts by v-model, a checkbox by its change', async () => {
      const preview = viewOf('v-model');

      expect(preview.querySelector('ui-text-field')!.value).toBe('Ada');
      expect(preview.querySelector('ui-select-field')!.value).toBe('design');
      expect(preview.querySelector('ui-checkbox')!.checked).toBe(true);

      type(preview.querySelector('ui-text-field')!, 'Grace');
      preview.querySelector('ui-checkbox')!.shadowRoot!.querySelector('input')!.click();

      await vi.waitFor(() =>
        expect(JSON.parse(outputOf(preview))).toEqual({ name: 'Grace', team: 'design', day: '', subscribed: false })
      );
    });

    it('keeps a number field without a value empty', async () => {
      const preview = viewOf('numbers');
      const field = preview.querySelector('ui-number-field')!;

      expect(field.value).toBe(5);
      type(field, '12');
      await vi.waitFor(() => expect(outputOf(preview)).toBe('12'));

      preview.querySelector('ui-button')!.click();
      await vi.waitFor(() => expect(outputOf(preview)).toBe('none'));
      expect(field.value).toBeNull();
    });

    it('gives a tree view its nodes, and follows its choice', async () => {
      const preview = viewOf('objects-and-events');
      const tree = preview.querySelector('ui-tree-view')!;

      preview.querySelector('ui-button')!.click();
      await vi.waitFor(() => expect(tree.nodes.map((node) => node.label)).toEqual(['Documents', 'Folder 1']));

      const row = [...tree.shadowRoot!.querySelectorAll('[role="treeitem"]')].at(-1)!.firstElementChild as HTMLElement;

      row.click();
      await vi.waitFor(() => expect(outputOf(preview)).toBe('folder-1'));
    });

    it('renders into a dialog, again for the next one', async () => {
      const preview = viewOf('dialogs');

      for (const name of ['Ada', 'Grace']) {
        preview.querySelector('ui-button')!.click();

        await openDialog();

        const field = dialogHost()!.querySelector('ui-text-field')!;

        expect(field.value).toBe('');
        type(field, name);
        await vi.waitFor(() => expect(field.nextElementSibling!.textContent).toContain(`Dear ${name}`));
        await click('Invite');
        await vi.waitFor(() => expect(outputOf(preview)).toBe(name));
        await closed();
      }
    });

    it('shows the error of the app in the form, until the name changes', async () => {
      const preview = viewOf('form');
      const username = preview.querySelector('ui-text-field')!;

      type(username, 'admin');
      type(preview.querySelector('ui-email-field')!, 'ada@example.com');
      preview.querySelector('form')!.requestSubmit();
      await vi.waitFor(() => expect(username.validationMessage).toBe('This username is taken.'));
      expect(outputOf(preview)).toBe('–');

      type(username, 'ada');
      await vi.waitFor(() => expect(username.validationMessage).toBe(''));
      preview.querySelector('form')!.requestSubmit();
      await vi.waitFor(() => expect(outputOf(preview)).toBe('ada, ada@example.com'));
    });

    it('is a page without an API, the same for every stack', () => {
      const page = createDemoPage({
        id: 'vue',
        title: 'Vue',
        vanilla: '<test-example-page page="vue" stack="vue"></test-example-page>',
      });

      document.body.replaceChildren(page.element);
      onTestFinished(page.destroy);
      onTestFinished(() => chooseStack('vanilla'));
      page.choose(['numbers']);
      chooseStack('react');

      expect(page.hash()).toBe('#vue/numbers');
      expect(page.element.querySelector('[data-view="numbers"]')!.checkVisibility()).toBe(true);

      const tree = page.element.querySelector('ui-nav-tree')!;

      expect(tree.items.every((item) => item.folder === 'Examples')).toBe(true);
    });
  });

  it('shows the same page header in both stacks', async () => {
    const headings = (page: HTMLElement) =>
      previewsOf(page).map((preview) =>
        [...preview.querySelectorAll('*')].find((each) => each.shadowRoot?.querySelector('[part="heading"]'))
          ?.shadowRoot?.querySelector('[part="heading"]')?.textContent
      );

    expect(headings(mount('page-header', 'vanilla'))).toEqual(Array(5).fill('Supervisory Board'));

    const react = mount('page-header', 'react');

    await vi.waitFor(() => expect(headings(react)).toEqual(Array(5).fill('Supervisory Board')));
  });

  it('is shown by the demo\'s page one view at a time, the introduction above each, the same one in both stacks', () => {
    const content = (stack: string) => `<test-example-page page="page-header" stack="${stack}"></test-example-page>`;
    const page = createDemoPage({
      id: 'page-header',
      title: 'Page header',
      vanilla: content('vanilla'),
      react: content('react'),
      api: '',
    });

    document.body.replaceChildren(page.element);
    onTestFinished(page.destroy);

    // The stack is the demo's: back to the custom elements.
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

    chooseStack('react');
    expect(shown()).toEqual(['Badges']);
    expect(page.side('react').checkVisibility()).toBe(true);
    expect(page.hash()).toBe('#page-header/badges');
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

    expect(previews).toHaveLength(5);
    expect(trees.every((tree) => labelsOf(tree).length > 0)).toBe(true);
    expect(trees[0]!.nodes.map((node) => node.label)).toEqual(['Documents', 'Projects']);
    expect(trees[2]!.nodes.map((node) => node.label)).toEqual(['Marketing', 'Projects']);

    previews[4]!.querySelector<HTMLElement>('[data-expand]')!.click();
    expect(previews[4]!.querySelector('output')!.value).toBe('5');
    expect(trees[3]!.expanded).not.toEqual(trees[4]!.expanded);
  });

  it('leaves out a view whose example is of the other stack only', () => {
    const viewsOf = (page: HTMLElement) =>
      [...page.querySelectorAll<HTMLElement>('[data-view]')].map((view) => view.dataset['view']);

    const react = viewsOf(mount('dialogs', 'react'));

    expect(react).toContain('form-component');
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
});
