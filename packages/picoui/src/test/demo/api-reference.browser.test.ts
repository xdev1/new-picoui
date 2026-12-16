import { afterEach, describe, expect, it } from 'vitest';

import { ApiReference } from '../../demo/api/api-reference.js';
import { chooseStack } from '../../demo/stack.js';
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
  // The stack is the demo's: back to the custom elements.
  afterEach(() => chooseStack('vanilla'));

  it('shows the reference of a page\'s declared elements, and names the others', () => {
    const reference = mount('buttons');
    const text = reference.textContent ?? '';

    expect(textsOf(reference, '.api-reference__tag code')).toEqual(['<ui-button>']);
    expect(textsOf(reference, 'h3').slice(0, 3)).toEqual(['Properties4', 'Slots1', 'Parts1']);
    expect(textsOf(reference.querySelector('.api-reference__hero')!, '.api-reference__badge')).toEqual([
      'Form-associated',
      '4 properties',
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

  it('shows every element and every component of a page', () => {
    const reference = mount('menus');

    expect(textsOf(reference, '.api-reference__tag code')).toEqual(['<ui-menu-button>', '<ui-context-menu>']);
    chooseStack('react');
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

    expect(textsOf(button, '.api-reference__badge')).toEqual(['React', '6 props']);
    expect(button.querySelector('.api-reference__also')?.textContent).toBe('Also: ref, id, className, style, lang');
    expect(button.nextElementSibling?.textContent).toBe('ButtonProps6');
    expect(rows.map(([name]) => name)).toEqual(['type', 'variant', 'size', 'disabled', 'children', 'onClick']);
    expect(rows[1]).toEqual([
      'variant',
      'ButtonVariant\'danger\'\'link\'\'primary\'\'secondary\'\'subtle\'',
      'The look.',
    ]);
    expect(rows[4]?.[1]).toBe('ReactNode');

    chooseStack('vanilla');
    expect(textsOf(reference, '.api-reference__tag code')[0]).toBe('<ui-button>');
  });

  it('says so for a stack without a reference', () => {
    expect(statusOf(mount('upload-manager'))).toBe('No API reference yet');
    expect(statusOf(mount('dialogs'))).toBe('No element on this page');

    chooseStack('react');

    expect(statusOf(mount('dialogs'))).toBe('No React reference');
    expect(textsOf(mount('choices'), '.api-reference__tag code')[0]).toBe('<SelectField>');
  });
});
