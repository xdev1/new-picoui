import { afterEach, describe, expect, it } from 'vitest';

import { ApiReference } from '../../explorer/api/api-reference.js';
import { chooseStack } from '../../explorer/stack.js';
import '../../main/ui/index.js';

customElements.define('test-api-reference', class extends ApiReference {});

function mount(page: string): HTMLElement {
  document.body.innerHTML = `<test-api-reference page="${page}"></test-api-reference>`;

  return document.querySelector('test-api-reference')!;
}

// The texts of the elements a selector finds.
const textsOf = (root: ParentNode, selector: string): (string | null)[] =>
  [...root.querySelectorAll(selector)].map((each) => each.textContent);

const statusOf = (reference: HTMLElement): string | null | undefined =>
  reference.querySelector('ui-status-view')?.getAttribute('heading');

describe('ApiReference', () => {
  // The stack is the explorer's: back to the custom elements.
  afterEach(() => chooseStack('vanilla'));

  it('shows the reference of a page\'s declared elements, and names the others', () => {
    const reference = mount('buttons');
    const text = reference.textContent ?? '';

    expect(textsOf(reference, '.api-reference__tag code')).toEqual(['<ui-button>']);
    expect(textsOf(reference, 'ui-heading[level="3"]').slice(0, 3)).toEqual(['Properties6', 'Slots1', 'Parts1']);
    expect(textsOf(reference.querySelector('.api-reference__hero')!, '.api-reference__badge')).toEqual([
      'Form-associated',
      '6 properties',
      '1 slot',
      '1 part',
    ]);
    expect(textsOf(reference.querySelector('tbody tr:nth-child(2)')!, '.api-reference__chip')).toEqual([
      '\'danger\'',
      '\'link\'',
      '\'primary\'',
      '\'secondary\'',
      '\'subtle\'',
    ]);
    expect(text).toContain('reflected');
    expect(reference.querySelector('.api-reference__missing')).toBeNull();
  });

  it('links a type\'s names to their declarations, the stack\'s own first', () => {
    const reference = mount('menus');
    const hrefOf = (name: string) =>
      [...reference.querySelectorAll('a.api-reference__type-link')]
        .find((link) => link.textContent === name)
        ?.getAttribute('href');

    expect(hrefOf('MenuEntry')).toBe('#home/specs/types/menu/MenuEntry');
    expect(textsOf(reference, '.api-reference__type-name').some((text) => text === 'readonly MenuEntry[]')).toBe(true);
  });

  it('shows every element and every component of a page', () => {
    const reference = mount('menus');

    expect(textsOf(reference, '.api-reference__tag code')).toEqual(['<ui-menu-button>', '<ui-context-menu>']);
    chooseStack('react');
    expect(textsOf(reference, '.api-reference__tag code')).toEqual(['<MenuButton>', '<ContextMenu>']);
    chooseStack('vue');
    expect(textsOf(reference, '.api-reference__tag code')).toEqual(['<MenuButton>', '<ContextMenu>']);
  });

  it('shows the React components\' props with React as the stack, the descriptions of its element\'s properties where it has none', () => {
    const reference = mount('buttons');

    chooseStack('react');

    expect(textsOf(reference, '.api-reference__tag code')).toEqual(['<Button>']);
    expect(reference.querySelector('.api-reference__missing')).toBeNull();

    const button = reference.querySelector('.api-reference__hero')!;
    const table = button.nextElementSibling!.nextElementSibling!;
    const rows = [...table.querySelectorAll<HTMLTableRowElement>('tbody tr')].map((row) =>
      [...row.cells].map((cell) => cell.textContent)
    );

    expect(textsOf(button, '.api-reference__badge')).toEqual(['React', '9 props']);
    expect(button.querySelector('.api-reference__also')?.textContent).toBe(
      'Also: ref, and the props of every HTML element',
    );
    expect(button.nextElementSibling?.textContent).toBe('ButtonProps9');
    expect(rows.map(([name]) => name)).toEqual([
      'type',
      'variant',
      'size',
      'disabled',
      'name',
      'value',
      'form',
      'children',
      'onClick',
    ]);
    expect(rows[1]).toEqual([
      'variant',
      'ButtonVariant\'danger\'\'link\'\'primary\'\'secondary\'\'subtle\'',
      'The look.',
    ]);
    expect(rows[7]?.[1]).toBe('ReactNode');

    chooseStack('vanilla');
    expect(textsOf(reference, '.api-reference__tag code')[0]).toBe('<ui-button>');
  });

  it('shows a Vue component\'s props with v-model, its events and its slots, in the words of its element', () => {
    const rowsOf = (root: ParentNode) =>
      [...root.querySelectorAll('table')].map((table) =>
        [...table.tBodies[0]!.rows].map((row) => [...row.cells].map((cell) => cell.textContent))
      );

    chooseStack('vue');

    const [props, events, slots] = rowsOf(mount('tree-view'));

    expect(props!.map(([name]) => name)).toEqual(['nodes', 'label', 'v-model:selected', 'v-model:expanded']);
    expect([events, slots]).toEqual([undefined, undefined]);

    const [fieldProps, fieldEvents, fieldSlots] = rowsOf(mount('inputs'));
    const field = new Map(fieldProps!.map(([name, ...cells]) => [name, cells]));

    expect(field.get('v-model')?.[0]).toBe('string');
    // The element's property is `readOnly`.
    expect(field.get('readonly')?.[1]).not.toBe('');
    expect(fieldEvents).toEqual([['blur', '(event: FocusEvent) => void', 'The field lost the focus.']]);
    expect(fieldSlots!.map(([name]) => name)).toEqual(['start']);
    expect(fieldSlots![0]![1]).not.toBe('');
  });

  it('says so for a stack without a reference', () => {
    expect(statusOf(mount('data-table'))).toBe('No API reference yet');
    expect(statusOf(mount('dialogs'))).toBe('No element on this page');

    chooseStack('react');

    expect(statusOf(mount('dialogs'))).toBe('No React reference');
    expect(textsOf(mount('choices'), '.api-reference__tag code')[0]).toBe('<SelectField>');

    chooseStack('vue');
    expect(statusOf(mount('dialogs'))).toBe('No Vue reference');
  });
});
