// The base of this package's custom elements, in one file; with the virtual DOM (`vdom/`) it is the whole component
// library:
// - `component({ props, styles })` and `faceComponent({ … })`: the class an element extends, with its props and its
//   stylesheet (`component({})` for an element without either).
// - The props table: per prop its `type`, its `default` and, where it has one, its attribute (`attr`).
// - `css`: a stylesheet source, themed by the provider.
// - `createHost(this, render)`: the element's host for its reactive controllers (Lit's interface), which batches its
//   renders.
// - The events table: per event the element fires its class (`type`), which types the element's listeners.
// - `declarationOf(Class)`: the props a class has (their types, defaults and attributes), for the React and the Vue
//   components. What an element is for its users (its description, its slots, parts and events, each prop's
//   description) is its declaration in `src/main/api/elements/`, which its class implements.
//
//   const clockStyles = css`
//     :host { color: var(--ui-text-color); }
//   `;
//
//   class ClockElement extends component({
//     props: {
//       label: {
//         type: String,
//         default: '',
//         attr: { reflected: true },
//       },
//     },
//     styles: clockStyles,
//   }) {
//     readonly #host = createHost(this, () => this.#render());
//
//     #render() {
//       return <span>{this.label}</span>;
//     }
//   }

import type { I18nAdapter, Theme } from '../../index.js';
import { passContentOn } from './app-content.js';
import { ElementBase } from './element-base.js';
import { themedCss, themedStyleSheet } from './stylesheet.js';
import { UiConfigLink } from './ui-config.js';
import type { VElement } from './vdom/types.js';
import { hydrate as hydrateTree, renderToString, render as renderTree } from './vdom/vdom.js';

export type {
  // The two classes as types only: an element's declarations name them, nobody extends them.
  Component,
  ComponentConfig,
  ComponentDeclaration,
  ComponentHost,
  EventDefinition,
  EventDefinitions,
  EventListeners,
  FaceComponent,
  FaceHost,
  FormValidity,
  PropAttr,
  PropDeclaration,
  PropDefinition,
  PropDefinitions,
  PropType,
  ReactiveController,
  ReactiveControllerHost,
  ServerMarkup,
  ThemedStyles,
  ViewContext,
};
export { component, createHost, css, DEFER_HYDRATION, declarationOf, faceComponent, SERVER_STYLE, serverMarkupOf };

// --- Reactive controllers (Lit's interface, so a controller written for a Lit host fits) ---

/** An object that takes part in its host's life: it starts and stops with it, and runs around its renders. */
type ReactiveController = {
  hostConnected?(): void;
  hostDisconnected?(): void;
  /** Before the host renders. */
  hostUpdate?(): void;
  /** After the host rendered. */
  hostUpdated?(): void;
};

/** What a controller knows of its host. */
type ReactiveControllerHost = {
  addController(controller: ReactiveController): void;
  removeController(controller: ReactiveController): void;
  /** Asks for a render; all requests of a tick give one. */
  requestUpdate(): void;
  /** Resolves after the pending render: `false` when that render asked for another one. */
  readonly updateComplete: Promise<boolean>;
};

/** An element's host: Lit's, and the element with its provider's theme and adapter. */
type ComponentHost = ReactiveControllerHost & {
  readonly element: HTMLElement;
  /** The provider's theme, else the default one. */
  readonly theme: Theme;
  /** The provider's adapter; `undefined` without one (English texts). */
  readonly i18n: I18nAdapter | undefined;
};

/** A form-associated element's first error, as its internals take it: the flags and the message. */
type FormValidity = {
  flags: ValidityStateFlags;
  message: string;
};

/** A form-associated element's host: also its internals (its form value, its validity). */
type FaceHost = ComponentHost & {
  readonly internals: ElementInternals;
  /** Whether a disabled fieldset around the element disables it; a change asks for a render. */
  readonly formDisabled: boolean;
};

// --- Styles ---

/** A stylesheet source and its stylesheet per theme. */
type ThemedStyles = {
  /** The CSS source, with its `var(--ui-…)` placeholders. */
  readonly source: string;
  /** The stylesheet for a theme: one per theme, shared by every element that uses it. */
  styleSheet(theme: Theme): CSSStyleSheet;
};

/**
 * A stylesheet source as a tagged template; another one's source is put in by `${…}`. Only themed styles may be put
 * in: every value comes from the theme (`var(--ui-…)`).
 */
