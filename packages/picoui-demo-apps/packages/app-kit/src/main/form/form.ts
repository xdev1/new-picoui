import { focusRevealed } from 'picoui/internal';

import type { AnyEntity, AnyFieldSpec, FieldMap, FieldMessage, FileRef, FileStore, RecordRef } from '../api/index.js';
import type { Watch } from '../data/data-cache.js';
import { DataError } from '../data/data-error.js';
import { isEntity, textKey, withoutUndefined } from '../shared/utils.js';
import { readPath } from '../shared/values.js';
import { createKept } from '../shared/watching.js';
import type { KitTexts } from '../texts/texts.js';
import type { FormCore } from './form-core.js';
import { createFormCore } from './form-core.js';
import type { FormFiles } from './form-files.js';
import { createFormFiles } from './form-files.js';
import type { FormList } from './form-list.js';
import { createFormList } from './form-list.js';
import type { FormLeaf } from './leaves.js';
import { leavesOf } from './leaves.js';

export type { FormBinding, FormModel, FormOptions, FormState, SubmitOutcome };
export { bindingNow, createForm, formOf, nested };

type Values = Readonly<Record<string, unknown>>;

/** A field's binding, as picoui's fields take it in every stack. */
type FormBinding<V = unknown> = {
  value: V;
  onChange: (value: V) => void;
  onBlur: () => void;
  name: string;
  label: string;
  error: string;
  required: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
};

type FormOptions = {
  /** The start values: a record's, or some of them. */
  initial?: Values | undefined;
  /** The prefix of the labels' keys (an entity's: its name). */
  labels?: string | undefined;
  /** Only these fields (by name). */
  only?: readonly string[] | undefined;
  /** Called with the checked, typed values; an error it throws shows on the fields or as the form's message. */
  submit?: ((values: Values) => unknown) | undefined;
  /** The files' port, asked when it is needed. */
  files?: (() => FileStore | undefined) | undefined;
};

/** How a submit went: done, or not (invalid, refused; `error`: the form's message). */
type SubmitOutcome = { readonly ok: true } | { readonly ok: false; readonly error?: string };

/** The form as a stack renders it; the same object while nothing of it changed. */
type FormState = {
  /** The fields' bindings by path (`address.city`). */
  readonly bindings: Readonly<Record<string, FormBinding>>;
  readonly submitting: boolean;
  /** No message, whether shown or not. */
  readonly valid: boolean;
  /** The form's message (the backend's, or a failed submit's), translated. */
  readonly formError: string | undefined;
};

/** A form of fields or of an entity, for any stack. */
type FormModel = Watch<FormState> & {
  readonly core: FormCore;
  readonly entity: AnyEntity | undefined;
  /** The prefix of the labels' keys. */
  readonly labels: string | undefined;
  /** The records its relations point to at the start. */
  readonly refs: Readonly<Record<string, readonly RecordRef[]>>;
  /** The start values, also those of fields the form does not show (a new record's parent). */
  readonly initial: Values;
  /** The files of a field and the items of a list, by their paths. */
  readonly files: ReadonlyMap<string, FormFiles>;
  readonly lists: ReadonlyMap<string, FormList>;
  /** Where a file is to be had. */
  urlOf(file: FileRef): string | undefined;
  /** No message, whether shown or not, also in a list's items. */
  valid(): boolean;
  /** Whether a value differs from its start. */
  changed(): boolean;
  /** The typed values, those of the fields with one. */
  values(): Values;
  /** The start again. */
  reset(): void;
  /** The form is given up or done: what was uploaded and not saved goes. */
  release(): void;
  /** Other texts (another language) or another `submit`: with each render is fine. Tells no one. */
  update(texts: KitTexts, submit: FormOptions['submit']): void;
  /** Other texts alone. */
  setTexts(texts: KitTexts): void;
  /** The `<form>`, or an element in it: how the form finds its fields. Returns the function that ends it. */
  attach(element: Element | null): () => void;
  /** Checks and submits; when that fails, the first field with a message takes the focus. */
  requestSubmit(): Promise<SubmitOutcome>;
  /** The focus on the first field with a message. */
  focusInvalid(): void;
};

// The form of each binding it gave, and the path of its field.
const origins = new WeakMap<object, { readonly form: FormModel; readonly path: string }>();

/** The form a binding is of; `undefined` for another form engine's. */
const formOf = (binding: object): FormModel | undefined => origins.get(binding)?.form;

/** The binding of the same field as it is now. */
function bindingNow<B extends object>(binding: B): B {
  const origin = origins.get(binding);

  return (origin?.form.state().bindings[origin.path] as B | undefined) ?? binding;
}

/** A form that is an item of a list in another one: its place there, and whether it is a new one. */
type ItemPlace = { readonly prefix: () => string; readonly fresh: boolean };

