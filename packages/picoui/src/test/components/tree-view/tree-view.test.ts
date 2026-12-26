import { afterEach, describe, expect, it, vi } from 'vitest';

import type { TreeViewNode } from '../../../main/index.js';
import { TreeViewElement } from '../../../main/index.js';

customElements.define('plain-tree-view', class extends TreeViewElement {});

const nodes: readonly TreeViewNode[] = [
  {
    id: 'share',
    label: 'Company share',
    children: [
      { id: 'marketing', label: 'Marketing', children: [{ id: 'logos', label: 'Logos' }] },
      { id: 'projects', label: 'Projects', disabled: true },
    ],
  },
  { id: 'archive', label: 'Archive', icon: 'url(archive.svg)' },
];

afterEach(() => {
  document.body.replaceChildren();
});

function mount(html = '<plain-tree-view label="Folders"></plain-tree-view>'): TreeViewElement {
  document.body.innerHTML = html;

  const tree = document.body.firstElementChild as TreeViewElement;

  tree.nodes = nodes;

  return tree;
}

const items = (tree: TreeViewElement) => [...tree.shadowRoot!.querySelectorAll<HTMLElement>('[role="treeitem"]')];
const item = (tree: TreeViewElement, id: string) => items(tree).find((element) => element.dataset['id'] === id)!;
const shown = (tree: TreeViewElement) => items(tree).map((element) => element.dataset['id']);
const row = (tree: TreeViewElement, id: string) => item(tree, id).querySelector<HTMLElement>('.row')!;

const menuOf = (tree: TreeViewElement) =>
  tree.shadowRoot!.firstElementChild as HTMLElement & { items: readonly unknown[] };

const rightClick = (tree: TreeViewElement, id: string) => {
  const event = new MouseEvent('contextmenu', { button: 2, bubbles: true, cancelable: true, composed: true });

  row(tree, id).dispatchEvent(event);

  return event;
};

const press = (tree: TreeViewElement, id: string, key: string) =>
  item(tree, id).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

const focusedId = (tree: TreeViewElement) => (tree.shadowRoot!.activeElement as HTMLElement | null)?.dataset['id'];

