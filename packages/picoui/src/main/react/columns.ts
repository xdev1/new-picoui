import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { ColumnElement, ColumnsElement } from '../index.js';
import type { ColumnProps, ColumnsProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Column, Columns };

// The props that become properties of the elements, with the value for "not set".
const propertyDefaults = constant(
  { columns: 12, gap: 'medium', align: 'stretch' } as const satisfies Partial<Record<keyof ColumnsElement, unknown>>,
);

const columnPropertyDefaults = constant(
  {
    span: Infinity,
    spanMedium: null,
    spanLarge: null,
    start: null,
    startMedium: null,
    startLarge: null,
    rowSpan: 1,
  } as const satisfies Partial<Record<keyof ColumnElement, unknown>>,
);

const tagOf = createRegistry('columns', () => class extends ColumnsElement {});
const columnTagOf = createRegistry('column', () => class extends ColumnElement {});

/**
 * The React component of the columns (`ColumnsElement`): a grid of a fixed number of columns, its children
 * `Column`s. Its element class is registered on the first render on the client, under a tag of its own
 * (`internal-columns-1`, …); on the server it renders only its children.
 */
function Columns(props: ColumnsProps): ReactNode {
  const render = useUiElement<ColumnsElement>(tagOf, props, {
    properties: propertyDefaults,
    // The server has no custom elements: the children without their layout.
    server: props.children,
  });

  return render(props.children);
}

/**
 * A child of `Columns` (`ColumnElement`): how many of its columns it spans, and from which one on. On the server it
 * renders only its children.
 */
function Column(props: ColumnProps): ReactNode {
  const render = useUiElement<ColumnElement>(columnTagOf, props, {
    properties: columnPropertyDefaults,
    server: props.children,
  });

  return render(props.children);
}
