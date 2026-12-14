import type { AppRootElement, MenuEntry, NavTreeNavigateDetail, TopBarElement } from '../../main/index.js';
import { demoI18nAdapter } from '../i18n.js';
import { FOLDERS, ICONS, ITEMS, LOGO } from './data.js';

export { TopBarDemo };

const HTML = /* html */ `
  <p class="ui-note">
    <code>&lt;ui-top-bar&gt;</code>: a dark line with the brand, the navigation (the nav tree's data: the items without a
    group as entries, each group a two-pane menu, "More" for what does not fit), the app's slot <code>end</code>, the
    actions and the user. A click fires <code>navigate</code> (here a made-up router).
  </p>
  <form class="ui-toolbar ui-demo__settings" data-switches>
    <ui-select-field class="ui-demo__setting" name="width" label="width" value="100%" required>
      <ui-option>100%</ui-option><ui-option>46rem</ui-option><ui-option>30rem</ui-option>
    </ui-select-field>
    <ui-switch name="brand" label="brand" checked></ui-switch>
    <ui-switch name="actions" label="actions" checked></ui-switch>
    <ui-switch name="user" label="user" checked></ui-switch>
    <ui-switch name="end" label="slot end"></ui-switch>
  </form>
  <ui-app-root>
    <div class="top-bar-demo__frame" data-frame>
      <ui-top-bar active="roles"></ui-top-bar>
      <div class="top-bar-demo__page" data-page>Roles</div>
    </div>
  </app-root>
  <output class="ui-result" data-result>Nothing happened yet</output>
`;

const END = /* html */ `<ui-button slot="end" size="small">Feedback</ui-button>`;

// The demo of the top bar, as a light DOM custom element without attributes, so a page can show it alone or together
// with the demos of other components. Exported and not registered: the page registers it under a tag name of its
// choice.
class TopBarDemo extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (this.#rendered) {
      return;
    }

    this.#rendered = true;
    this.classList.add('ui-stack');
    this.innerHTML = HTML;

    const provider = this.querySelector<AppRootElement>('ui-app-root')!;
    const switches = this.querySelector<HTMLFormElement>('[data-switches]')!;
    const frame = this.querySelector<HTMLElement>('[data-frame]')!;
    const page = this.querySelector<HTMLElement>('[data-page]')!;
    const bar = this.querySelector<TopBarElement>('ui-top-bar')!;
    const result = this.querySelector<HTMLOutputElement>('[data-result]')!;
    let language = 'English';

    const log = (text: string) => {
      result.textContent = text;
    };

    const settings = (): readonly MenuEntry[] => [
      {
        label: 'Language',
        items: ['English', 'Deutsch'].map((each) => ({
          label: each,
          kind: 'radio' as const,
          checked: each === language,
          onSelect: () => {
            language = each;
            log(`Language: ${each}`);
            apply();
          },
        })),
      },
    ];

    provider.i18n = demoI18nAdapter;
    bar.items = ITEMS;
    bar.folders = FOLDERS;
    bar.userMenu = [
      { label: 'Profile', onSelect: () => log('Profile') },
      { items: [{ label: 'Sign out', onSelect: () => log('Sign out') }] },
    ];

    const apply = (): void => {
      const data = new FormData(switches);

      frame.style.width = String(data.get('width'));
      bar.headline = data.has('brand') ? 'Back Office' : '';
      bar.subheadline = data.has('brand') ? 'Acme Corporate' : '';
      bar.actions = data.has('actions')
        ? [
          { id: 'notifications', label: 'Notifications', icon: ICONS.bell, onSelect: () => log('Notifications') },
          { id: 'settings', label: 'Settings', icon: ICONS.settings, menu: settings() },
        ]
        : [];
      bar.user = data.has('user') ? { name: 'Anna Schmidt', detail: 'Administrator' } : null;
      bar.innerHTML = (data.has('brand') ? LOGO : '') + (data.has('end') ? END : '');
    };

    switches.addEventListener('change', apply);

    bar.addEventListener('navigate', (event) => {
      const { id, href } = (event as CustomEvent<NavTreeNavigateDetail>).detail;

      event.preventDefault();
      bar.active = id;
      page.textContent = ITEMS.find((item) => item.id === id)?.label ?? '';
      log(`navigate: ${id} (${href})`);
    });
    apply();
  }
}
