import type { ReactNode } from 'react';

import { createRegistry } from 'picoui/internal';
import { useUiElement } from 'picoui/react/internal';

import type { ValueContent, ValuePart } from '../../record/value-content.js';
import { ValueElement } from '../../record/value-element.js';

export { showValue };

/** A value's content: a plain text as it is, parts by the element of the values. */
const showValue = (content: ValueContent): ReactNode =>
  typeof content === 'string' ? content : <Value parts={content} />;

const tagOf = createRegistry('app-kit-value', () => class extends ValueElement {});
const noParts = { parts: [] as readonly ValuePart[] };

type ValueProps = { parts: readonly ValuePart[] };

function Value(props: ValueProps): ReactNode {
  return useUiElement<ValueElement>(tagOf, props, { properties: noParts })();
}
