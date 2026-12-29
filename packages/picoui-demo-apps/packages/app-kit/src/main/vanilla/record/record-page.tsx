/** @jsxRuntime classic */
/** @jsx h */
import type { TabsElement } from 'picoui';
import type { VElement, VNode } from 'picoui/internal';
import { h } from 'picoui/internal';

import type { PageContent, RecordPageModel, RecordPageOptions, RecordPageState } from '../../record/record-page.js';
import { createRecordPage } from '../../record/record-page.js';
import { iconImages } from '../../shared/icon-images.js';
import type { ViewKit } from '../../shared/view-kit.js';
import { listView } from '../list/entity-list.js';
import type { Shown } from '../shared/content.js';
import { childOf, createContentPlace } from '../shared/content.js';
import { tags } from '../shared/elements.js';
import { iconOf } from '../shared/icon.js';
import { defineView } from '../shared/view.js';
import { entityRecordView } from './entity-record.js';

export { recordPageView };

type RecordPageProps = { readonly kit: ViewKit<Shown>; readonly options: RecordPageOptions<Shown> };

type Page = Extract<RecordPageState<Shown>, { readonly kind: 'page' }>;

/** A record's page (see `createRecordPage()`): its header, then its tabs; or the app's own page. */
const recordPageView = defineView<RecordPageProps>('record-page', (element) => {
  const place = createContentPlace(element);
  let props: RecordPageProps | undefined;
  let model: RecordPageModel<Shown> | undefined;
  let unfollow: (() => void) | undefined;

  const draw = () => {
    if (props === undefined || model === undefined) {
      return;
    }

    const page = model.state();

    place.show(page.kind === 'page' ? pageOf(props.kit, page, model.openTab) : otherOf(props.kit, page));
  };

  return {
    show: (next) => {
      props = next;

      if (model === undefined) {
        model = createRecordPage(next.kit, next.options);
      } else {
        model.update(next.kit, next.options);
      }

      unfollow ??= model.subscribe(draw);
      draw();
    },
    end: () => {
      unfollow?.();
      unfollow = undefined;
      place.end();
    },
  };
});

function otherOf({ texts }: ViewKit<Shown>, page: Exclude<RecordPageState<Shown>, Page>): Shown {
  switch (page.kind) {
    case 'pending':
      return null;

    case 'missing':
      return h(tags.statusView(), {
        kind: 'not-found',
        heading: texts.kit('notFoundTitle'),
        message: texts.kit('notFoundMessage'),
      });

    case 'own':
      return page.content;
  }
}

function pageOf(kit: ViewKit<Shown>, page: Page, openTab: (key: string) => void): VElement {
  // Not a change of a field in a tab.
  const changeTab = (event: Event) => {
    if (event.target === event.currentTarget) {
      const tabs = event.target as TabsElement;
      const { value } = tabs;

      // The path chooses the tab: the user may stay at the one with unsaved changes.
      tabs.value = page.tab;
      openTab(value);
    }
  };

  return h(
    tags.stack(),
    null,
    h(
      tags.pageHeader(),
      { heading: page.title },
      page.badges.length > 0 && (
        <span slot="badges" style="display: contents">
          {page.badges.map(({ value }) => childOf(value))}
        </span>
      ),
      <span slot="actions" style="display: contents">
        {page.actions.map(({ key, label, icon, disabled, run }) =>
          h(
            tags.button(),
            { key, type: 'button', size: 'small', disabled, onclick: () => void run() },
            icon !== undefined && iconOf(iconImages[icon]),
            label,
          )
        )}
      </span>,
    ),
    page.subtitle.length > 0 && (
      <p class="app-kit__record-subtitle">
        {page.subtitle.map(({ value }, index) => [index > 0 && ' · ', childOf(value)])}
      </p>
    ),
    h(
      tags.tabs(),
      { class: 'app-kit__record-tabs', value: page.tab, onchange: changeTab },
      ...page.tabs.map(({ key, label, icon }) => h(tags.tab(), { key, value: key }, childOf(icon), label)),
      h(
        tags.tabPanel(),
        { key: 'panel', value: page.tab, class: 'app-kit__record-panel' },
        <div key={page.tab} style="display: contents">{contentOf(kit, page.content)}</div>,
      ),
    ),
  );
}

function contentOf(kit: ViewKit<Shown>, content: PageContent<Shown>): VNode {
  switch (content.kind) {
    case 'own':
      return childOf(content.content);

    case 'list':
      return listView({ kit, options: content.list });

    case 'record':
      return entityRecordView({ kit, options: content.record });
  }
}
