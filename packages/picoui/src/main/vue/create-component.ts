import type { Prop, VNode } from 'vue';
import { camelize, computed, defineComponent, h } from 'vue';

import { addContentRenderer } from '../components/shared/app-content.js';
import type { PropDeclaration } from '../components/shared/component.js';
import { declarationOf } from '../components/shared/component.js';
import { createRegistry } from '../components/shared/registry.js';
import { createPlacePortals } from '../wrappers/place-portals.js';
import type { PropSyncOptions } from '../wrappers/prop-sync.js';
import { createPropSync } from '../wrappers/prop-sync.js';
import type { UiComponent, VueContent } from './api/index.js';
import { RenderContent } from './content.js';
import { PlacePortalsContent, vueRenderer } from './place-portals.js';
import { plain } from './plain.js';
import { useProviderAssignment } from './provider.js';

export type { ComponentSettings, ModelSettings };
export { createComponent, createField };

addContentRenderer(vueRenderer);

type Values = Readonly<Record<string, unknown>>;

type ComponentSettings<E extends HTMLElement = HTMLElement> = PropSyncOptions & {
  // Props beside those the class declares, which become the members of the same names: those of `defaults` and
  // `onlyGiven` that are props of the component.
  more?: Readonly<Record<string, Prop<unknown>>>;
  // What `v-model` binds, by its prop: `modelValue`, or a name of its own (`v-model:selected`).
  models?: Readonly<Record<string, ModelSettings>>;
  // The events the component gives as plain values, by their names.
  events?: Readonly<Record<string, EventSettings<E>>>;
  // The named slots; those of `rowSlots` are rows of the element (buttons, badges), whose items are what is in them.
  slots?: readonly string[];
  rowSlots?: readonly string[];
  // A prop's value as the element takes it, and the content it has for slots of the element, by their names.
  toElement?: Readonly<Record<string, (value: unknown) => unknown>>;
  contents?: (values: Values) => Readonly<Record<string, VueContent>>;
};

type ModelSettings = {
  // The property with the value.
  property: string;
  // The type of the prop, which Vue needs for an attribute without a value.
  type: Prop<unknown>;
  // The event that reports the user's change.
  event: string;
  // The property's value of the model's.
  toElement?: (model: unknown) => unknown;
  // The model's value after the event; the property's by default.
  read?: (element: HTMLElement, event: Event, props: Values) => unknown;
};

type EventSettings<E extends HTMLElement> = {
  // What the listener gets: read from the element, or from the event's detail.
  values: (element: E, event: Event) => readonly unknown[];
  // Whether a listener does it in place of the element, whose own way (a page load) is then canceled.
  cancel?: boolean;
};

const constructors = {
  string: String,
  number: Number,
  boolean: Boolean,
  array: Array,
  object: Object,
  function: Function,
} as const satisfies Record<PropDeclaration['type'], unknown>;

/** The Vue component of a field: like `createComponent`, with its `v-model` and the event `blur`. */
function createField<P, S extends string = never, E extends HTMLElement = HTMLElement>(
  name: string,
  type: new() => E,
  { model, ...settings }: ComponentSettings<E> & { model: ModelSettings },
): UiComponent<P, S> {
  return createComponent(name, type, { ...settings, models: { modelValue: model } }, true);
}

/**
 * The Vue component of an element: its props are those its class declares (see `createPropSync`), by the names they
 * have in markup (`readonly` for `readOnly`). Everything else it is given (`class`, `id`, listeners) goes to the
 * element, by Vue. The class is registered on the first render, as a subclass under a tag of its own
 * (`internal-<name>-1`, …).
 */
