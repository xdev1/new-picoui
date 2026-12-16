import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { examplePages } from '../../../.generated/examples/pages.js';
import { createDemoPage } from '../../demo/demo-page.js';
import { ExamplePage } from '../../demo/react/example-page.js';
import { chooseStack } from '../../demo/stack.js';
import '../../main/ui/index.js';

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
