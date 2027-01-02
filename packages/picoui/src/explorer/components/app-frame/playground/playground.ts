import type { AppFrameElement, AppFrameModule } from '../../../../main/index.js';
import '../../../../main/ui/index.js';

import { icons } from '../../../icons.js';
import type { PlaygroundFlag, PlaygroundSetting, PlaygroundState } from '../../../playground/controls.js';
import { createControls, partOf } from '../../../playground/controls.js';
import { crumbsOf, moduleOf, modules } from '../data.js';
import './playground.css';

export { AppFramePlayground as PagePlayground };

// The element's settings with a set of values (the attribute), and the width of the window around it.
const settings: readonly PlaygroundSetting[] = [
  { name: 'nav', values: ['tabs', 'tree', 'rail', 'auto'], start: 'tree' },
  { name: 'width', values: ['wide', 'medium', 'phone'], start: 'wide' },
];

// What the app gives it.
const flags: readonly PlaygroundFlag[] = [
  { name: 'icon', label: 'Icon', on: true },
  { name: 'subheading', label: 'Subheading', on: true },
  { name: 'folders', label: 'A folder of modules', on: true },
  { name: 'user', label: 'User', on: true },
  { name: 'user-menu', label: 'User\'s menu', on: true },
  { name: 'switcher', label: 'Switcher' },
  { name: 'end', label: 'Content at the end' },
  { name: 'steps', label: 'Back and Forward' },
  { name: 'closable' },
  { name: 'hide-breadcrumb' },
];

const markup = /* html */ `
  <div class="app-window app-frame-playground__window" data-part="window">
    <ui-app-frame heading="Boards" data-part="frame">
      <main class="app-page" data-part="page"></main>
    </ui-app-frame>
  </div>
  <p class="app-frame-playground__log" data-part="log" role="status"></p>
`;

// The same modules without the folder: its links are modules of their own.
const flatModules: readonly AppFrameModule[] = modules.flatMap((module) =>
  'children' in module ? module.children : [module]
);

// The playground of the page "App frame": the frame of a made-up app in a window, and above it a control per attribute,
// what the app gives it and the window's width; below it what the frame told last. A light DOM element, exported and
// not registered: the explorer registers it.
class AppFramePlayground extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (!this.#rendered) {
      this.#rendered = true;
      this.#render();
    }
  }

  #render(): void {
    this.innerHTML = markup;

    const box = partOf<HTMLElement>(this, 'window');
    const frame = partOf<AppFrameElement>(this, 'frame');
    const page = partOf<HTMLElement>(this, 'page');
    const log = partOf<HTMLElement>(this, 'log');
    const show = (href: string) => {
      frame.active = moduleOf(href);
      frame.crumbs = crumbsOf(href);
      page.textContent = href;
    };

    show('/members');
    box.before(createControls({ settings, flags, onChange: (state) => apply(box, frame, state) }));

    frame.addEventListener('navigate', (event) => {
      const { href } = event.detail;

      event.preventDefault();
      show(href);
      log.textContent = `navigate: ${href}`;
    });

    // Not the browser's history: the playground has none of its own.
    for (const type of ['back', 'forward'] as const) {
      frame.addEventListener(type, (event) => {
        event.preventDefault();
        log.textContent = type;
      });
    }

    frame.addEventListener('toggle', () => (log.textContent = `toggle: collapsed ${frame.collapsed}`));
    frame.addEventListener('resize', () => (log.textContent = `resize: ${frame.sidebarWidth}`));
    frame.addEventListener('close', () => (log.textContent = 'close'));
  }
}

function apply(box: HTMLElement, frame: AppFrameElement, state: PlaygroundState): void {
  const say = (text: string) => () => {
    box.parentElement!.querySelector('[data-part="log"]')!.textContent = text;
  };

  box.setAttribute('data-width', state.setting('width'));
  frame.setAttribute('nav', state.setting('nav'));
  frame.modules = state.flag('folders') ? modules : flatModules;
  frame.subheading = state.flag('subheading') ? 'Acme Corporate' : '';
  frame.user = state.flag('user') ? { name: 'Anna Schmidt', detail: 'Administrator' } : null;
  frame.userMenu = state.flag('user-menu')
    ? [
      { label: 'Profile', icon: icons.user, onSelect: say('menu: Profile') },
      { label: 'Sign out', icon: icons.logout, onSelect: say('menu: Sign out') },
    ]
    : [];
  frame.switcher = state.flag('switcher')
    ? [{ id: 'boards', label: 'Board Manager', href: '/' }, { id: 'files', label: 'File Center', href: '/files' }]
    : [];
  frame.activeSwitcherItem = 'boards';
  frame.back = state.flag('steps') ? { page: 'Boards' } : null;
  frame.forward = null;
  frame.closable = state.flag('closable');
  frame.hideBreadcrumb = state.flag('hide-breadcrumb');
  part(frame, 'icon', state.flag('icon'), () => {
    const icon = document.createElement('span');

    icon.style.cssText = `width: 1.25em; height: 1.25em; background: currentColor;`
      + ` mask: ${icons.board} center / contain no-repeat`;

    return icon;
  });
  part(frame, 'end', state.flag('end'), () => {
    const button = document.createElement('ui-button');

    button.setAttribute('size', 'small');
    button.textContent = 'Feedback';

    return button;
  });
}

// The app's content in a slot of the frame, there or not.
function part(frame: HTMLElement, slot: string, shown: boolean, make: () => HTMLElement): void {
  const existing = frame.querySelector(`:scope > [slot="${slot}"]`);

  if (!shown) {
    existing?.remove();
  } else if (existing === null) {
    const element = make();

    element.slot = slot;
    frame.append(element);
  }
}
