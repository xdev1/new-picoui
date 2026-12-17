import { withoutUndefined } from '../components/shared/utils.js';
import type { FieldBinding } from './api/index.js';

export type { BindableProps };
export { withBinding };

// A binding of any kind of value.
type AnyBinding = Omit<FieldBinding<never>, 'value'> & { value: unknown };

// The props of a field, as its binding sees them.
type BindableProps = {
  bind?: AnyBinding | undefined;
  onChange?: ((value: never) => void) | undefined;
  onBlur?: (() => void) | undefined;
};

/**
 * The props with those of their binding (`bind`) beneath them, its value as the prop `valueProp`: a prop given
 * explicitly wins, except `onChange` and `onBlur`, which call the binding's, then the prop's.
 */
function withBinding<P extends BindableProps>(props: P, valueProp: string): P {
  const { bind } = props;

  if (bind === undefined) {
    return props;
  }

  const { name, label, error, required, min, max, minLength, maxLength } = bind;

  const fromBinding: object = {
    name,
    label,
    error,
    required,
    min,
    max,
    minLength,
    maxLength,
    [valueProp]: bind.value,
  };

  return {
    ...fromBinding,
    ...(withoutUndefined(props) as P),
    onChange: both(bind.onChange, props.onChange),
    onBlur: both(bind.onBlur, props.onBlur),
  };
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
