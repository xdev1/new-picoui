import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import type { ElementEntry, ElementMembers, ElementTypes } from '../../../scripts/elements.js';
import {
  elementsManifest,
  elementsMarkdown,
  elementTypes,
  reactComponents,
  vueComponents,
} from '../../../scripts/elements.js';
import { component, declarationOf, faceComponent } from '../../main/components/shared/component.js';

class PanelElement extends component({
  description: 'A panel with a heading.',
  props: {
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The text of its heading.',
    },
    maxRows: {
      type: Number,
      default: 3,
      attr: {},
    },
    items: {
      type: Array,
      default: [] as readonly string[],
      description: 'Its rows: a | b.',
    },
    load: {
      type: Function,
      default: null as (() => void) | null,
    },
  },
  slots: {
    '': 'The content.',
    actions: 'Buttons at the end of the header.',
  },
  parts: {
    header: 'The line with the heading.',
  },
  events: {
    toggle: {
      type: CustomEvent<{ open: boolean }>,
      description: 'Fired when the user opens or closes it.',
    },
  },
}) {}

// What a class declares is what the script reads: a `tsc` error here when the two shapes differ.
function entryOf(
  tag: string,
  type: abstract new() => object,
  types: ElementTypes,
): ElementEntry {
  const declaration = declarationOf(type);

  if (declaration === undefined) {
    throw new Error(`${type.name} is no component.`);
  }

  return { tag, className: type.name, declaration, types };
}

const panel = entryOf('ui-panel', PanelElement, {
  props: {
    heading: { text: 'string' },
    maxRows: { text: 'PanelRows', resolved: '1 | 2 | 3' },
    items: { text: 'readonly string[]' },
    load: { text: '(() => void) | null' },
  },
  events: {
    toggle: { text: 'CustomEvent<{ open: boolean; }>' },
  },
});

describe('elementsManifest', () => {
  const manifest = elementsManifest([panel], 'src/main/ui/index.ts');
  const declaration = manifest.modules[0]?.declarations[0];

  it('declares the class as a custom element under its tag', () => {
    expect(manifest.schemaVersion).toBe('2.1.0');
    expect(declaration).toMatchObject({
      kind: 'class',
      name: 'PanelElement',
      description: 'A panel with a heading.',
      customElement: true,
      tagName: 'ui-panel',
    });
    expect(manifest.modules[0]?.exports).toEqual([
      {
        kind: 'custom-element-definition',
        name: 'ui-panel',
        declaration: { name: 'PanelElement', module: 'src/main/ui/index.ts' },
      },
    ]);
  });

  it('gives the props as fields, with what is not set left out', () => {
    expect(declaration?.members).toEqual([
      {
        kind: 'field',
        name: 'heading',
        type: { text: 'string' },
        default: '\'\'',
        description: 'The text of its heading.',
        attribute: 'heading',
        reflects: true,
      },
      {
        kind: 'field',
        name: 'maxRows',
        type: { text: 'PanelRows', resolved: '1 | 2 | 3' },
        default: '3',
        attribute: 'max-rows',
      },
      {
        kind: 'field',
        name: 'items',
        type: { text: 'readonly string[]' },
        default: '[]',
        description: 'Its rows: a | b.',
      },
      { kind: 'field', name: 'load', type: { text: '(() => void) | null' }, default: 'null' },
    ]);
  });

  it('gives the attributes with their fields', () => {
    expect(declaration?.attributes).toEqual([
      {
        name: 'heading',
        type: { text: 'string' },
        default: '\'\'',
        description: 'The text of its heading.',
        fieldName: 'heading',
      },
      { name: 'max-rows', type: { text: 'PanelRows', resolved: '1 | 2 | 3' }, default: '3', fieldName: 'maxRows' },
    ]);
  });

  it('gives the slots, the parts and the events', () => {
    expect(declaration?.slots).toEqual([
      { name: '', description: 'The content.' },
      { name: 'actions', description: 'Buttons at the end of the header.' },
    ]);
    expect(declaration?.cssParts).toEqual([{ name: 'header', description: 'The line with the heading.' }]);
    expect(declaration?.events).toEqual([
      {
        name: 'toggle',
        description: 'Fired when the user opens or closes it.',
        type: { text: 'CustomEvent<{ open: boolean; }>' },
      },
    ]);
  });
});

describe('elementsMarkdown', () => {
  it('writes a table each of what an element declares', () => {
    expect(elementsMarkdown([panel])).toBe(`# Elements

## \`<ui-panel>\`

A panel with a heading.

### Properties

| Property | Attribute | Type | Default | Description |
| --- | --- | --- | --- | --- |
| \`heading\` | \`heading\` (reflected) | \`string\` | \`''\` | The text of its heading. |
| \`maxRows\` | \`max-rows\` | \`PanelRows\`: \`1 \\| 2 \\| 3\` | \`3\` |  |
| \`items\` |  | \`readonly string[]\` | \`[]\` | Its rows: a \\| b. |
| \`load\` |  | \`(() => void) \\| null\` | \`null\` |  |

### Slots

| Name | Description |
| --- | --- |
| (default) | The content. |
| \`actions\` | Buttons at the end of the header. |

### Parts

| Name | Description |
| --- | --- |
| \`header\` | The line with the heading. |

### Events

| Name | Type | Description |
| --- | --- | --- |
| \`toggle\` | \`CustomEvent<{ open: boolean; }>\` | Fired when the user opens or closes it. |
`);
  });

  it('leaves out what an element does not declare', () => {
    class FieldElement extends faceComponent({}) {}

    expect(elementsMarkdown([entryOf('ui-field', FieldElement, { props: {}, events: {} })])).toBe(`# Elements

## \`<ui-field>\`

Form-associated.
`);
  });

  it('throws for a prop or an event without a type', () => {
    const { events, props } = panel.types;

    expect(() => elementsMarkdown([{ ...panel, types: { props: {}, events } }])).toThrow(
      '<ui-panel>: no type of heading in its props.',
    );
    expect(() => elementsManifest([{ ...panel, types: { props, events: {} } }], 'index.ts')).toThrow(
      '<ui-panel>: no type of toggle in its events.',
    );
  });
});