function css(strings: TemplateStringsArray, ...parts: readonly ThemedStyles[]): ThemedStyles {
  // The raw strings: a CSS escape (`\2014`) is no escape of JavaScript.
  const source = strings.raw.reduce((text, string, index) => text + string + (parts[index]?.source ?? ''), '');

  return { source, styleSheet: (theme) => themedStyleSheet(source, theme) };
}

// --- Props ---

/** What a prop's value is, checked when the property is set: anything else throws a `TypeError`. */
type PropType =
  | StringConstructor
  | NumberConstructor
  | BooleanConstructor
  | ArrayConstructor
  | ObjectConstructor
  | FunctionConstructor;

/** A prop's attribute. */
type PropAttr = {
  /** The attribute's name; left out: the prop's key in kebab-case (`maxRows`: `max-rows`). */
  name?: string;
  /** Whether a change of the property is written back to the attribute. */
  reflected?: boolean;
};

/**
 * A prop of an element. The property is the store: its attribute, where it has one, sets it (removed, or a text that
 * is no value of the type: the default), and a reflected one is written back to the attribute (`false`, `null` and a
 * number that is not finite remove it).
 */
type PropDefinition<T> = {
  /** `String`, `Number`, `Boolean`, `Array`, `Object` or `Function`: what fits the default's type. */
  readonly type: PropTypeOf<T>;
  /** A text's: an object is a value too, only as the property (an icon of a framework). */
  readonly orObject?: string extends NonNullable<T> ? boolean : never;
  /** The value at the start, and the prop's type (`[] as readonly Item[]` for a wider one). `null`: none allowed. */
  readonly default: T;
  /**
   * Whether a value of the type is a valid one (one of a set, within a range). Left out: every value is. An invalid
   * property throws a `RangeError`, an invalid attribute is the default. Not asked for `null`.
   */
  readonly check?: (value: NonNullable<T>) => boolean;
  /**
   * The value as it is stored, from what was set or the attribute says, before `check` (the email field's address
   * without the spaces at its ends; the date field's value without what does not fit its mode, which its `element`
   * knows). Left out: as it is. Not asked for `null`.
   */
  readonly normalize?: (value: NonNullable<T>, element: HTMLElement) => NonNullable<T>;
  /** Its attribute; only a string, a number or a boolean has one. Left out: a property only. */
  readonly attr?: string extends NonNullable<T> ? PropAttr
    : [NonNullable<T>] extends [string | number | boolean] ? PropAttr
    : never;
};

/** A props table: a definition per prop of `P`, the members it gives the element. */
type PropDefinitions<P> = { readonly [K in keyof P]: PropDefinition<P[K]> };

type PropTypeOf<T> = string extends NonNullable<T> ? StringConstructor
  : [NonNullable<T>] extends [string] ? StringConstructor
  : [NonNullable<T>] extends [number] ? NumberConstructor
  : [NonNullable<T>] extends [boolean] ? BooleanConstructor
  : [NonNullable<T>] extends [readonly unknown[]] ? ArrayConstructor
  : [NonNullable<T>] extends [(...parameters: never[]) => unknown] ? FunctionConstructor
  : ObjectConstructor;

type RawDefinition = {
  readonly type: PropType;
  readonly orObject?: boolean;
  readonly default: unknown;
  readonly check?: (value: unknown) => boolean;
  readonly normalize?: (value: unknown, element: HTMLElement) => unknown;
  readonly attr?: PropAttr;
};

// A prop of a class, as its accessors and its host use it.
type ClassProp = {
  readonly key: string;
  readonly type: PropType;
  readonly orObject: boolean;
  readonly initial: unknown;
  readonly check: ((value: unknown) => boolean) | undefined;
  readonly normalize: ((value: unknown, element: HTMLElement) => unknown) | undefined;
  // The attribute's name; `undefined` without an attribute.
  readonly attribute: string | undefined;
  readonly reflected: boolean;
};

// The props that are a form-associated element's state, by their keys, where it has them. They behave like a native
// control's: the attribute is the start value, which sets the property until the user or a script changed it, and
// which a form's reset goes back to.
const stateKeys: ReadonlySet<string> = new Set(['value', 'values', 'checked']);

// The words of the types, for the error of a wrong value.
const typeNames = new Map<PropType, string>([
  [String, 'a string'],
  [Number, 'a number'],
  [Boolean, 'a boolean'],
  [Array, 'an array'],
  [Object, 'an object'],
  [Function, 'a function'],
]);

