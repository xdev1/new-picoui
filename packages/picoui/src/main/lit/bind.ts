import type { ElementPart } from 'lit';
import { nothing } from 'lit';
import { AsyncDirective } from 'lit/async-directive.js';
import type { DirectiveResult, PartInfo } from 'lit/directive.js';
import { Directive, directive, PartType } from 'lit/directive.js';

import type { FileItem } from '../index.js';
import { resultsOf } from '../wrappers/file-upload.js';
import type { FieldBinding } from './api/index.js';

export type { LiveBinding };
export { attach, bind, bindDirective, submitDirective };

// A binding of a `FormController`: it tells a bound element of each change, so the element follows it wherever it is
// rendered (also in a dialog, which its host does not render again). The returned function ends that.
const attach = Symbol('attach');

type LiveBinding = FieldBinding<unknown> & {
  [attach](element: Element, changed: () => void): () => void;
};

// A binding of any kind of value.
type AnyFieldBinding = Omit<FieldBinding<never>, 'value'> & { readonly value: unknown };

// The properties a binding sets, besides the value; what it leaves out is the template's.
const boundProperties = ['name', 'label', 'error', 'required', 'min', 'max', 'minLength', 'maxLength'] as const;

class BindDirective extends AsyncDirective {
  #element: HTMLElement | undefined;

  #binding: AnyFieldBinding | undefined;

  // The value the element and the form agreed on last: a field fires `input` and `change` for one.
  #known: unknown;

  #detach: (() => void) | undefined;

  // What the properties the binding sets were before: they are so again once a binding leaves them out.
  readonly #before = new Map<string, unknown>();

  constructor(info: PartInfo) {
    super(info);

    if (info.type !== PartType.ELEMENT) {
      throw new Error('A field of a form belongs on an element: `<ui-text-field ${form.field.name}>`.');
    }
  }

  render(_binding: AnyFieldBinding): typeof nothing {
    return nothing;
  }

  override update(part: ElementPart, [binding]: [AnyFieldBinding]): typeof nothing {
    const element = part.element as HTMLElement;
    const isNew = this.#element === undefined;

    if (binding !== this.#binding) {
      this.#end();
      this.#binding = binding;
    }

    this.#element = element;

    if (isNew) {
      this.#listen(element);
    }

    if (isDefined(element)) {
      this.#apply();
    } else {
      // An element whose module is still loading: its properties are known then.
      void customElements.whenDefined(element.localName).then(() => this.#apply());
    }

    // After the render: the element is in its place then, below its provider.
    queueMicrotask(() => this.#start());

    return nothing;
  }

  protected override disconnected(): void {
    this.#end();
  }

  protected override reconnected(): void {
    queueMicrotask(() => this.#start());
  }

  // Once, for the binding there is when the event comes.
  #listen(element: HTMLElement): void {
    // Only the element's own, not one that bubbles from its content (a select in its slot).
    const changed = (event: Event): void => {
      if (event.target === element) {
        this.#report();
      }
    };

    element.addEventListener('input', changed);
    element.addEventListener('change', changed);

    element.addEventListener('focusout', () => this.#binding?.onBlur?.());
  }

  // The user changed the value.
  #report(): void {
    const element = this.#element!;
    const binding = this.#binding;

    if (binding === undefined) {
      return;
    }

    const value = isFileUpload(element)
      ? resultsOf(element.items)
      : Reflect.get(element, valuePropertyOf(element, binding.value));

    if (isSame(value, this.#known)) {
      return;
    }

    this.#known = value;
    (binding.onChange as (value: unknown) => void)(value);

    // The form's value, where it did not take the user's. A binding made anew with each render has the old one.
    if (isLive(binding)) {
      this.#apply();
    }
  }

  #apply(): void {
    const element = this.#element!;
    const binding = this.#binding;

    if (binding === undefined) {
      return;
    }

    for (const property of boundProperties) {
      const value = property === 'error' ? (binding.error ?? '') : binding[property];

      if (!(property in element)) {
        continue;
      }

      if (value === undefined) {
        if (this.#before.has(property)) {
          Reflect.set(element, property, this.#before.get(property));
          this.#before.delete(property);
        }

        continue;
      }

      const current: unknown = Reflect.get(element, property);

      if (!this.#before.has(property)) {
        this.#before.set(property, current);
      }

      if (current !== value) {
        Reflect.set(element, property, value);
      }
    }

    // Files cannot be made from their results.
    if (isFileUpload(element) || binding.value === undefined) {
      return;
    }

    const property = valuePropertyOf(element, binding.value);

    if (!isSame(Reflect.get(element, property), binding.value)) {
      Reflect.set(element, property, binding.value);
    }

    this.#known = binding.value;
  }

  #start(): void {
    const element = this.#element!;
    const binding = this.#binding;

    if (this.isConnected && this.#detach === undefined && binding !== undefined && isLive(binding)) {
      this.#detach = binding[attach](element, () => {
        if (isDefined(element)) {
          this.#apply();
        }
      });

      // What changed while it was not followed.
      if (isDefined(element)) {
        this.#apply();
      }
    }
  }

  #end(): void {
    this.#detach?.();
    this.#detach = undefined;
  }
}

// A `<form>` whose submit the form's controller answers, not the browser.
class SubmitDirective extends Directive {
  #element: HTMLFormElement | undefined;

  #submit: (() => unknown) | undefined;

  constructor(info: PartInfo) {
    super(info);

    if (info.type !== PartType.ELEMENT) {
      throw new Error('The props of a form belong on its element: `<form ${form.props}>`.');
    }
  }

  render(_submit: () => unknown): typeof nothing {
    return nothing;
  }

  override update(part: ElementPart, [submit]: [() => unknown]): typeof nothing {
    this.#submit = submit;

    if (this.#element === undefined) {
      const element = part.element as HTMLFormElement;

      this.#element = element;
      element.noValidate = true;

      element.addEventListener('submit', (event) => {
        if (event.target === element) {
          event.preventDefault();
          void this.#submit?.();
        }
      });
    }

    return nothing;
  }
}

const bindDirective = directive(BindDirective);
const submitDirective = directive(SubmitDirective);

/**
 * Binds a field of picoui to a field of another form engine, given as a `FieldBinding`, in the template:
 * `` html`<ui-text-field ${bind(binding)}></ui-text-field>` ``. It sets the value, the name, the label, the error and
 * the limits, and reports the user's changes and the blur.
 *
 * A `FormController`'s field needs none: it is put on the element itself.
 */
function bind<V>(binding: FieldBinding<V>): DirectiveResult {
  return bindDirective(binding as AnyFieldBinding);
}

const isLive = (binding: object): binding is LiveBinding => attach in binding;

const isDefined = (element: Element): boolean =>
  !element.localName.includes('-') || customElements.get(element.localName) !== undefined;

// By what it has, not by its class: that would load it with this entry.
const isFileUpload = (element: Element): element is Element & { items: readonly FileItem[] } =>
  'items' in element && 'maxParallel' in element;

// The property with a field's value: a box's or a switch's is `checked`, that of several values `values`.
function valuePropertyOf(element: Element, value: unknown): 'checked' | 'values' | 'value' {
  if ('checked' in element) {
    return 'checked';
  }

  return Array.isArray(value) && 'values' in element ? 'values' : 'value';
}

// A list is compared by its entries: an element gives a new one at every read.
function isSame(a: unknown, b: unknown): boolean {
  return Object.is(a, b)
    || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((each, index) => each === b[index]));
}