function createComponent<P, S extends string = never, E extends HTMLElement = HTMLElement>(
  name: string,
  type: new() => E,
  settings: ComponentSettings<E> = {},
  isField = false,
): UiComponent<P, S> {
  const { more = {}, models = {}, events = {}, slots: slotNames = [], rowSlots = [], toElement = {}, contents } =
    settings;

  const modelEntries = Object.entries(models);
  // The models last: the others may be what gives their values a meaning (the options, the mode).
  const onlyGiven = [...(settings.onlyGiven ?? []), ...modelEntries.map(([, model]) => model.property)];
  const tagOf = createRegistry(name, () => class extends type {});
  const syncProps = createPropSync(type, { defaults: settings.defaults ?? {}, onlyGiven });

  // An accessor the class defines itself is no prop; `more` has those that are props here.
  const declared = (declarationOf(type)?.props ?? [])
    .filter((prop) => !onlyGiven.includes(prop.name))
    .map((prop) => ({ ...prop, vueName: camelize(prop.attribute ?? prop.name) }));

  // Each prop's property.
  const properties = new Map([
    ...declared.map((prop) => [prop.vueName, prop.name] as const),
    ...Object.keys(more).map((key) => [key, key] as const),
  ]);

  // The default `undefined`: else Vue makes a boolean that is not given `false`.
  const optional = (prop: unknown) => ({ type: prop, default: undefined });

  const component = defineComponent({
    name: componentName(name),
    props: {
      ...Object.fromEntries(declared.map((prop) => [prop.vueName, optional(constructors[prop.type])])),
      ...Object.fromEntries(Object.entries(more).map(([key, prop]) => [key, optional(prop)])),
      ...Object.fromEntries(modelEntries.map(([key, model]) => [key, optional(model.type)])),
      // `modelModifiers`: Vue applies `.trim` and `.number` itself; not declared, it would be an attribute.
      ...('modelValue' in models && { modelModifiers: Object }),
      // Props, not `emits`: so the component knows whether there is a listener. Several are a list.
      ...Object.fromEntries(Object.keys(events).map((event) => [listenerName(event), optional([Function, Array])])),
    } as Record<string, Prop<unknown>>,
    emits: [...modelEntries.map(([key]) => `update:${key}`), ...(isField ? ['blur'] : [])],
    setup(props: Values, { emit, slots }) {
      const assignProvider = useProviderAssignment();

      // One each: a list is copied only when it changed itself, so an element gets no new list with every keystroke.
      const values = [
        ...[...properties].map(([key, property]) =>
          [
            property,
            computed(() => convert(plain(props[key]), toElement[key])),
          ] as const
        ),
        ...modelEntries.map(([key, model]) =>
          [
            model.property,
            computed(() => convert(plain(props[key]), model.toElement)),
          ] as const
        ),
      ];

      const portals = createPlacePortals<VNode>();
      const listeners: Record<string, (event: Event) => void> = {};

      for (const [key, model] of modelEntries) {
        // One event may report several models (the calendar's view and date).
        const others = listeners[listenerName(model.event)];

        listeners[listenerName(model.event)] = (event) => {
          others?.(event);

          if (isOwn(event)) {
            const element = event.currentTarget as HTMLElement;

            emit(`update:${key}`, model.read?.(element, event, props) ?? Reflect.get(element, model.property));
          }
        };
      }

      for (const [event, { values: valuesOf, cancel = false }] of Object.entries(events)) {
        listeners[listenerName(event)] = (each) => {
          const given = props[listenerName(event)];

          if (given !== undefined && isOwn(each)) {
            const values = valuesOf(each.currentTarget as E, each);

            if (cancel) {
              each.preventDefault();
            }

            [given].flat().forEach((listener) => (listener as (...args: unknown[]) => void)(...values));
          }
        };
      }

      if (isField) {
        listeners['onFocusout'] = (event) => emit('blur', event);
      }

      return () => {
        const given = Object.fromEntries(values.map(([property, value]) => [property, value.value]));

        // Before the element is in the page: the first time it shows, it has its props.
        const sync = ({ el }: VNode) => {
          assignProvider(el as HTMLElement);
          vueRenderer.register(el as HTMLElement, portals);
          syncProps(el as HTMLElement, given);
        };

        // Each in a wrapper of the app's nodes, so they are one slotted element.
        const named = [...slotNames, ...rowSlots].flatMap((slot) => {
          const content = slots[slot]?.();

          return content === undefined ? [] : [slotted(slot, content, rowSlots.includes(slot))];
        });

        const placed = Object.entries(contents?.(props) ?? {}).map(([slot, content]) =>
          slotted(slot, [h(RenderContent, { content })], false)
        );

        return h(tagOf(), { ...listeners, onVnodeBeforeMount: sync, onVnodeBeforeUpdate: sync }, [
          ...named,
          ...placed,
          ...(slots['default']?.() ?? []),
          h(PlacePortalsContent, { key: 'places', portals }),
        ]);
      };
    },
  });

  return component as unknown as UiComponent<P, S>;
}

// A row's wrapper has no box of its own: what is in it are the row's items, with the row's gap between them.
function slotted(slot: string, content: VNode[], isRow: boolean): VNode {
  return h('span', { key: `slot-${slot}`, slot, style: isRow ? { display: 'contents' } : undefined }, content);
}

// A prop that is not given stays so.
function convert(value: unknown, by: ((value: unknown) => unknown) | undefined): unknown {
  return value === undefined || by === undefined ? value : by(value);
}

// The element's own event, not one that bubbles from its content (a field's `change` in a tab's panel).
function isOwn(event: Event): boolean {
  return event.target === event.currentTarget;
}

// `navigate`: `onNavigate`, as Vue names the listener of `@navigate`.
function listenerName(event: string): string {
  return `on${capitalize(event)}`;
}

// `text-field`: `TextField`, as Vue's devtools and warnings show it.
function componentName(name: string): string {
  return capitalize(camelize(name));
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
