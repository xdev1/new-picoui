import type { FormBinding, FormModel } from '../../form/form.js';
import { formOf } from '../../form/form.js';

export { bindField };

// What a binding sets besides the value.
const properties = ['name', 'label', 'error', 'required', 'min', 'max', 'minLength', 'maxLength'] as const;

type AnyBinding = Omit<FormBinding, 'value' | 'onChange'> & {
  readonly value: unknown;
  readonly onChange: (value: never) => void;
};

type Link = { binding: AnyBinding; form: FormModel | undefined; unfollow: (() => void) | undefined };

const links = new WeakMap<Element, Link>();

/**
 * Binds one of picoui's fields to a field of a form (`form.field.title`), and gives it back. It
 * then follows the form by itself; bound again, it takes the other binding. In a template of Lit's,
 * `bind()` of `picoui/lit` does the same.
 *
 * ```ts
 * form.append(bindField(document.createElement('ui-text-field'), this.#form.field.title));
 * ```
 */
function bindField<E extends HTMLElement>(element: E, binding: AnyBinding): E {
  const form = formOf(binding);
  let link = links.get(element);

  if (link === undefined) {
    link = { binding, form: undefined, unfollow: undefined };
    links.set(element, link);
    listen(element, link);
  }

  const bound = link;

  bound.binding = binding;

  if (form !== bound.form) {
    bound.unfollow?.();
    bound.form = form;
    bound.unfollow = form?.subscribe(() => {
      bound.binding = form.state().bindings[bound.binding.name] ?? bound.binding;
      apply(element, bound.binding);
    });
  }

  apply(element, binding);

  return element;
}

function listen(element: HTMLElement, link: Link): void {
  // Only the element's own, not one that bubbles from its content. A field fires `input` and
  // `change` for one value.
  const report = (event: Event) => {
    const value: unknown = Reflect.get(element, valuePropertyOf(element, link.binding.value));

    if (event.target === element && !isSame(value, link.binding.value)) {
      (link.binding.onChange as (value: unknown) => void)(value);
    }
  };

  element.addEventListener('input', report);
  element.addEventListener('change', report);
  element.addEventListener('focusout', () => link.binding.onBlur());
}

function apply(element: HTMLElement, binding: AnyBinding): void {
  for (const property of properties) {
    const value = binding[property];

    if (value !== undefined && property in element && Reflect.get(element, property) !== value) {
      Reflect.set(element, property, value);
    }
  }

  const property = valuePropertyOf(element, binding.value);

  if (!isSame(Reflect.get(element, property), binding.value)) {
    Reflect.set(element, property, binding.value);
  }
}

// The property with a field's value: a box's or a switch's is `checked`, that of several values
// `values`.
function valuePropertyOf(element: Element, value: unknown): 'checked' | 'values' | 'value' {
  if ('checked' in element) {
    return 'checked';
  }

  return Array.isArray(value) && 'values' in element ? 'values' : 'value';
}

// A list is compared by its entries: a field gives a new one at every read.
const isSame = (a: unknown, b: unknown): boolean =>
  Object.is(a, b)
  || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((each, index) => each === b[index]));
