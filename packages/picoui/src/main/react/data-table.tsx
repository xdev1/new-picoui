import type { ReactNode } from 'react';
import { createElement, useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

import type { SlotMap } from '../components/data-table/slot-channel.js';
import { slotsOf, watchSlots } from '../components/data-table/slot-channel.js';
import { addContentRenderer } from '../components/shared/app-content.js';
import { createRegistry } from '../components/shared/registry.js';
import type { AnyTableController, TableControllerOptions as ElementTableControllerOptions } from '../index.js';
import { createDataTableController, DataTableElement } from '../index.js';
import { changedOptions, createOptionsConverter } from '../wrappers/table-options.js';
import { syncTableProps } from '../wrappers/table-sync.js';
import type { DataTableProps, TableContent, TableController, TableControllerOptions } from './api/index.js';
import { assignRef } from './assign-ref.js';
import { useHostProps } from './host-props.js';
import { reactRenderer, usePlacePortals } from './place-portals.js';
import { useProviderAssignment } from './ui-config-context.js';

export { DataTable, useDataTableController, useDataTableSelection };

const NO_SLOTS: SlotMap = new Map();

addContentRenderer(reactRenderer);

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
    const convert = createOptionsConverter<TableContent, Row>(options.rowKey ?? ('id' as keyof Row & string));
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

const NO_ROWS: readonly never[] = [];

/**
 * The selected rows of a data table, as state: the component renders again when the selection changes. In the order
 * they were selected; none while the controller has no table.
 *
 * ```tsx
 * const controller = useDataTableController<User>({ source: loadUsers, columns: [{ key: 'name' }], actions });
 * const selected = useDataTableSelection(controller);
 *
 * return <Text>{selected.length} selected</Text>;
 * ```
 */
function useDataTableSelection<Row>(controller: TableController<Row>): readonly Row[] {
  return useSyncExternalStore(
    useCallback((listener: () => void) => controller.onSelectionChange(listener), [controller]),
    () => controller.getSelectedRows(),
    () => NO_ROWS,
  );
}

/**
 * The React component of the data table (`DataTableElement`), with the theme and adapter of the nearest `AppRoot`.
 * What the app's functions render (a cell, a row's details, a filter's control, …) is rendered by React, as children
 * of the element in its slots: it keeps its state from render to render, and the app's context reaches it. Its
 * element class is registered on the first render on the client, under a tag of its own (`internal-data-table-1`,
 * …); on the server it renders nothing.
 */
function DataTable<Row>(props: DataTableProps<Row>): ReactNode {
  const { ref, controller } = props;
  const [element, setRendered] = useState<DataTableElement | null>(null);

  // The element for the effects, there from the first commit on (the state only with the render after it): the app's
  // `ref` has it in the app's first effects.
  const current = useRef<DataTableElement | null>(null);

  const assignProvider = useProviderAssignment();

  const setElement = useCallback((next: DataTableElement | null) => {
    current.current = next;
    assignProvider(next);
    setRendered(next);
  }, [assignProvider]);

  const places = usePlacePortals<DataTableElement>(setElement);

  // The slots the table has for the app's content: a change renders at once (before the browser paints).
  const subscribe = useCallback((listener: () => void) => {
    element?.[watchSlots](listener);

    return () => element?.[watchSlots](null);
  }, [element]);

  const slots = useSyncExternalStore(subscribe, () => element?.[slotsOf]() ?? NO_SLOTS, () => NO_SLOTS);

  useLayoutEffect(() => {
    if (element !== null) {
      syncTableProps(element, props);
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

  useLayoutEffect(() => (current.current === null ? undefined : assignRef(ref, current.current)), [ref]);

  const hostProps = useHostProps<DataTableElement>(props, current);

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

  return createElement(tagOf(), { ...hostProps, ref: places.ref }, contents, places.content);
}