function isOfType(value: unknown, type: PropType): boolean {
  if (type === Array) {
    return Array.isArray(value);
  }

  if (type === Object) {
    return typeof value === 'object' && value !== null;
  }

  return typeof value
    === (type === String ? 'string' : type === Number ? 'number' : type === Boolean ? 'boolean' : 'function');
}

// An attribute's text as its prop's value; `undefined` for a text that is none (only a finite number is one).
function fromAttribute(text: string, type: PropType): unknown {
  if (type === Number) {
    const value = text.trim() === '' ? Number.NaN : Number(text);

    return Number.isFinite(value) ? value : undefined;
  }

  return type === Boolean ? true : text;
}

// A prop's value as its attribute's text; `null` removes the attribute.
function toAttribute(value: unknown, type: PropType): string | null {
  if (value === null || value === false || typeof value === 'object' || (type === Number && !Number.isFinite(value))) {
    return null;
  }

  return value === true ? '' : String(value);
}

function kebabCase(name: string): string {
  return name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

// --- The host ---

const hosts = new WeakMap<Component, Host>();

// What `component()` gave a class: found from an element's class up its base classes.
const classStyles = new WeakMap<object, ThemedStyles>();

const classProps = new WeakMap<object, readonly ClassProp[]>();

const classesDelegatingFocus = new WeakSet<object>();

// A class's view without an element (`view` of its config): what a server renders of it.
const classViews = new WeakMap<object, (props: never, context: ViewContext) => VElement>();

// The attribute of an element of a server's markup whose properties are still to come (what has no attribute: a
// list of items): it keeps the server's markup, and takes it over once the attribute is gone. Who set the
// properties removes it (a framework's component). The name is the Web Components Community Group's.
const DEFER_HYDRATION = 'defer-hydration';

// The attribute of the `<style>` in a server's markup: the element takes it away for its adopted stylesheet.
const SERVER_STYLE = 'data-server-style';

function hostOf(element: Component): Host {
  const host = hosts.get(element);

  if (host === undefined) {
    throw new Error('The element has no host.');
  }

  return host;
}

function* classesOf(element: Component): Generator<object> {
  for (let type: object | null = element.constructor; type !== null; type = Object.getPrototypeOf(type)) {
    yield type;
  }
}

/**
 * The element's host, for its reactive controllers and its own render: `render` gives the tree (JSX) of its shadow
 * root, run once per tick with changes. Without `render` the element only has controllers. Once per element.
 *
 * A form-associated element's `validate` gives its first error (`undefined`: valid). The host keeps the element's
 * internals up to date with it and with the form value, at every change (not at the batched render: a submit right
 * after a change is right). The form value is the element's state props': `checked` submits `value` (else `on`)
 * while checked, `values` an entry each under `name`, `value` itself (`''` for `null`). An element whose value is
 * none of these (the file upload's results of its files) gives it as `formValue`.
 */
function createHost(
  element: FaceComponent,
  render?: () => VElement,
  validate?: () => FormValidity | undefined,
  formValue?: () => string | FormData | null,
): FaceHost;
function createHost(element: Component, render?: () => VElement): ComponentHost;
function createHost(
  element: Component,
  render?: () => VElement,
  validate?: () => FormValidity | undefined,
  formValue?: () => string | FormData | null,
): ComponentHost {
  return hostOf(element).claim(render, validate, formValue);
}

// The engine behind an element: its controllers, its batched renders, its provider link and its stylesheet. Made by
// `Component` for every element; `createHost` hands it to the element as a `ComponentHost`.
class Host implements FaceHost {
  readonly element: Component;

  readonly #link: UiConfigLink;

  readonly #styles: ThemedStyles | undefined;

  // Its shadow root's focus goes to its first focusable element (a form-associated element's always).
  readonly #delegatesFocus: boolean;

  readonly #controllers = new Set<ReactiveController>();

  // The props' values that are not their defaults' any more, by their keys.
  readonly #values = new Map<string, unknown>();

  // The props with an attribute, by its name.
  readonly #attributes = new Map<string, ClassProp>();

  // A form-associated element's state props, by their keys.
  readonly #states = new Map<string, ClassProp>();

  // The state props the user or a script changed: their attributes do not set them, until a reset.
  readonly #changed = new Set<string>();

  #formDisabled = false;

  #shadowRoot: ShadowRoot | undefined;

  // Whether the shadow root is a server's, with its markup not taken over yet.
  #served = false;

  // The stylesheet adopted for the class's styles, of the theme.
  #sheet: CSSStyleSheet | undefined;

  #updating = false;

  // While the host writes a property back to its attribute: that change is no news.
  #reflecting = false;

  #render: (() => VElement) | undefined;

  #validate: (() => FormValidity | undefined) | undefined;

  #ownFormValue: (() => string | FormData | null) | undefined;

  #claimed = false;

  #connected = false;

  #pending: Promise<boolean> | null = null;

  constructor(element: Component) {
    this.element = element;

    this.#link = new UiConfigLink({
      config: () => {
        this.#applyStyles();
        this.requestUpdate();
      },
      texts: () => this.requestUpdate(),
    });

    let delegatesFocus = false;

    for (const type of classesOf(element)) {
      this.#styles ??= classStyles.get(type);
      delegatesFocus ||= classesDelegatingFocus.has(type);

      for (const each of classProps.get(type) ?? []) {
        if (each.attribute !== undefined && !this.#attributes.has(each.attribute)) {
          this.#attributes.set(each.attribute, each);
        }

        if (stateKeys.has(each.key) && element instanceof FaceComponent && !this.#states.has(each.key)) {
          this.#states.set(each.key, each);
        }
      }
    }

    this.#delegatesFocus = delegatesFocus;
    this.#applyStyles();
  }

  get theme(): Theme {
    return this.#link.theme;
  }

  get i18n(): I18nAdapter | undefined {
    return this.#link.i18n;
  }

  get formDisabled(): boolean {
    return this.#formDisabled;
  }

  get internals(): ElementInternals {
    return internalsOf(this.element);
  }

  get updateComplete(): Promise<boolean> {
    return this.#pending ?? Promise.resolve(true);
  }

  addController(controller: ReactiveController): void {
    this.#controllers.add(controller);

    // A controller added later still starts.
    if (this.#connected) {
      controller.hostConnected?.();
    }
  }

  removeController(controller: ReactiveController): void {
    this.#controllers.delete(controller);
  }

  requestUpdate(): void {
    this.syncForm();

    if (this.#connected && this.#pending === null) {
      // Not the pending one any more: `flush()` did its update already.
      const pending: Promise<boolean> = Promise.resolve().then(
        () => (this.#pending === pending ? this.#update() : true),
      );

      this.#pending = pending;
    }
  }

  // The pending update at once: for who reads the element's shadow root, which then is what the props say. Not from
  // inside an update (a controller's, the render's own reads).
  flush(): void {
    if (this.#pending !== null && !this.#updating) {
      this.#update();
    }
  }

  claim(
    render: (() => VElement) | undefined,
    validate: (() => FormValidity | undefined) | undefined,
    formValue: (() => string | FormData | null) | undefined,
  ): ComponentHost {
    if (this.#claimed) {
      throw new Error('The element has a host already.');
    }

    this.#claimed = true;
    this.#render = render;
    this.#validate = validate;
    this.#ownFormValue = formValue;

    return this;
  }

  connected(): void {
    this.#connected = true;
    this.#link.connect(this.element);
    this.#controllers.forEach((controller) => controller.hostConnected?.());
    this.requestUpdate();
  }

  disconnected(): void {
    this.#connected = false;
    this.#link.disconnect();
    this.#controllers.forEach((controller) => controller.hostDisconnected?.());
  }

  propValue(prop: ClassProp): unknown {
    return this.#values.has(prop.key) ? this.#values.get(prop.key) : prop.initial;
  }

  // A value that is not of the prop's type throws; `null` only fits a prop whose default it is.
  setPropValue(prop: ClassProp, given: unknown): void {
    const fits = isOfType(given, prop.type) || (prop.orObject && isOfType(given, Object));

    if (!fits && !(given === null && prop.initial === null)) {
      throw new TypeError(`The property "${prop.key}" must be ${typeNames.get(prop.type)}.`);
    }

    const value = given === null || prop.normalize === undefined ? given : prop.normalize(given, this.element);

    if (value !== null && prop.check?.(value) === false) {
      throw new RangeError(`The property "${prop.key}" has an invalid value: ${String(value)}.`);
    }

    if (this.#states.has(prop.key)) {
      this.#changed.add(prop.key);
    }

    if (this.#store(prop, value) && prop.reflected && prop.attribute !== undefined) {
      const text = toAttribute(value, prop.type);

      this.#reflecting = true;

      try {
        if (text === null) {
          this.element.removeAttribute(prop.attribute);
        } else {
          this.element.setAttribute(prop.attribute, text);
        }
      } finally {
        this.#reflecting = false;
      }
    }
  }

  // An observed attribute changed: it sets its prop (removed, or with a text that is no value: the default).
  attributeChanged(name: string): void {
    if (this.#reflecting) {
      return;
    }

    const prop = this.#attributes.get(name);

    if (prop === undefined) {
      this.requestUpdate();

      return;
    }

    if (!this.#changed.has(prop.key)) {
      this.#store(prop, this.#startValue(prop));
    }
  }

  // A form's reset: the state props go back to their start values, and their attributes count again.
  formReset(): void {
    this.#changed.clear();
    this.#states.forEach((prop) => this.#store(prop, this.#startValue(prop)));
    this.requestUpdate();
  }

  // A form-associated element's form value and validity into its internals, as its props are now. Not before the
  // element has its host: its own fields are not there yet.
  syncForm(): void {
    if (!this.#claimed || !(this.element instanceof FaceComponent)) {
      return;
    }

    const validity = this.#validate?.();

    this.internals.setFormValue(this.#formValue());
    this.internals.setValidity(validity?.flags ?? {}, validity?.message);
  }

  setFormDisabled(disabled: boolean): void {
    if (disabled !== this.#formDisabled) {
      this.#formDisabled = disabled;
      this.requestUpdate();
    }
  }

  #formValue(): string | FormData | null {
    if (this.#ownFormValue !== undefined) {
      return this.#ownFormValue();
    }

    const checked = this.#states.get('checked');
    const values = this.#states.get('values');
    const value = this.#states.get('value');

    if (checked !== undefined) {
      return this.propValue(checked) === true ? String(value === undefined ? 'on' : this.propValue(value)) : null;
    }

    if (values !== undefined) {
      const name = this.element.getAttribute('name') ?? '';
      const data = new FormData();

      if (name === '') {
        return null;
      }

      for (const each of this.propValue(values) as readonly unknown[]) {
        data.append(name, String(each));
      }

      return data;
    }

    if (value === undefined) {
      return null;
    }

    return this.propValue(value) === null ? '' : String(this.propValue(value));
  }

  // What a prop's attribute says now: its value, else (no attribute, or a text that is no valid value) the default.
  #startValue(prop: ClassProp): unknown {
    const text = prop.attribute === undefined ? null : this.element.getAttribute(prop.attribute);
    const read = text === null ? undefined : fromAttribute(text, prop.type);
    const value = read === undefined || prop.normalize === undefined ? read : prop.normalize(read, this.element);

    return value === undefined || prop.check?.(value) === false ? prop.initial : value;
  }

  // Whether the value was another one.
  #store(prop: ClassProp, value: unknown): boolean {
    if (Object.is(this.propValue(prop), value)) {
      return false;
    }

    this.#values.set(prop.key, value);
    this.requestUpdate();

    return true;
  }

  #update(): boolean {
    this.#pending = null;

    if (!this.#connected) {
      return true;
    }

    // A server's markup stays as it is until the element has its properties.
    if (this.#render !== undefined && this.element.hasAttribute(DEFER_HYDRATION)) {
      this.#root();

      if (this.#served) {
        return true;
      }
    }

    this.#updating = true;

    try {
      this.#controllers.forEach((controller) => controller.hostUpdate?.());

      if (this.#render !== undefined) {
        const root = this.#root();

        // The first render over a server's markup takes its elements over, any other one changes its own.
        if (this.#served) {
          this.#served = false;
          hydrateTree(this.#render(), root);
        } else {
          renderTree(this.#render(), root);
        }
      }

      this.#controllers.forEach((controller) => controller.hostUpdated?.());
    } catch (error) {
      // Like an error nobody caught, not one of whoever asked for the update or read the shadow root. The element
      // keeps what it showed, and renders again with its next change.
      reportError(error);
    } finally {
      this.#updating = false;
    }

    // `false`: a change during the update asked for another one.
    return this.#pending === null;
  }

  // The shadow root, made when first needed: by the stylesheet or the first render. An element with neither has none.
  // Kept here: the element's own `shadowRoot` flushes.
  #root(): ShadowRoot {
    if (this.#shadowRoot === undefined) {
      // A server's markup gave the element its shadow root already (a declarative one): taken over as it is. Not
      // `attachShadow()`, which would empty it.
      const served = nativeShadowRoot.call(this.element);

      this.#served = served !== null;

      this.#shadowRoot = served ?? this.element.attachShadow({
        mode: 'open',
        delegatesFocus: this.element instanceof FaceComponent || this.#delegatesFocus,
      });

      passContentOn(this.#shadowRoot);
    }

    return this.#shadowRoot;
  }

  // Its own stylesheet first; one adopted by another (a popup's placement) stays.
  #applyStyles(): void {
    if (this.#styles !== undefined) {
      const root = this.#root();
      const sheet = this.#styles.styleSheet(this.theme);
      const old = this.#sheet;

      this.#sheet = sheet;
      root.adoptedStyleSheets = [sheet, ...root.adoptedStyleSheets.filter((each) => each !== old && each !== sheet)];

      // The server's copy of the styles, once the stylesheet all elements of the theme share is there.
      root.querySelector(`style[${SERVER_STYLE}]`)?.remove();
    }
  }
}