/**
 * A form's state in its texts: the fields' bindings, the checks of the field types and the app's (`check`), the
 * backend's messages, and the typed values for `submit`.
 */
function createForm(
  source: FieldMap | AnyEntity,
  options: FormOptions,
  texts: KitTexts,
  place?: ItemPlace,
): FormModel {
  const entity = isEntity(source) ? source : undefined;
  const initial = options.initial ?? {};
  const labels = options.labels ?? entity?.name;
  const map = entity === undefined ? (source as FieldMap) : entity.fields;
  const refs = (initial as { refs?: Readonly<Record<string, readonly RecordRef[]>> }).refs ?? {};
  const core = createFormCore(leavesOf(map, options.only), initial, Temporal.Now.timeZoneId(), place?.fresh);
  const prefix = place?.prefix ?? (() => '');
  const storeOf = options.files ?? (() => undefined);
  const files = new Map<string, FormFiles>();
  const lists = new Map<string, FormList>();
  const elements = new Set<Element>();
  const keepState = createKept<FormState>();
  let current = { texts, submit: options.submit };

  const fields = () => {
    const element = [...elements].map((each) => each.closest('form')).find((each) => each !== null);

    return [...(element?.elements ?? [])] as HTMLInputElement[];
  };

  // The first field of these names on the page, in whatever tab it is.
  const focusFirst = (paths: ReadonlySet<string>) => {
    const field = fields().find((each) => paths.has(each.name));

    if (field === undefined) {
      return;
    }

    focusRevealed(field);

    // picoui's file upload takes the focus by a click on it, as by one on its label.
    if (files.has(field.name)) {
      field.click();
    }
  };

  // An item is in the `<form>` of the whole: its labels are the list's, its relations' titles the record's.
  const makeItem = ({ path, spec }: FormLeaf) => (values: Values, fresh: boolean, index: () => number) =>
    createForm(
      spec.fields ?? {},
      {
        initial: { ...values, refs: refsOfItem(refs, path, values) },
        labels: textKey(labels ?? '', path),
        files: storeOf,
      },
      current.texts,
      { fresh, prefix: () => `${path}.${index()}.` },
    );

  for (const leaf of core.leaves) {
    if (leaf.spec.kind === 'files') {
      files.set(leaf.path, createFormFiles(core, leaf.path, storeOf));
    } else if (leaf.spec.kind === 'list') {
      lists.set(leaf.path, createFormList(core, leaf, makeItem(leaf), (name) => focusFirst(new Set([name]))));
    }
  }

  const itemForms = () => [...lists.values()].flatMap((list) => list.items().map((item) => item.form));
  const askedLists = () => [...lists].flatMap(([path, list]) => (core.asked(path) ? [list] : []));
  const valid = () => core.valid() && askedLists().every((list) => list.valid());

  const focusInvalid = () => focusFirst(new Set(messagePathsOf(form)));

  const release = () => {
    files.forEach((each) => each.reset());
    itemForms().forEach((item) => item.release());
  };

  const form: FormModel = {
    core,
    entity,
    labels,
    refs,
    initial,
    files,
    lists,
    urlOf: (file) => storeOf()?.url(file),
    valid,
    changed: core.changed,
    values: () => withoutUndefined(core.typed()),
    reset: () => {
      release();
      core.reset();
      lists.forEach((list) => list.reset());
    },
    release,
    subscribe: core.subscribe,
    state: () =>
      keepState([core.version(), current.texts, prefix()], () => {
        const formMessage = core.formMessage();
        const bindings = bindingsOf(core, current.texts, labels, prefix());

        Object.entries(bindings).forEach(([path, binding]) => origins.set(binding, { form, path }));

        return {
          bindings,
          submitting: core.submitting(),
          valid: valid(),
          formError: formMessage === undefined ? undefined : current.texts.message(formMessage),
        };
      }),
    update: (nextTexts, submit) => {
      form.setTexts(nextTexts);
      current = { texts: nextTexts, submit };
    },
    setTexts: (nextTexts) => {
      if (nextTexts === current.texts) {
        return;
      }

      itemForms().forEach((item) => item.setTexts(nextTexts));
      current = { ...current, texts: nextTexts };
    },
    attach: (element) => {
      if (element !== null) {
        elements.add(element);
      }

      return () => {
        elements.delete(element as Element);
      };
    },
    focusInvalid,
    requestSubmit: async () => {
      if (core.submitting()) {
        return { ok: false };
      }

      // A bad input is the field's own (a text that is no number, an upload not done): no check knows of it.
      const bad = fields().find((each) => each.validity?.badInput === true);

      if (bad !== undefined) {
        bad.reportValidity();

        return { ok: false };
      }

      itemForms().forEach((item) => item.core.attempt());
      core.attempt();

      if (!valid()) {
        focusInvalid();

        return { ok: false };
      }

      core.setSubmitting(true);

      try {
        await current.submit?.(core.typed());
        files.forEach((each) => each.saved());
        itemForms().forEach((item) => item.files.forEach((each) => each.saved()));

        return { ok: true };
      } catch (error) {
        const { fields: refused, message } = refusalOf(error);
        const hidden = refuse(form, refused);
        const shown = message ?? hidden;

        core.refuse({}, shown);
        focusInvalid();

        return shown === undefined ? { ok: false } : { ok: false, error: current.texts.message(shown) };
      } finally {
        core.setSubmitting(false);
      }
    },
  };

  return form;
}