describe('TreeViewElement', () => {
  it('shows a node\'s badge at the end of its row, its label read in place of the visible text', () => {
    const tree = mount();

    tree.nodes = [
      { id: 'inbox', label: 'Inbox', badge: { text: '3', label: '3 notes' } },
      { id: 'drafts', label: 'Drafts', badge: { text: '2' } },
      { id: 'errors', label: 'Errors', badge: { tone: 'danger' } },
      { id: 'empty', label: 'Empty', badge: {} },
      { id: 'plain', label: 'Plain' },
    ];

    const badge = (id: string) => row(tree, id).querySelector<HTMLElement>('.badge');

    expect(badge('inbox')!.textContent).toBe('3');
    expect(badge('inbox')!.dataset['tone']).toBe('neutral');
    expect(badge('inbox')!.getAttribute('aria-hidden')).toBe('true');
    expect(row(tree, 'inbox').querySelector('.badge-label')!.textContent).toBe('3 notes');
    expect(row(tree, 'inbox').lastElementChild!.previousElementSibling).toBe(badge('inbox'));

    expect(badge('drafts')!.hasAttribute('aria-hidden')).toBe(false);
    expect(badge('errors')!.dataset['dot']).toBe('');
    expect(badge('errors')!.dataset['tone']).toBe('danger');
    expect(badge('empty')).toBeNull();
    expect(badge('plain')).toBeNull();
  });

  it('shows its top nodes as a tree with a name, the nodes below a node only while that is expanded', () => {
    const tree = mount();
    const list = tree.shadowRoot!.querySelector('[role="tree"]')!;

    expect(list.getAttribute('aria-label')).toBe('Folders');
    expect(shown(tree)).toEqual(['share', 'archive']);
    expect(item(tree, 'share').getAttribute('aria-expanded')).toBe('false');
    expect(item(tree, 'archive').hasAttribute('aria-expanded')).toBe(false);

    tree.expanded = ['share'];

    expect(shown(tree)).toEqual(['share', 'marketing', 'projects', 'archive']);
    expect(item(tree, 'share').getAttribute('aria-expanded')).toBe('true');
    expect(item(tree, 'marketing').getAttribute('aria-level')).toBe('2');
    expect(item(tree, 'marketing').parentElement!.getAttribute('role')).toBe('group');
    expect(item(tree, 'projects').getAttribute('aria-disabled')).toBe('true');
  });

  it('draws a node\'s icon as a mask, and none without one', () => {
    const tree = mount();

    expect(row(tree, 'archive').querySelector<HTMLElement>('.icon')!.style.maskImage).toBe('url("archive.svg")');
    expect(row(tree, 'share').querySelector('.icon')).toBeNull();
  });

  it('marks the selected node, and expands the path to it', () => {
    const tree = mount('<plain-tree-view selected="logos"></plain-tree-view>');

    expect(shown(tree)).toEqual(['share', 'marketing', 'logos', 'projects', 'archive']);
    expect(item(tree, 'logos').getAttribute('aria-selected')).toBe('true');
    expect(item(tree, 'share').getAttribute('aria-selected')).toBe('false');
    expect([...tree.expanded].sort()).toEqual(['marketing', 'share']);

    tree.expanded = [];
    tree.selected = 'marketing';

    expect(shown(tree)).toEqual(['share', 'marketing', 'projects', 'archive']);
  });

  it('selects a clicked node and fires select; a canceled one is not selected', () => {
    const tree = mount();
    const onSelect = vi.fn((event: Event) => event);

    tree.addEventListener('select', onSelect);
    row(tree, 'archive').click();

    expect(tree.selected).toBe('archive');
    expect((onSelect.mock.calls[0]![0] as CustomEvent).detail).toEqual({ id: 'archive' });

    tree.addEventListener('select', (event) => event.preventDefault());
    row(tree, 'share').click();

    expect(tree.selected).toBe('archive');
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('expands and collapses by the chevron and by a click on the selected node, and fires toggle', () => {
    const tree = mount();
    const onToggle = vi.fn();
    const onSelect = vi.fn();

    tree.addEventListener('toggle', onToggle);
    tree.addEventListener('select', onSelect);
    row(tree, 'share').querySelector<HTMLElement>('.toggle')!.click();

    expect(tree.expanded).toEqual(['share']);
    expect(tree.selected).toBe('');
    expect(onSelect).not.toHaveBeenCalled();
    expect(onToggle).toHaveBeenCalledTimes(1);

    row(tree, 'share').click();
    row(tree, 'share').click();

    expect(tree.selected).toBe('share');
    expect(tree.expanded).toEqual([]);
    expect(onToggle).toHaveBeenCalledTimes(2);

    tree.expanded = ['share'];

    expect(onToggle).toHaveBeenCalledTimes(2);
  });

  it('does not select a disabled node, which still expands', () => {
    const tree = mount();

    tree.nodes = [{ id: 'a', label: 'A', disabled: true, children: [{ id: 'b', label: 'B' }] }];
    row(tree, 'a').click();

    expect(tree.selected).toBe('');

    row(tree, 'a').querySelector<HTMLElement>('.toggle')!.click();

    expect(shown(tree)).toEqual(['a', 'b']);
  });

  it('has one tab stop: the selected node, else the first; then the focused one', () => {
    const tree = mount();

    expect(items(tree).map((element) => element.tabIndex)).toEqual([0, -1]);

    tree.selected = 'archive';
    tree.nodes = nodes;

    expect(items(tree).map((element) => element.tabIndex)).toEqual([0, -1]);

    item(tree, 'archive').focus();

    expect(items(tree).map((element) => element.tabIndex)).toEqual([-1, 0]);
  });

  it('moves with the arrows, Home and End through the nodes that show', () => {
    const tree = mount();

    tree.expanded = ['share'];
    item(tree, 'share').focus();
    press(tree, 'share', 'ArrowDown');

    expect(focusedId(tree)).toBe('marketing');

    press(tree, 'marketing', 'End');

    expect(focusedId(tree)).toBe('archive');

    press(tree, 'archive', 'ArrowUp');

    expect(focusedId(tree)).toBe('projects');

    press(tree, 'projects', 'Home');

    expect(focusedId(tree)).toBe('share');
  });

  it('expands with the right arrow, then moves to the first child; the left arrow collapses, then moves up', () => {
    const tree = mount();

    item(tree, 'share').focus();
    press(tree, 'share', 'ArrowRight');

    expect(tree.expanded).toEqual(['share']);
    expect(focusedId(tree)).toBe('share');

    press(tree, 'share', 'ArrowRight');

    expect(focusedId(tree)).toBe('marketing');

    press(tree, 'marketing', 'ArrowLeft');

    expect(focusedId(tree)).toBe('share');

    press(tree, 'share', 'ArrowLeft');

    expect(tree.expanded).toEqual([]);
  });

  it('selects with Enter and Space', () => {
    const tree = mount();

    item(tree, 'archive').focus();
    press(tree, 'archive', 'Enter');

    expect(tree.selected).toBe('archive');

    press(tree, 'share', ' ');

    expect(tree.selected).toBe('share');
  });

  it('takes nodes set before it is defined', () => {
    document.body.innerHTML = '<late-tree-view></late-tree-view>';

    const tree = document.body.firstElementChild as TreeViewElement;

    tree.nodes = nodes;
    customElements.define('late-tree-view', class extends TreeViewElement {});

    expect(shown(tree)).toEqual(['share', 'archive']);
  });
});

describe('a node\'s menu', () => {
  const menu = [{ label: 'Rename', onSelect: () => {} }];

  it('is the context menu of its node', () => {
    const tree = mount();

    tree.nodes = [{ id: 'share', label: 'Company share', menu }, { id: 'archive', label: 'Archive' }];

    expect(rightClick(tree, 'share').defaultPrevented).toBe(true);
    expect(menuOf(tree).items).toBe(menu);
  });

  it('leaves a node without one to the browser', () => {
    const tree = mount();

    tree.nodes = [{ id: 'share', label: 'Company share', menu }, { id: 'archive', label: 'Archive' }];
    rightClick(tree, 'share');

    expect(rightClick(tree, 'archive').defaultPrevented).toBe(false);
    expect(menuOf(tree).items).toEqual([]);
  });
});