// --- The base classes ---

// The browser's `shadowRoot` of an element: the host reads it past the element's own getter, which flushes.
const nativeShadowRoot = (typeof Element === 'undefined'
  ? () => null
  : Object.getOwnPropertyDescriptor(Element.prototype, 'shadowRoot')!.get!) as (this: Element) => ShadowRoot | null;

/** The base of an element: it gives its host the browser's calls. An element with props or styles: `component()`. */
class Component extends ElementBase {
  // Its removal renders: the takeover of a server's markup that waited for the properties.
  static readonly observedAttributes: readonly string[] = [DEFER_HYDRATION];

  constructor() {
    super();
    hosts.set(this, new Host(this));
    takeOverProps(this);
    putAccessorsAside(this);
  }

  // Reading the shadow root runs a pending render first (like reading `offsetWidth` applies a pending layout): who
  // looks inside the element sees what its props say, without waiting for the batched render.
  override get shadowRoot(): ShadowRoot | null {
    hosts.get(this)?.flush();

    return super.shadowRoot;
  }

  connectedCallback(): void {
    setAccessorsPutAside(this);
    hostOf(this).connected();
  }

  disconnectedCallback(): void {
    hostOf(this).disconnected();
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (oldValue !== newValue) {
      hostOf(this).attributeChanged(name);
    }
  }
}

