import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { TreeViewElement, TreeViewNode } from '../../main/index.js';
import { TreeView } from '../../main/react/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));

const NODES: readonly TreeViewNode[] = [
  { id: 'share', label: 'Company share', children: [{ id: 'logos', label: 'Logos' }] },
  { id: 'archive', label: 'Archive' },
];

const rowOf = (tree: TreeViewElement, id: string) =>
  [...tree.shadowRoot!.querySelectorAll<HTMLElement>('[role="treeitem"]')]
    .find((item) => item.dataset['id'] === id)!
    .querySelector<HTMLElement>('.row')!;

describe('TreeView', () => {
  it('sets the element\'s nodes, label and selected node, and reports the user\'s choice', async () => {
    const onSelect = vi.fn();

    const { container, rerender } = render(
      <TreeView nodes={NODES} label="Folders" selected="logos" onSelect={onSelect} />,
    );

    await act(settle);

    const tree = container.firstElementChild as TreeViewElement;

    expect(tree.nodes).toBe(NODES);
    expect(tree.label).toBe('Folders');
    expect(tree.selected).toBe('logos');
    expect(tree.expanded).toEqual(['share']);

    act(() => rowOf(tree, 'archive').click());

    expect(onSelect).toHaveBeenCalledWith('archive');

    rerender(<TreeView nodes={NODES} selected="logos" onSelect={onSelect} />);
    await act(settle);

    expect(tree.selected).toBe('logos');
    expect(tree.label).toBe('');
  });

  it('sets the expanded nodes when given, and reports the user\'s', async () => {
    const onToggle = vi.fn();
    const { container, rerender } = render(<TreeView nodes={NODES} expanded={['share']} onToggle={onToggle} />);

    await act(settle);

    const tree = container.firstElementChild as TreeViewElement;

    expect(tree.expanded).toEqual(['share']);

    act(() => rowOf(tree, 'share').querySelector<HTMLElement>('.toggle')!.click());

    expect(onToggle).toHaveBeenCalledWith([]);

    rerender(<TreeView nodes={NODES} expanded={['share']} onToggle={onToggle} />);
    await act(settle);

    expect(tree.expanded).toEqual(['share']);
  });
});
