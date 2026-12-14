import type { TreeViewElement, TreeViewNode, TreeViewSelectDetail } from '../../main/index.js';
import { FOLDER_IDS, FOLDERS } from './data.js';

export { TreeViewDemo };

const HTML = /* html */ `
  <p class="ui-note">
    <code>&lt;ui-tree-view&gt;</code>: a tree of nodes of any depth (<code>nodes</code>), one of them selected
    (<code>selected</code>). A click selects a node (<code>select</code>), a click on the selected one or on a chevron
    expands or collapses it (<code>toggle</code>). With the keyboard: the arrows, Home, End, Enter.
  </p>
  <form class="ui-toolbar ui-demo__settings" data-switches>
    <ui-switch name="icons" label="icons" checked></ui-switch>
    <ui-switch name="disabled" label="Marketing disabled"></ui-switch>
    <ui-button type="button" size="small" data-expand>Expand all</ui-button>
    <ui-button type="button" size="small" data-collapse>Collapse all</ui-button>
  </form>
  <div class="tree-view-demo__frame">
    <ui-tree-view label="Folders" selected="logos"></ui-tree-view>
  </div>
  <output class="ui-result" data-result>Nothing happened yet</output>
`;

// The nodes without their icons, or with the Marketing folder (and what is in it) disabled.
function adapt(nodes: readonly TreeViewNode[], icons: boolean, disabled: boolean, inside = false): TreeViewNode[] {
  return nodes.map(({ icon, children, ...node }) => {
    const off = disabled && (inside || node.id === 'marketing');

    return {
      ...node,
      ...(icons && icon !== undefined ? { icon } : {}),
      ...(off ? { disabled: true } : {}),
      children: adapt(children ?? [], icons, disabled, off),
    };
  });
}

// The demo of the tree view, as a light DOM custom element without attributes, so a page can show it alone or
// together with the demos of other components. Exported and not registered: the page registers it under a tag name
// of its choice.
class TreeViewDemo extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (this.#rendered) {
      return;
    }

    this.#rendered = true;
    this.classList.add('ui-stack');
    this.innerHTML = HTML;

    const switches = this.querySelector<HTMLFormElement>('[data-switches]')!;
    const tree = this.querySelector<TreeViewElement>('ui-tree-view')!;
    const result = this.querySelector<HTMLOutputElement>('[data-result]')!;

    const apply = (): void => {
      const data = new FormData(switches);

      tree.nodes = adapt(FOLDERS, data.has('icons'), data.has('disabled'));
    };

    switches.addEventListener('change', apply);

    this.querySelector('[data-expand]')!.addEventListener('click', () => {
      tree.expanded = FOLDER_IDS;
    });

    this.querySelector('[data-collapse]')!.addEventListener('click', () => {
      tree.expanded = [];
    });

    tree.addEventListener('select', (event) => {
      result.textContent = `select: ${(event as CustomEvent<TreeViewSelectDetail>).detail.id}`;
    });

    tree.addEventListener('toggle', () => {
      result.textContent = `toggle: ${tree.expanded.join(', ') || 'none expanded'}`;
    });

    apply();
  }
}
