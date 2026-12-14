import type { ReactNode } from 'react';
import { createElement, useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

import type { SlotMap } from '../components/data-table/slot-channel.js';
import { slotsOf, watchSlots } from '../components/data-table/slot-channel.js';
import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { AnyTableController, TableControllerOptions as ElementTableControllerOptions } from '../index.js';
import { createDataTableController, DataTableElement } from '../index.js';
import type { DataTableProps, TableController, TableControllerOptions } from './api/index.js';
import { useProvidedConfig } from './app-root.js';
import { assignRef } from './assign-ref.js';
import { changedOptions, createOptionsConverter } from './data-table-options.js';

export { DataTable, useDataTableController };

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  {
    density: 'normal',
    layout: 'auto',
    footer: 'auto',
    pagerPosition: 'footer',
    striped: false,
    searchable: false,
    reloadable: false,
    showTotal: false,
    selectableGroups: false,
    rowActionLook: 'icon',
    selectionAppearance: 'neutral',
    pageSize: 25,
    pageSizeOptions: null,
    savedFilters: null,
  } as const satisfies Partial<Record<keyof DataTableElement, unknown>>,
);

const PROPERTIES = constant(Object.keys(PROPERTY_DEFAULTS) as readonly (keyof typeof PROPERTY_DEFAULTS)[]);

const NO_SLOTS: SlotMap = new Map();

const tagOf = createRegistry('data-table', () => class extends DataTableElement {});

/**
 * The controller of a data table: its parts (the source, the columns, the filters, the actions, …), given on every
 * render, and its remote control (`reload()`, `editRow()`, the selected rows), the same object for the component's
 * life. A part that is another value than on the render before replaces the table's, so parts made on every render
 * are fine, and parts kept (`useMemo`) save the table's work.
 *
 * ```tsx
 * const controller = useDataTableController<User>({ source: loadUsers, columns: [{ key: 'name' }] });
 *
 * return <DataTable controller={controller} searchable />;
 * ```
 */
function useDataTableController<Row>(options: TableControllerOptions<Row>): TableController<Row> {
  const [made] = useState(() => {
    const convert = createOptionsConverter<Row>(options.rowKey ?? ('id' as keyof Row & string));
    const controller = createDataTableController<Row>(convert(options) as ElementTableControllerOptions<Row>);

    return { convert, controller };
  });

  const applied = useRef(options);

  useLayoutEffect(() => {
    const changes = changedOptions(applied.current, options);

    applied.current = options;

    if (changes !== undefined) {
      made.controller.update(made.convert(changes));
    }
  });

  return made.controller;
}

/**
 * The React component of the data table (`DataTableElement`), with the theme and adapter of the nearest `AppRoot`.
 * What the app's functions render (a cell, a row's details, a filter's control, …) is rendered by React, as children
 * of the element in its slots: it keeps its state from render to render, and the app's context reaches it. Its
 * element class is registered on the first render on the client, under a tag of its own (`internal-data-table-1`,
 * …); on the server it renders nothing.
 */
function DataTable<Row>(props: DataTableProps<Row>): ReactNode {
  const { ref, id, className, style, lang, controller } = props;
  const [element, setElement] = useState<DataTableElement | null>(null);
  const applied = useRef<{ element: DataTableElement | null; values: Partial<Record<string, unknown>> }>(null);

  useProvidedConfig(element);

  // The slots the table has for the app's content: a change renders at once (before the browser paints).
  const subscribe = useCallback((listener: () => void) => {
    element?.[watchSlots](listener);

    return () => element?.[watchSlots](null);
  }, [element]);

  const slots = useSyncExternalStore(subscribe, () => element?.[slotsOf]() ?? NO_SLOTS, () => NO_SLOTS);

  // Only the properties whose props changed: what the user chose meanwhile (the page size) stays.
  useLayoutEffect(() => {
    if (element === null) {
      return;
    }

    if (applied.current?.element !== element) {
      applied.current = { element, values: {} };
    }

    const { values } = applied.current;

    for (const property of PROPERTIES) {
      const next = props[property] ?? PROPERTY_DEFAULTS[property];

      if (values[property] !== next) {
        values[property] = next;

        if (element[property] !== next) {
          Reflect.set(element, property, next);
        }
      }
    }
  });

  // The controller serves this table while it is mounted.
  useLayoutEffect(() => {
    if (element === null) {
      return;
    }

    element.controller = controller as AnyTableController;

    return () => {
      element.controller = null;
    };
  }, [element, controller]);

  useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

  // The server has no custom elements: nothing to render there.
  if (typeof customElements === 'undefined') {
    return null;
  }

  // The app's content, each in its slot; a place's label beside it, hidden, with the id the content refers to.
  const contents = [...slots].map(([name, { value, label }]) =>
    createElement(
      'span',
      { key: name, slot: name },
      label === undefined ? null : createElement('span', { id: label.id, hidden: true }, label.text),
      value as ReactNode,
    )
  );

  return createElement(tagOf(), { ref: setElement, id, className, style, lang }, contents);
}
