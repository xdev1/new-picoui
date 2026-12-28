import type { AppFrameElement, AppFrameNavigateDetail, IconContent, MenuButtonElement } from 'picoui';
import type { VElement } from 'picoui/internal';
import { h, render } from 'picoui/internal';

import type { AppFrameState, FramePage } from '../../app/app-frame.js';
import { createAppFrame } from '../../app/app-frame.js';
import type { Watch } from '../../data/data-cache.js';
import { iconImages } from '../../shared/icon-images.js';
import type { ViewKit } from '../../shared/view-kit.js';
import { listView } from '../list/entity-list.js';
import { recordPageView } from '../record/record-page.js';
import { componentView } from '../shared/component.js';
import type { Shown } from '../shared/content.js';
import { elementOf, tags } from '../shared/elements.js';
import { iconNode, iconOf } from '../shared/icon.js';
import type { AppParts } from './app-parts.js';

export { showFrame };

/**
 * The app's pages, from its definition, in picoui's app frame (see `createAppFrame()`), until the
 * signal ends it.
 */
function showFrame(container: HTMLElement, app: Watch<AppParts>, signal: AbortSignal): void {
  const { app: spec, kit } = app.state();
  const { router } = kit;
  const model = createAppFrame<Shown>(kit, spec);
  const frame = elementOf<AppFrameElement>(tags.appFrame, { heading: spec.title, homeHref: '/' });
  const settings = elementOf<MenuButtonElement>(tags.menuButton, {
    variant: 'subtle',
    placement: 'bottom-end',
    chevronless: true,
    slot: 'end',
  });
  const main = document.createElement('main');
  let shown: AppFrameState<Shown> | undefined;

  const draw = () => {
    const { kit, app: spec } = app.state();

    model.update(kit, spec);

    const state = model.state();

    if (state === shown) {
      return;
    }

    const { modules, active, crumbs, nav, canBack, canForward } = state;

    Object.assign(frame, { active, crumbs, nav, back: canBack ? {} : null, forward: canForward ? {} : null });

    if (modules !== shown?.modules) {
      // An icon is an `AppIcon`, as the app's definition has it.
      Object.assign(frame, { modules });
    }

    settings.ariaLabel = state.settings.label;
    settings.items = state.settings.items;

    if (state.page !== shown?.page) {
      render(pageOf(kit, state.page), main);
    }

    shown = state;
  };

  // Only the frame's own, not one of a link in a page.
  const listen = (type: string, act: (event: Event) => void) =>
    frame.addEventListener(type, (event) => {
      if (event.target === frame) {
        event.preventDefault();
        act(event);
      }
    });

  listen('navigate', (event) => router.navigate((event as CustomEvent<AppFrameNavigateDetail>).detail.href));
  listen('back', router.back);
  listen('forward', router.forward);

  render(iconOf(iconImages.settings), settings);
  main.className = 'app-kit__page';
  frame.append(...(spec.icon === undefined ? [] : [iconNode(spec.icon as IconContent, 'icon')]), settings, main);
  container.replaceChildren(frame);

  for (const end of [model.subscribe(draw), app.subscribe(draw)]) {
    signal.addEventListener('abort', end, { once: true });
  }

  draw();
}

// With another key it is another page, which starts anew.
const pageOf = (kit: ViewKit<Shown>, page: FramePage<Shown>): VElement =>
  h('div', { style: 'display: contents' }, contentOf(kit, page));

function contentOf(kit: ViewKit<Shown>, page: FramePage<Shown>): VElement {
  switch (page.kind) {
    case 'list':
      return listView({ kit, options: page.list }, `list:${page.key}`);

    case 'record':
      return recordPageView({ kit, options: page.record }, `record:${page.key}`);

    case 'own':
      return componentView({ component: page.component, values: {} });

    case 'not-found':
      return h(tags.statusView(), { kind: 'not-found', heading: kit.texts.kit('notFoundTitle') });
  }
}
