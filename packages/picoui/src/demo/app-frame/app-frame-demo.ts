import type { AppFrameElement, AppFrameNavigateDetail } from '../../main/index.js';
import { APP_ICON, createDemoHistory, MODULES, pageOf, SWITCHER, WIDTHS } from './data.js';

export { AppFrameDemo };

const HTML = /* html */ `
  <p class="ui-note">
    <code>&lt;ui-app-frame&gt;</code>: the frame of an app: its icon, its title (a switcher of apps), its modules as
    tabs (a folder with a menu), the slot <code>end</code>, Back and Forward, the breadcrumb below, and the app's
    content. A narrow frame has the modules in one menu; a phone's one row, with the page before the current one. A
    click fires <code>navigate</code> (here a made-up router).
  </p>
  <form class="ui-toolbar ui-demo__settings" data-switches>
    <ui-select-field class="ui-demo__setting" name="width" label="width" value="100%" required>
      ${WIDTHS.map((width) => `<ui-option>${width}</ui-option>`).join('')}
    </ui-select-field>
    <ui-switch name="icon" label="icon" checked></ui-switch>
    <ui-switch name="switcher" label="switcher"></ui-switch>
    <ui-switch name="steps" label="Back and Forward" checked></ui-switch>
    <ui-switch name="end" label="slot end"></ui-switch>
  </form>
  <div class="app-frame-demo__frame" data-frame>
    <ui-app-frame heading="Board Manager"></ui-app-frame>
  </div>
  <output class="ui-result" data-result>Nothing happened yet</output>
`;

// The demo of the app frame, as a light DOM custom element without attributes, so a page can show it alone or
// together with the demos of other components. Exported and not registered: the page registers it under a tag name
// of its choice.
class AppFrameDemo extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (this.#rendered) {
      return;
    }

    this.#rendered = true;
    this.classList.add('ui-stack');
    this.innerHTML = HTML;

    const switches = this.querySelector<HTMLFormElement>('[data-switches]')!;
    const box = this.querySelector<HTMLElement>('[data-frame]')!;
    const frame = this.querySelector<AppFrameElement>('ui-app-frame')!;
    const result = this.querySelector<HTMLOutputElement>('[data-result]')!;
    const history = createDemoHistory();

    const log = (text: string) => {
      result.textContent = text;
    };

    // The page of the router's path: the frame's state and the app's content.
    const show = (): void => {
      const data = new FormData(switches);
      const page = pageOf(history.href);
      const main = document.createElement('main');

      main.className = 'app-frame-demo__page';

      if (page === undefined) {
        main.textContent = `Another app: ${history.href}`;
      } else {
        const title = document.createElement('h2');

        title.className = 'ui-heading';
        title.textContent = page.title;
        main.append(title);

        for (const link of page.links) {
          const button = document.createElement('ui-button');

          button.setAttribute('type', 'button');
          button.setAttribute('variant', 'link');
          button.textContent = link.label;
          button.addEventListener('click', () => go(link.href));
          main.append(button);
        }
      }

      box.style.width = String(data.get('width'));
      frame.homeHref = '/';
      frame.modules = MODULES;
      frame.active = page?.module ?? '';
      frame.crumbs = page?.crumbs ?? [];
      frame.switcher = data.has('switcher') ? SWITCHER : [];
      frame.activeSwitcherItem = 'board-manager';
      frame.back = data.has('steps') ? history.back : null;
      frame.forward = data.has('steps') ? history.forward : null;
      frame.innerHTML = (data.has('icon') ? APP_ICON.replace('<svg', '<svg slot="icon"') : '')
        + (data.has('end') ? '<ui-button slot="end" size="small">Feedback</ui-button>' : '');
      frame.append(main);
    };

    const go = (href: string): void => {
      history.go(href);
      log(`navigate: ${href}`);
      show();
    };

    switches.addEventListener('change', show);

    frame.addEventListener('navigate', (event) => {
      event.preventDefault();
      go((event as CustomEvent<AppFrameNavigateDetail>).detail.href);
    });

    frame.addEventListener('back', (event) => {
      event.preventDefault();
      history.stepBack();
      log('back');
      show();
    });

    frame.addEventListener('forward', (event) => {
      event.preventDefault();
      history.stepForward();
      log('forward');
      show();
    });

    show();
  }
}
