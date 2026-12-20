import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { FieldOptionElement } from '../index.js';
import type { OptionProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Option };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { description: '', disabled: false } as const satisfies Partial<Record<keyof FieldOptionElement, unknown>>,
);

const tagOf = createRegistry('option', () => class extends FieldOptionElement {});

/**
 * An option of a `SelectField` or a `ComboField` (`FieldOptionElement`), as its child, in place of
 * the field's `options`: its text is the label, `value` what the form gets (left out: the label).
 * Never shown itself: the field reads it and follows its changes. On the server it renders nothing.
 *
 * ```tsx
 * <SelectField label="Density">
 *   <Option value="compact">Compact</Option>
 *   <Option value="normal" description="The default">Normal</Option>
 * </SelectField>
 * ```
 */
function Option(props: OptionProps): ReactNode {
  const render = useUiElement<FieldOptionElement>(tagOf, props, {
    properties: propertyDefaults,
    // An attribute, and only when given: without it the option's value is its label.
    hostProps: { value: props.value },
  });

  return render(props.children);
}
