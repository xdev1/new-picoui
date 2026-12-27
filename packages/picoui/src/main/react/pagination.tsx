import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { PaginationChangeDetail } from '../index.js';
import { PaginationElement } from '../index.js';
import type { PaginationProps } from './api/index.js';
import { setChanged, useUiElement } from './use-ui-element.js';

export { Pagination };

const noSizes = constant<readonly number[]>([]);

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    total: 0,
    pageSizeOptions: noSizes,
    showRange: false,
    appearance: 'numbers',
    loading: false,
    label: '',
  } as const satisfies Partial<Record<keyof PaginationElement, unknown>>,
);

const tagOf = createRegistry('pagination', () => class extends PaginationElement {});

/**
 * The React component of the pagination (`PaginationElement`): the pages of a list, optionally with the range of the
 * items shown and a menu of the page sizes. Its element class is registered on the first render on the client, under
 * a tag of its own (`internal-pagination-1`, …); on the server it renders nothing.
 */
function Pagination(props: PaginationProps): ReactNode {
  const { page, pageSize, onChange, ...others } = props;

  const render = useUiElement<PaginationElement>(tagOf, others, {
    properties: propertyDefaults,
    // Controlled only when given: else the element keeps what the user chose.
    sync: (element) => {
      if (pageSize !== undefined) {
        setChanged(element, 'pageSize', pageSize);
      }

      if (page !== undefined) {
        setChanged(element, 'page', page);
      }
    },
    events: {
      change: (element, event) => {
        const { detail } = event as CustomEvent<PaginationChangeDetail>;

        // A given page or page size is the app's, like the value of React's `<input>`: the element's own change is
        // canceled, and it shows what the app gives next (an app that loads the page first gives it later, and the
        // element marks it meanwhile). What is not given, the element takes itself.
        if (page !== undefined || pageSize !== undefined) {
          event.preventDefault();

          if (pageSize === undefined) {
            element.pageSize = detail.pageSize;
          }

          if (page === undefined) {
            element.page = detail.page;
          }
        }

        onChange?.(detail.page, detail.pageSize);
      },
    },
  });

  return render();
}
