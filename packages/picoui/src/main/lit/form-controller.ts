import type { ReactiveControllerHost } from 'lit';
import type { DirectiveResult } from 'lit/directive.js';

import { focusRevealed } from '../components/shared/reveal.js';
import { createLocalizer } from '../components/shared/texts.js';
import { UiConfigLink } from '../components/shared/ui-config.js';
import type { DialogFormResult, FormValidationSchema, FormValidationSchemaInput } from '../wrappers/api/index.js';
import type { FieldRules, FormStore } from '../wrappers/form-validation.js';
import { createFormStore } from '../wrappers/form-validation.js';
import type { FormControllerField, FormControllerOptions, FormValidationFields } from './api/index.js';
import type { LiveBinding } from './bind.js';
import { attach, bindDirective, submitDirective } from './bind.js';

export { FormController };

/**
 * A form on a schema, for a Lit element: `#form = new FormController(this, schema, { onSubmit })`, then
 * `` html`<form ${this.#form.props}>` `` and `` html`<ui-text-field ${this.#form.field.name}></ui-text-field>` ``.
 *
 * The schema is Standard Schema with its JSON Schema extension (Zod 4.2 and later, ArkType 2.2 and later, Valibot by
 * `toStandardJsonSchema()`). Its JSON Schema gives each field its rules (`required`, the limits), its `validate` the
 * messages: shown after the user left a field they changed, or after a submit, then following the value. An empty
 * field that must not be empty says so in the provider's language. The host renders again with each change.
 */
class FormController<S extends FormValidationSchema> {
  readonly #store: FormStore;

  // The elements the fields are bound to, with their fields' paths.
  readonly #elements = new Map<Element, string>();

  // The provider's language: that of the fields, wherever they are (also in a dialog).
  readonly #link = new UiConfigLink({ config: () => this.#store.refresh(), texts: () => this.#store.refresh() });

  #linked: Element | undefined;

  /** For the `<form>`: `` html`<form ${form.props}>` ``. Its submit validates, then calls `onSubmit`. */
  readonly props: DirectiveResult = submitDirective(() => this.requestSubmit());

  /**
   * The fields, nested like the schema, each for the element that edits it:
   * `` html`<ui-text-field ${form.field.name}></ui-text-field>` ``. The same objects for the controller's life.
   */
  readonly field: FormValidationFields<FormValidationSchemaInput<S>>;

  constructor(host: Pick<ReactiveControllerHost, 'requestUpdate'>, schema: S, options: FormControllerOptions<S> = {}) {
    this.#store = createFormStore({
      schema,
      initial: options.initial,
      onSubmit: (values) => options.onSubmit?.(values),
      valueMissing: () => createLocalizer(this.#link.i18n)('valueMissing', null),
    });

    this.#store.subscribe(() => host.requestUpdate());
    this.field = this.#fields() as FormValidationFields<FormValidationSchemaInput<S>>;
  }

  /** `true` while `onSubmit` runs. */
  get submitting(): boolean {
    return this.#store.snapshot().submitting;
  }

  /** Whether the schema finds no issue now, whatever the user did. */
  get valid(): boolean {
    return this.#store.snapshot().valid;
  }

  /**
   * The message for the whole form (the server's, a failed `onSubmit`'s, an issue without a field); `''` for none.
   */
  get formError(): string {
    return this.#store.snapshot().formError;
  }

  /** The start values again, every message hidden. */
  reset(): void {
    this.#store.reset();
  }

  /** Whether a value differs from its start value; empty values are alike. */
  isDirty(): boolean {
    return this.#store.isDirty();
  }

  /**
   * Validates and submits like a submit of the bound `<form>`, for a form of someone else's: a dialog's. Not valid, or
   * with a message of the server's for a field, the first of these fields takes the focus.
   */
  async requestSubmit(): Promise<DialogFormResult> {
    const outcome = await this.#store.submit();

    if (!outcome.ok) {
      this.#focusFirstInvalid();
    }

    return outcome;
  }

  #focusFirstInvalid(): void {
    const { errors } = this.#store.snapshot();

    const [first] = [...this.#elements]
      .filter(([, path]) => errors.has(path))
      .map(([element]) => element)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));

    if (first instanceof HTMLElement) {
      focusRevealed(first);
    }
  }

  #fields(): Record<string, unknown> {
    const fields: Record<string, unknown> = {};

    for (const [path, rules] of this.#store.fields) {
      const keys = path.split('.');
      const last = keys.pop()!;
      let parent = fields;

      for (const key of keys) {
        parent = (parent[key] ??= {}) as Record<string, unknown>;
      }

      parent[last] = this.#bindingOf(path, rules);
    }

    return fields;
  }

  // One object for a field's life, a directive and the field's binding in one: what changes it reads when asked, and it tells a bound element of each change.
  #bindingOf(path: string, { required, minLength, maxLength, min, max }: FieldRules): FormControllerField<unknown> {
    const store = this.#store;

    const binding: LiveBinding = {
      get value() {
        return store.snapshot().values.get(path);
      },
      get error() {
        return store.snapshot().errors.get(path) ?? '';
      },
      onChange: (value) => store.setValue(path, value),
      onBlur: () => store.blur(path),
      name: path,
      required,
      ...(minLength === undefined ? {} : { minLength }),
      ...(maxLength === undefined ? {} : { maxLength }),
      ...(min === undefined ? {} : { min }),
      ...(max === undefined ? {} : { max }),
      [attach]: (element, changed) => {
        this.#elements.set(element, path);
        this.#follow();

        const unsubscribe = store.subscribe(changed);

        return () => {
          unsubscribe();
          this.#elements.delete(element);
          this.#follow();
        };
      },
    };

    return Object.assign(binding, bindDirective(binding));
  }

  // The provider is that of one of the fields' elements, as long as it is there.
  #follow(): void {
    if (this.#linked !== undefined && this.#elements.has(this.#linked)) {
      return;
    }

    if (this.#linked !== undefined) {
      this.#link.disconnect();
    }

    [this.#linked] = this.#elements.keys();

    if (this.#linked !== undefined) {
      this.#link.connect(this.#linked);
    }
  }
}
