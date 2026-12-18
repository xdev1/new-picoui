import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { DatePickerElement } from '../index.js';
import { createPropSync } from '../wrappers/prop-sync.js';
import type { DatePickerProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { DatePicker };

const tagOf = createRegistry('date-picker', () => class extends DatePickerElement {});

// Its props are those its class declares; the value last and only when given (else it keeps the user's).
const syncProps = createPropSync(DatePickerElement, { onlyGiven: ['value'] });

/**
 * The React component of the date picker (`DatePickerElement`): the calendar of the date field, always shown, with
 * the adapter and the theme of the nearest `AppRoot`. Its element class is registered on the first render on the
 * client, under a tag of its own (`internal-date-picker-1`, …); on the server it renders nothing.
 */
function DatePicker(props: DatePickerProps): ReactNode {
  const { onChange, ...others } = props;

  const render = useUiElement<DatePickerElement>(tagOf, others, {
    sync: (element) => syncProps(element, others),
    events: {
      change: (element) => onChange?.(element.value),
    },
  });

  return render();
}