describe('elementTypes', () => {
  const root = join(import.meta.dirname, '../../..');
  const read = (members: Readonly<Record<string, ElementMembers>>) =>
    elementTypes(join(root, 'tsconfig.json'), join(root, 'src/main/ui/index.ts'), members);

  it('gives the TypeScript types of the props and the events of a tag', () => {
    expect(
      read({
        'ui-menu-button': { props: ['items', 'disabled'], events: [] },
        'ui-tabs': { props: ['tabAlign'], events: ['change'] },
        'ui-number-field': { props: ['value'], events: [] },
      }),
    ).toEqual({
      'ui-menu-button': {
        props: { items: { text: 'readonly MenuEntry[]' }, disabled: { text: 'boolean' } },
        events: {},
      },
      'ui-tabs': {
        props: { tabAlign: { text: 'TabsAlign | null' } },
        events: { change: { text: 'Event' } },
      },
      'ui-number-field': { props: { value: { text: 'number | null' } }, events: {} },
    });
  });

  it('throws for a tag, a prop or an event it does not find', () => {
    expect(() => read({ 'ui-nothing': { props: [], events: [] } })).toThrow(
      '<ui-nothing> is not in HTMLElementTagNameMap.',
    );
    expect(() => read({ 'ui-button': { props: ['nothing'], events: [] } })).toThrow(
      '<ui-button>: its type has no property nothing.',
    );
    expect(() => read({ 'ui-button': { props: [], events: ['nothing'] } })).toThrow(
      '<ui-button>: its type has no event nothing.',
    );
  });

  it('gives an alias with what it stands for', () => {
    expect(read({ 'ui-button': { props: ['variant'], events: [] } })).toEqual({
      'ui-button': {
        props: {
          variant: {
            text: 'ButtonVariant',
            resolved: '\'danger\' | \'link\' | \'primary\' | \'secondary\' | \'subtle\'',
          },
        },
        events: {},
      },
    });
  });
});

describe('reactComponents', () => {
  const root = join(import.meta.dirname, '../../..');
  const components = reactComponents(join(root, 'tsconfig.json'), join(root, 'src/main/react/index.ts'));

  it('reads the components of the React entry, also those a factory makes, and no other function', () => {
    const names = components.map(({ name }) => name);

    expect(names).toContain('Button');
    expect(names).toContain('TextField');
    expect(names).not.toContain('localSource');
  });

  it('gives a component\'s props with their declared types and their TSDoc', () => {
    const button = components.find(({ name }) => name === 'Button');

    expect(button?.propsType).toBe('ButtonProps');
    expect(button?.props.find(({ name }) => name === 'variant')).toEqual({
      name: 'variant',
      type: { text: 'ButtonVariant', resolved: '\'danger\' | \'link\' | \'primary\' | \'secondary\' | \'subtle\'' },
      optional: true,
      description: '',
    });
    expect(button?.props.find(({ name }) => name === 'children')).toMatchObject({
      type: { text: 'ReactNode' },
      description: 'The content: text, icons.',
    });
    // Not the props of every HTML element.
    expect(button?.props.map(({ name }) => name)).toEqual([
      'type',
      'variant',
      'size',
      'disabled',
      'form',
      'children',
      'onClick',
      'ref',
    ]);
  });
});

describe('vueComponents', () => {
  const root = join(import.meta.dirname, '../../..');
  const components = vueComponents(join(root, 'tsconfig.json'), join(root, 'src/main/vue/index.ts'));
  const componentOf = (name: string) => components.find((component) => component.name === name);
  const propNames = (name: string) => componentOf(name)?.props.map((prop) => prop.name);

  it('reads every component of the Vue entry, the same as React\'s', () => {
    const react = reactComponents(join(root, 'tsconfig.json'), join(root, 'src/main/react/index.ts'));

    expect(components.map(({ name }) => name).sort()).toEqual(react.map(({ name }) => name).sort());
  });

  it('gives a component\'s props without Vue\'s own, its listeners and its slots', () => {
    const button = componentOf('Button');

    expect(button?.propsType).toBe('ButtonProps');
    expect(button?.slots).toEqual(['default']);
    expect(propNames('Button')).toEqual(['type', 'variant', 'size', 'disabled', 'id', 'lang', 'onClick']);
    expect(button?.props.find(({ name }) => name === 'variant')).toEqual({
      name: 'variant',
      type: { text: 'ButtonVariant', resolved: '\'danger\' | \'link\' | \'primary\' | \'secondary\' | \'subtle\'' },
      optional: true,
      description: '',
    });
    expect(propNames('DataTable')?.at(-1)).toBe('savedFilters');
    expect(componentOf('PageHeader')?.slots).toEqual(['actions', 'badges']);
  });

  it('gives the value of a generic type as the component has it', () => {
    const model = (name: string) => componentOf(name)?.props.find((prop) => prop.name === 'modelValue')?.type.text;

    expect(model('Checkbox')).toBe('boolean');
    expect(model('NumberField')).toBe('number | null');
    expect(model('SelectField')).toBe('string | readonly string[]');
  });
});
