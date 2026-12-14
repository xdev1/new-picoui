import type { PageHeaderElement } from '../../main/index.js';

export { PageHeaderDemo };

const HTML = /* html */ `
  <p class="ui-note">
    <code>&lt;ui-page-header&gt;</code>: the header of a page: its title, its badges after it (the slot
    <code>badges</code>), its subtitle below, its actions at the end of the line (the slot <code>actions</code>). In
    a narrow header the actions wrap below the title.
  </p>
  <form class="ui-toolbar ui-demo__settings" data-switches>
    <ui-select-field class="ui-demo__setting" name="width" label="width" value="100%" required>
      <ui-option>100%</ui-option><ui-option>36rem</ui-option><ui-option>20rem</ui-option>
    </ui-select-field>
    <ui-switch name="subheading" label="subheading" checked></ui-switch>
    <ui-switch name="badges" label="badges" checked></ui-switch>
    <ui-switch name="actions" label="actions" checked></ui-switch>
  </form>
  <div class="page-header-demo__frame" data-frame>
    <ui-page-header heading="Supervisory Board"></ui-page-header>
    <p class="ui-note">The page's content.</p>
  </div>
  <output class="ui-result" data-result>Nothing happened yet</output>
`;

const BADGES = /* html */ `<span slot="badges" class="page-header-demo__badge">Active</span>`;

const ACTIONS = /* html */ `
  <ui-button slot="actions" type="button" size="small" data-action="Edit">Edit</ui-button>
  <ui-button slot="actions" type="button" size="small" variant="danger" data-action="Delete">Delete</ui-button>
`;

// The demo of the page header, as a light DOM custom element without attributes, so a page can show it alone or
// together with the demos of other components. Exported and not registered: the page registers it under a tag name
// of its choice.
class PageHeaderDemo extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (this.#rendered) {
      return;
    }

    this.#rendered = true;
    this.classList.add('ui-stack');
    this.innerHTML = HTML;

    const switches = this.querySelector<HTMLFormElement>('[data-switches]')!;
    const frame = this.querySelector<HTMLElement>('[data-frame]')!;
    const header = this.querySelector<PageHeaderElement>('ui-page-header')!;
    const result = this.querySelector<HTMLOutputElement>('[data-result]')!;

    const apply = (): void => {
      const data = new FormData(switches);

      frame.style.width = String(data.get('width'));
      header.subheading = data.has('subheading') ? 'Acme AG · 9 members' : '';
      header.innerHTML = (data.has('badges') ? BADGES : '') + (data.has('actions') ? ACTIONS : '');
    };

    switches.addEventListener('change', apply);

    header.addEventListener('click', (event) => {
      const action = (event.target as Element).closest<HTMLElement>('[data-action]')?.dataset.action;

      if (action !== undefined) {
        result.textContent = action;
      }
    });

    apply();
  }
}