const internals = new WeakMap<Component, ElementInternals>();

/**
 * The base of a form-associated element (a field, a button): what the browser's form controls have, from the
 * element's internals.
 */
class FaceComponent extends Component {
  static readonly formAssociated = true;

  constructor() {
    super();
    internals.set(this, this.attachInternals());
  }

  get form(): HTMLFormElement | null {
    return internalsOf(this).form;
  }

  get labels(): NodeList {
    return internalsOf(this).labels;
  }

  get validity(): ValidityState {
    hostOf(this).syncForm();

    return internalsOf(this).validity;
  }

  get validationMessage(): string {
    hostOf(this).syncForm();

    return internalsOf(this).validationMessage;
  }

  get willValidate(): boolean {
    hostOf(this).syncForm();

    return internalsOf(this).willValidate;
  }

  checkValidity(): boolean {
    hostOf(this).syncForm();

    return internalsOf(this).checkValidity();
  }

  reportValidity(): boolean {
    hostOf(this).syncForm();

    return internalsOf(this).reportValidity();
  }

  formResetCallback(): void {
    hostOf(this).formReset();
  }

  formDisabledCallback(disabled: boolean): void {
    hostOf(this).setFormDisabled(disabled);
  }
}

function internalsOf(element: Component): ElementInternals {
  const result = internals.get(element);

  if (result === undefined) {
    throw new Error('The element has no internals.');
  }

  return result;
}