// The bindings of the fields by path: the value as the field has it, the label, the message while it shows.
function bindingsOf(
  core: FormCore,
  texts: KitTexts,
  labels: string | undefined,
  prefix: string,
): Record<string, FormBinding> {
  return Object.fromEntries(
    core.leaves.map((leaf) => {
      const shown = core.message(leaf.path);
      const { spec } = leaf;
      const binding: FormBinding = {
        value: core.value(leaf.path),
        onChange: (value) => core.change(leaf.path, value),
        onBlur: () => core.blur(leaf.path),
        name: `${prefix}${leaf.path}`,
        label: labelOf(spec, labels === undefined ? texts.label(leaf.path) : texts.label(labels, leaf.path)),
        error: shown?.visible === true ? texts.message(shown.message) : '',
        required: spec.presence === 'required' && (leaf.group === undefined || leaf.group.spec.requiredGroup === true),
        ...(spec.min === undefined ? {} : { min: spec.min }),
        ...(spec.max === undefined ? {} : { max: spec.max }),
        ...(spec.minLength === undefined ? {} : { minLength: spec.minLength }),
        ...(spec.maxLength === undefined ? {} : { maxLength: spec.maxLength }),
      };

      return [leaf.path, binding];
    }),
  );
}

// Money is typed without its currency, which the label names.
const labelOf = ({ format }: AnyFieldSpec, label: string) =>
  typeof format === 'object' ? `${label} (${format.currency})` : label;

// The titles of the records an item's relations point to (`lines.product`: those of all items).
function refsOfItem(
  refs: Readonly<Record<string, readonly RecordRef[]>>,
  list: string,
  values: Values,
): Record<string, readonly RecordRef[]> {
  return Object.fromEntries(
    Object.entries(refs).filter(([path]) => path.startsWith(`${list}.`)).map(([path, all]) => {
      const inner = path.slice(list.length + 1);
      const ids = [readPath(values, inner)].flat();

      return [inner, all.filter((ref) => ids.includes(ref.id))];
    }),
  );
}

// The names of the fields with a message, in a list those of its items' fields.
function messagePathsOf(form: FormModel, prefix = ''): readonly string[] {
  return form.core.leaves.filter(({ path }) => form.core.asked(path)).flatMap(({ path }) => [
    ...(form.core.message(path) === undefined ? [] : [`${prefix}${path}`]),
    ...(form.lists.get(path)?.items() ?? []).flatMap((item, index) =>
      messagePathsOf(item.form, `${prefix}${path}.${index}.`)
    ),
  ]);
}

// The backend's messages on their fields, in a list on its items' (`lines.2.quantity`); gives one that has no field here.
function refuse(form: FormModel, messages: Readonly<Record<string, FieldMessage>>): FieldMessage | undefined {
  const own: Record<string, FieldMessage> = {};
  let hidden: FieldMessage | undefined;

  for (const [path, message] of Object.entries(messages)) {
    const [list = '', index = '', ...inner] = path.split('.');
    const item = form.lists.get(list)?.items()[Number(index)];

    if (form.core.leaves.some((leaf) => leaf.path === path) && form.core.asked(path)) {
      own[path] = message;
    } else if (item !== undefined && inner.length > 0) {
      hidden ??= refuse(item.form, { [inner.join('.')]: message });
    } else {
      hidden ??= message;
    }
  }

  form.core.refuse(own);

  return hidden;
}

/** The bindings nested like the fields: a group's under its name. */
function nested(bindings: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [path, binding] of Object.entries(bindings)) {
    const [head = '', tail] = path.split('.', 2);

    if (tail === undefined) {
      result[head] = binding;
    } else {
      ((result[head] ??= {}) as Record<string, unknown>)[tail] = binding;
    }
  }

  return result;
}

// The messages of a failed submit: a `DataError`'s by its fields and for the whole form, another error as the general
// one.
function refusalOf(
  error: unknown,
): { readonly fields: Readonly<Record<string, FieldMessage>>; readonly message?: FieldMessage | undefined } {
  if (!(error instanceof DataError)) {
    console.error(error);

    return { fields: {}, message: { key: 'failed' } };
  }

  return {
    fields: error.fields,
    message: error.detail ?? (error.kind === 'invalid' ? undefined : { key: error.kind }),
  };
}
