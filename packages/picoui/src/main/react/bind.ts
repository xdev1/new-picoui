import type { FieldBinding } from './api/index.js';

export { bindingCommonProps, withBinding };

// The props a binding can give every field.
type BindableProps = {
  name?: string;
  label?: string;
  required?: boolean;
  error?: string;
  onBlur?: () => void;
};

/**
 * The props with the binding's beneath them (`fromBinding`, made from `bind`): a prop given explicitly wins, except
 * `onChange` and `onBlur`, which call the binding's, then the prop's.
 */
function withBinding<P extends BindableProps & { onChange?: (value: never) => void }>(
  props: P,
  fromBinding: Partial<P> | undefined,
): P {
  if (fromBinding === undefined) {
    return props;
  }

  const result: Record<string, unknown> = { ...fromBinding };

  for (const [key, value] of Object.entries(props)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }

  result['onChange'] = both(fromBinding.onChange, props.onChange);
  result['onBlur'] = both(fromBinding.onBlur, props.onBlur);

  return result as P;
}

/** What every binding gives its field: the name, the label, `required`, the error, the blur. */
function bindingCommonProps(bind: Omit<FieldBinding<never>, 'value' | 'onChange'>): BindableProps {
  return { name: bind.name, label: bind.label, required: bind.required, error: bind.error, onBlur: bind.onBlur };
}

function both<A extends unknown[]>(
  first: ((...args: A) => void) | undefined,
  second: ((...args: A) => void) | undefined,
): ((...args: A) => void) | undefined {
  if (first === undefined || second === undefined) {
    return first ?? second;
  }

  return (...args) => {
    first(...args);
    second(...args);
  };
}