// --- Classes with props and styles ---

/** What is fixed for a class of elements; `P`: the members its props give them. */
type ComponentConfig<P, E = Record<never, never>> = {
  /** Its props; a base class's stay. */
  props?: PropDefinitions<P>;
  /** Its stylesheet, adopted into its shadow root with the provider's theme. None: no stylesheet of its own. */
  styles?: ThemedStyles;
  /**
   * Whether a focus on the element goes to the first focusable element of its shadow root (`delegatesFocus`): an
   * element around an inner control. A form-associated element's always does.
   */
  delegatesFocus?: boolean;
  /**
   * Attributes of the host that are no props, whose change renders: what the element reads from itself in its
   * render (the ARIA attributes it hands on to an inner control).
   */
  observedAttributes?: readonly string[];
  /** The events it fires itself: their classes, which type the element's listeners. */
  events?: EventDefinitions<E>;
  /**
   * What its render gives without an element, from the props' values: for a server, which has no elements
   * (`serverMarkupOf`). The same tree as the element's first render, without its handlers. Left out: a server
   * renders nothing of the element.
   */
  view?: (props: NoInfer<P>, context: ViewContext) => VElement;
};

/** What a view has besides the props, where there is no element. */
type ViewContext = {
  /** The provider's theme, else the default one. */
  readonly theme: Theme;
  /** The provider's adapter; none: English texts. */
  readonly i18n: I18nAdapter | undefined;
  /** The names of the slots that have content (`''`: the default slot). */
  readonly slots: ReadonlySet<string>;
};

/** An element's shadow root as a server gives it: the content of its `<template shadowrootmode="open">`. */
type ServerMarkup = {
  /** The styles (a `<style>`, which the element replaces by its stylesheet) and the view, as HTML. */
  readonly html: string;
  /** Whether the template has `shadowrootdelegatesfocus`. */
  readonly delegatesFocus: boolean;
};

/** An event an element fires. */
type EventDefinition<T> = {
  /**
   * Its class, with a detail's type as its type argument: `Event`, `CustomEvent<PanelToggleDetail>`. It types the
   * element's listeners of the event.
   */
  readonly type: abstract new(...parameters: never[]) => T;
};

/** An events table: a definition per event of `E`, its events by their names. */
type EventDefinitions<E> = { readonly [K in keyof E]: EventDefinition<E[K]> };

/** An element's listener members for the events `E` it declares: the listener gets the event's own type. */
type EventListeners<E> = {
  addEventListener<K extends keyof E & string>(
    type: K,
    listener: (event: E[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof E & string>(
    type: K,
    listener: (event: E[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
};

/** The class of an element with these props and styles. */
function component<P = Record<never, never>, E = Record<never, never>>(
  config: ComponentConfig<P, E>,
): new() => EventListeners<E> & Component & P {
  return define(Component, config) as unknown as new() => EventListeners<E> & Component & P;
}

/** The class of a form-associated element with these props and styles. */
function faceComponent<P = Record<never, never>, E = Record<never, never>>(
  config: ComponentConfig<P, E>,
): new() => EventListeners<E> & FaceComponent & P {
  return define(FaceComponent, config) as unknown as new() => EventListeners<E> & FaceComponent & P;
}

function define<P, E>(Base: typeof Component, config: ComponentConfig<P, E>): typeof Component {
  // The table as the code reads it: the types of its entries depend on `P`.
  const definitions = (config.props ?? {}) as Readonly<Record<string, RawDefinition>>;

  const props = Object.entries(definitions).map(([key, definition]): ClassProp => ({
    key,
    type: definition.type,
    orObject: definition.orObject ?? false,
    initial: definition.default,
    check: definition.check,
    normalize: definition.normalize,
    attribute: definition.attr === undefined ? undefined : (definition.attr.name ?? kebabCase(key)),
    reflected: definition.attr?.reflected === true,
  }));

  class Defined extends Base {
    static override readonly observedAttributes: readonly string[] = [
      ...((Base as { observedAttributes?: readonly string[] }).observedAttributes ?? []),
      ...props.flatMap(({ attribute }) => (attribute === undefined ? [] : [attribute])),
      ...(config.observedAttributes ?? []),
    ];
  }

  for (const each of props) {
    Object.defineProperty(Defined.prototype, each.key, {
      configurable: true,
      enumerable: true,
      get(this: Component): unknown {
        return hostOf(this).propValue(each);
      },
      set(this: Component, value: unknown): void {
        hostOf(this).setPropValue(each, value);
      },
    });
  }

  classProps.set(Defined, props);

  if (config.styles !== undefined) {
    classStyles.set(Defined, config.styles);
  }

  if (config.delegatesFocus === true) {
    classesDelegatingFocus.add(Defined);
  }

  if (config.view !== undefined) {
    classViews.set(Defined, config.view);
  }

  return Defined;
}

// A property set before the element was defined (a framework that renders early) is an own property that hides the
// prop's accessor: taken away and set again, through the accessor.
function takeOverProps(element: Component): void {
  const values = element as unknown as Record<string, unknown>;

  for (const type of classesOf(element)) {
    for (const { key } of classProps.get(type) ?? []) {
      if (Object.hasOwn(element, key)) {
        const value = values[key];

        delete values[key];
        values[key] = value;
      }
    }
  }
}

// What was set before the element was defined on accessors of its class's own (a choice field's `value` and
// `options`), until it is connected.
const accessorsAside = new WeakMap<Component, ReadonlyMap<string, unknown>>();

// The accessors need the class's fields, which are set after the base's constructor: so there their values are only
// taken away.
function putAccessorsAside(element: Component): void {
  const values = element as unknown as Record<string, unknown>;
  const aside = new Map(
    Object.keys(element).filter((key) => hasOwnSetter(element, key)).map((key) => [key, values[key]]),
  );

  if (aside.size > 0) {
    aside.forEach((_value, key) => delete values[key]);
    accessorsAside.set(element, aside);
  }
}

// Set once the element is connected, so after its attributes: what the app set wins, as on a defined element.
function setAccessorsPutAside(element: Component): void {
  const values = element as unknown as Record<string, unknown>;
  const aside = accessorsAside.get(element);

  accessorsAside.delete(element);
  aside?.forEach((value, key) => values[key] = value);
}

// Whether an element's class (or one it extends, up to the base) has a setter of that name.
function hasOwnSetter(element: Component, key: string): boolean {
  for (
    let type: object = Object.getPrototypeOf(element);
    type !== Component.prototype;
    type = Object.getPrototypeOf(type)
  ) {
    const property = Object.getOwnPropertyDescriptor(type, key);

    if (property !== undefined) {
      return property.set !== undefined;
    }
  }

  return false;
}

// --- Declarations (the props of a class, as the React and the Vue components read them) ---

/** A prop of an element. */
type PropDeclaration = {
  readonly name: string;
  /** The word of its `type`. */
  readonly type: 'string' | 'number' | 'boolean' | 'array' | 'object' | 'function';
  /** Whether `null` is a value of it (its default is). */
  readonly nullable: boolean;
  readonly default: unknown;
  /** Its attribute's name; left out: a property only. */
  readonly attribute?: string;
  readonly reflected: boolean;
};

/** The props of an element's class, its base classes' included, and whether it is form-associated. */
type ComponentDeclaration = {
  readonly formAssociated: boolean;
  readonly props: readonly PropDeclaration[];
};

const typeWords = new Map<PropType, PropDeclaration['type']>([
  [String, 'string'],
  [Number, 'number'],
  [Boolean, 'boolean'],
  [Array, 'array'],
  [Object, 'object'],
  [Function, 'function'],
]);

/**
 * The props of a class of `component()` or `faceComponent()`, also of a subclass of one (an element's class, the
 * class registered under a tag); `undefined` for any other class.
 */
function declarationOf(type: abstract new() => object): ComponentDeclaration | undefined {
  if (!(type.prototype instanceof Component)) {
    return undefined;
  }

  // From the base to the class itself: the nearest one counts.
  const classes: object[] = [];

  for (let each: object | null = type; each !== null; each = Object.getPrototypeOf(each)) {
    classes.unshift(each);
  }

  const props = new Map<string, PropDeclaration>();

  for (const each of classes) {
    for (const prop of classProps.get(each) ?? []) {
      props.set(prop.key, {
        name: prop.key,
        type: typeWords.get(prop.type) ?? 'object',
        nullable: prop.initial === null,
        default: prop.initial,
        ...(prop.attribute === undefined ? {} : { attribute: prop.attribute }),
        reflected: prop.reflected,
      });
    }
  }

  return {
    formAssociated: type.prototype instanceof FaceComponent,
    props: [...props.values()],
  };
}

/**
 * The shadow root of an element of the class `type` as HTML, for a server: its styles in the theme and its view of
 * the given props (one left out: its default). `undefined` for a class without a view, of which a server renders
 * nothing. No DOM is used.
 */
function serverMarkupOf(
  type: abstract new() => object,
  given: Readonly<Record<string, unknown>>,
  context: ViewContext,
): ServerMarkup | undefined {
  let view: ((props: never, context: ViewContext) => VElement) | undefined;
  let styles: ThemedStyles | undefined;
  let delegatesFocus = type.prototype instanceof FaceComponent;
  const props: Record<string, unknown> = {};

  // From the class itself to the base: the nearest one counts.
  for (let each: object | null = type; each !== null; each = Object.getPrototypeOf(each)) {
    view ??= classViews.get(each);
    styles ??= classStyles.get(each);
    delegatesFocus ||= classesDelegatingFocus.has(each);

    for (const prop of classProps.get(each) ?? []) {
      if (!(prop.key in props)) {
        props[prop.key] = given[prop.key] ?? prop.initial;
      }
    }
  }

  if (view === undefined) {
    return undefined;
  }

  const style = styles === undefined ? '' : `<style ${SERVER_STYLE}>${themedCss(styles.source, context.theme)}</style>`;

  return { html: style + renderToString(view(props as never, context)), delegatesFocus };
}
