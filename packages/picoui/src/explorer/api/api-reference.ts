import { apiDeclarations } from '../../../.generated/examples/api-declarations.js';
import type { ComponentApi, ElementType, ManifestClass } from '../../../scripts/elements.js';
import type { ExplorerStack } from '../stack.js';
import { currentStack, onStackChange } from '../stack.js';
import './api-reference.css';

import type { ComponentStack } from './elements.js';
import { componentApi, elementApi, pageComponents, pageElements } from './elements.js';
import { addTypePreviews } from './type-preview.js';

export { ApiReference };

// A row of a reference table: a property, an event, a slot or a part.
type ApiRow = {
  name: string;
  attribute: string;
  reflected: boolean;
  type: ElementType | undefined;
  optional: boolean;
  default: string;
  description: string;
};

// A column of a reference table: its header and a row's cell.
type ApiColumn = {
  header: string;
  cell: (row: ApiRow) => Node | string;
};

// The API side of a page of the explorer (its attribute `page`: the page's id): by the explorer's stack (`stack.ts`), the
// reference of the page's elements, from what they declare (the elements' manifest), or of its React or Vue components.
// Per element its tag and description, then a table each of its properties, events, slots and parts (plain tables); per
// React component its props, per Vue component its props, events and slots; an element that does not declare itself is only named. Only the stack's reference is in
// the DOM: the page's navigation lists its headings. A light DOM custom element; exported and not registered: the
// page registers it under a tag of its choice.
class ApiReference extends HTMLElement {
  #stacks: Record<ExplorerStack, readonly HTMLElement[]> | undefined;

  #shown: ExplorerStack | undefined;

  #unsubscribe: (() => void) | undefined;

  constructor() {
    super();
    // A type's preview, on a name that links to its declaration.
    addTypePreviews(this);
  }

  connectedCallback(): void {
    this.classList.add('api-reference');
    this.#stacks ??= referencesOf(this.getAttribute('page') ?? '');
    this.#unsubscribe = onStackChange(() => this.#show());
    this.#show();
  }

  disconnectedCallback(): void {
    this.#unsubscribe?.();
  }

  #show(): void {
    const stack = currentStack();

    if (this.#stacks !== undefined && this.#shown !== stack) {
      this.#shown = stack;
      const content = document.createElement('ui-stack');

      content.append(...this.#stacks[stack]);
      this.replaceChildren(content);
    }
  }
}

// The references of a page, of each stack; a status view for a stack without one.
function referencesOf(page: string): Record<ExplorerStack, readonly HTMLElement[]> {
  const tags = pageElements(page);
  const declared = tags.flatMap((tag) => elementApi(tag) ?? []);
  const others = tags.filter((tag) => elementApi(tag) === undefined);

  const componentsOf = (stack: ComponentStack, label: string, referenceOf: typeof reactReferenceOf): HTMLElement[] => {
    const components = pageComponents(page).flatMap(([name, tag]) => {
      const api = componentApi(stack, name);

      return api === undefined ? [] : [{ api, element: elementApi(tag) }];
    });

    return components.length === 0
      ? [emptyView(`No ${label} reference`, `This page has no ${label} component with a reference.`)]
      : components.flatMap(({ api, element }) => referenceOf(api, element, components.length > 1));
  };

  // Several references of a stack: each under its name as a heading, which the page's navigation lists.
  return {
    vanilla: tags.length === 0
      ? [emptyView('No element on this page', 'This page shows functions of the package, not an element.')]
      : declared.length === 0
      ? [emptyView('No API reference yet', 'The elements of this page do not declare themselves yet.')]
      : [
        ...declared.flatMap((api) => referenceOf(api, declared.length > 1)),
        ...(others.length > 0 ? [missingOf(others)] : []),
      ],
    react: componentsOf('react', 'React', reactReferenceOf),
    vue: componentsOf('vue', 'Vue', vueReferenceOf),
  };
}

// The page's elements that do not declare themselves: named in a dashed box.
function missingOf(tags: readonly string[]): HTMLElement {
  const missing = element('div', 'api-reference__missing');
  const chips = element('div', 'api-reference__chips');

  chips.append(...tags.map((tag) => element('code', 'api-reference__chip', `<${tag}>`)));
  missing.append(
    element('p', 'api-reference__missing-title', 'No reference yet'),
    element('p', 'api-reference__missing-text', 'These elements of the page do not declare themselves yet:'),
    chips,
  );

  return missing;
}

// Nothing to show: a status view with why.
function emptyView(heading: string, message: string): HTMLElement {
  const view = document.createElement('ui-status-view');

  view.setAttribute('kind', 'empty');
  view.setAttribute('heading', heading);
  view.setAttribute('message', message);

  return view;
}

// An element's reference: a card with its tag, its badges and its description, then its tables. `heading`: the tag as
// a heading (a page of several elements; the page's navigation lists the headings).
function referenceOf(api: ManifestClass, heading: boolean): HTMLElement[] {
  const fields: ApiRow[] = api.members.map((member) => ({
    name: member.name,
    attribute: member.attribute ?? '',
    reflected: member.reflects === true,
    type: member.type,
    optional: true,
    default: member.default ?? '',
    description: member.description ?? '',
  }));

  const named = (entries: readonly { name: string; description?: string; type?: ElementType }[]): ApiRow[] =>
    entries.map((entry) => ({
      name: entry.name,
      attribute: '',
      reflected: false,
      type: entry.type,
      optional: true,
      default: '',
      description: entry.description ?? '',
    }));

  const events = named(api.events);
  const slots = named(api.slots);
  const parts = named(api.cssParts);

  const name: ApiColumn = { header: 'Name', cell: (row) => code(row.name, 'api-reference__name') };
  const type: ApiColumn = { header: 'Type', cell: typeCellOf(['types', 'elements']) };
  const description: ApiColumn = { header: 'Description', cell: (row) => row.description };

  return [
    heroOf(`<${api.tagName}>`, api.description, heading, api.formAssociated === true ? ['Form-associated'] : [], [
      [fields.length, 'property', 'properties'],
      [events.length, 'event', 'events'],
      [slots.length, 'slot', 'slots'],
      [parts.length, 'part', 'parts'],
    ]),
    ...section('properties', 'Properties', fields, [
      { ...name, header: 'Property' },
      { header: 'Attribute', cell: attributeCell },
      type,
      { header: 'Default', cell: (row) => code(row.default, 'api-reference__default') },
      description,
    ]),
    ...section('events', 'Events', events, [name, type, description]),
    ...section('slots', 'Slots', slots, [
      {
        ...name,
        cell: (row) =>
          row.name === ''
            ? element('span', 'api-reference__default', 'default')
            : code(row.name, 'api-reference__name'),
      },
      description,
    ]),
    ...section('parts', 'Parts', parts, [name, description]),
  ];
}

// The props the framework's own handling covers, the same in every component: named in one line, not in the table (those
// of every HTML element are not in React's reference).
const commonVueProps: ReadonlySet<string> = new Set(['id', 'lang']);

// A React component's reference: a card with its name, then its props.
function reactReferenceOf(api: ComponentApi, element: ManifestClass | undefined, heading: boolean): HTMLElement[] {
  // Only a component of an element has a `ref`, and with it the props of every HTML element.
  const isElement = api.props.some(({ name }) => name === 'ref');
  const rows = api.props.filter(({ name }) => name !== 'ref').map((prop) => propRow(prop, element));
  const hero = heroOf(`<${api.name}>`, api.description, heading, ['React'], [[rows.length, 'prop', 'props']]);

  if (isElement) {
    addCommonProps(hero, ['ref'], ', and the props of every HTML element');
  }

  return [hero, ...propsSection(api.propsType, rows, ['react', 'types'])];
}

// The prefix of the listener that makes a prop a `v-model`.
const UPDATE_PREFIX = 'onUpdate:';

// The folders of the API's files a type of a Vue component is looked for in, in this order.
const vueFiles = ['vue', 'types'] as const;

// A Vue component's reference: a card with its name, then its props (one with `v-model` under that name), its events
// (the listeners among the props, under the names they have in a template) and its slots.
function vueReferenceOf(api: ComponentApi, element: ManifestClass | undefined, heading: boolean): HTMLElement[] {
  const models = new Set(
    api.props.filter(({ name }) => name.startsWith(UPDATE_PREFIX)).map(({ name }) => name.slice(UPDATE_PREFIX.length)),
  );

  const modelName = (name: string): string =>
    !models.has(name) ? name : name === 'modelValue' ? 'v-model' : `v-model:${name}`;

  const isListener = (name: string): boolean => /^on[A-Z]/.test(name);

  const props = api.props
    .filter(({ name }) => !isListener(name) && !commonVueProps.has(name))
    .map((prop) => ({ ...propRow(prop, element), name: modelName(prop.name) }));

  const events = api.props
    .filter(({ name }) => isListener(name) && !name.startsWith(UPDATE_PREFIX))
    .map((prop) => ({ ...propRow(prop, element), name: prop.name.charAt(2).toLowerCase() + prop.name.slice(3) }));

  const slots = (api.slots ?? []).map((name): ApiRow => ({
    name,
    attribute: '',
    reflected: false,
    type: undefined,
    optional: true,
    default: '',
    description: element?.slots.find((slot) => slot.name === (name === 'default' ? '' : name))?.description ?? '',
  }));

  const hero = heroOf(`<${api.name}>`, api.description, heading, ['Vue'], [
    [props.length, 'prop', 'props'],
    [events.length, 'event', 'events'],
    [slots.length, 'slot', 'slots'],
  ]);

  addCommonProps(hero, api.props.filter(({ name }) => commonVueProps.has(name)).map(({ name }) => name));

  const name: ApiColumn = { header: 'Name', cell: propCell };
  const description: ApiColumn = { header: 'Description', cell: (row) => row.description };

  return [
    hero,
    ...propsSection('Props', props, vueFiles),
    ...section('events', 'Events', events, [name, { header: 'Type', cell: typeCellOf(vueFiles) }, description]),
    ...section('slots', 'Slots', slots, [name, description]),
  ];
}

// A component's prop as a row. One without TSDoc takes the description of its element's property: of the same name, or,
// since Vue's props have the names of the markup, of the same name in lower case (`readonly`: `readOnly`).
function propRow(prop: ComponentApi['props'][number], element: ManifestClass | undefined): ApiRow {
  const member = element?.members.find((each) =>
    each.name === prop.name || each.name.toLowerCase() === prop.name.toLowerCase()
  );

  return {
    name: prop.name,
    attribute: '',
    reflected: false,
    type: prop.type,
    optional: prop.optional,
    default: '',
    description: prop.description === '' ? member?.description ?? '' : prop.description,
  };
}

// `folders`: where the props' types are looked for (`typeCellOf`).
function propsSection(title: string, rows: readonly ApiRow[], folders: readonly string[]): HTMLElement[] {
  return section('props', title, rows, [
    { header: 'Prop', cell: propCell },
    { header: 'Type', cell: typeCellOf(folders) },
    { header: 'Description', cell: (row) => row.description },
  ]);
}

// The line with the props every component has.
function addCommonProps(hero: HTMLElement, names: readonly string[], rest = ''): void {
  if (names.length > 0) {
    const line = element('p', 'api-reference__also', 'Also: ');

    names.forEach((name, index) => line.append(index === 0 ? '' : ', ', element('code', '', name)));
    line.append(rest);
    hero.append(line);
  }
}

// The card on top of a reference: its name, its badges (the given marks, then what it has), its description.
function heroOf(
  name: string,
  description: string | undefined,
  heading: boolean,
  marks: readonly string[],
  counts: readonly (readonly [count: number, one: string, other: string])[],
): HTMLElement {
  const hero = element('div', 'api-reference__hero');
  const tag = element(heading ? 'ui-heading' : 'p', 'api-reference__tag');
  const badges = element('div', 'api-reference__badges');

  // A section of the page: the navigation finds it by its level, which a default does not write as an attribute.
  if (heading) {
    tag.setAttribute('level', '2');
  }

  tag.append(element('code', '', name));
  badges.append(...marks.map((mark) => element('span', 'api-reference__badge api-reference__badge--strong', mark)));

  for (const [count, one, other] of counts) {
    if (count > 0) {
      badges.append(element('span', 'api-reference__badge', `${count} ${count === 1 ? one : other}`));
    }
  }

  hero.append(tag, badges);

  if (description !== undefined && description !== '') {
    hero.append(element('p', 'api-reference__description', description));
  }

  return hero;
}

// A table with its heading (an icon of its kind, and the number of its rows); nothing without rows.
function section(kind: string, title: string, rows: readonly ApiRow[], columns: readonly ApiColumn[]): HTMLElement[] {
  if (rows.length === 0) {
    return [];
  }

  const heading = element('ui-heading', 'api-reference__section', title);
  const frame = element('div', 'api-reference__frame');
  const table = document.createElement('table');

  heading.setAttribute('level', '3');
  heading.dataset['kind'] = kind;
  heading.append(element('span', 'api-reference__count', String(rows.length)));
  table.className = 'api-reference__table';

  const head = table.createTHead().insertRow();
  const body = table.createTBody();

  for (const column of columns) {
    head.append(element('th', '', column.header));
  }

  for (const row of rows) {
    const line = body.insertRow();

    for (const column of columns) {
      line.insertCell().append(column.cell(row));
    }
  }

  frame.append(table);

  return [heading, frame];
}

// A component's prop, event or slot: its name, and "required" for one that is not optional.
function propCell(row: ApiRow): Node | string {
  const cell = element('span', 'api-reference__chips');

  cell.append(code(row.name, 'api-reference__name'));

  if (!row.optional) {
    cell.append(element('span', 'api-reference__required', 'required'));
  }

  return cell;
}

function attributeCell(row: ApiRow): Node | string {
  if (row.attribute === '') {
    return '';
  }

  const cell = element('span', 'api-reference__chips');

  cell.append(code(row.attribute, 'api-reference__attribute'));

  if (row.reflected) {
    cell.append(element('span', 'api-reference__reflected', 'reflected'));
  }

  return cell;
}

// A type: as the code names it, each of its names declared in the API's files a link to its declaration (the home's
// module "API"), and below it what an alias stands for; a union of literals as a chip per value. `folders`: the
// folders of the API's files (the first segment of their ids) a name is looked for in, in this order: a stack's own
// types first (React's `TableColumn` before the main entry's).
function typeCellOf(folders: readonly string[]): (row: ApiRow) => Node | string {
  return (row) => {
    if (row.type === undefined) {
      return '';
    }

    const cell = element('span', 'api-reference__type');

    cell.append(typeCode(row.type.text, folders));

    if (row.type.resolved !== undefined) {
      const values = literalsOf(row.type.resolved);

      // A long expansion (`ReactNode`'s) tells less than the name: only the name then.
      if (values === undefined) {
        if (row.type.resolved.length <= 60) {
          cell.append(code(row.type.resolved, 'api-reference__hint'));
        }
      } else {
        const chips = element('span', 'api-reference__chips');

        chips.append(...values.map((value) => element('code', 'api-reference__chip', value)));
        cell.append(chips);
      }
    }

    return cell;
  };
}

// A type's text as code, its names declared in the API's files links to their declarations.
function typeCode(text: string, folders: readonly string[]): HTMLElement {
  const node = element('code', 'api-reference__type-name');

  for (const part of text.split(/([A-Za-z_$][\w$]*)/)) {
    const files = apiDeclarations[part] ?? [];
    const file = folders.map((folder) => files.find((id) => id.startsWith(`${folder}/`))).find((id) =>
      id !== undefined
    );

    if (file === undefined) {
      node.append(part);
    } else {
      const link = element('a', 'api-reference__type-link', part);

      link.setAttribute('href', `#home/specs/${file}/${part}`);
      node.append(link);
    }
  }

  return node;
}

// The values of a union of string and number literals (`'a' | 'b' | 1`); `undefined` for any other type.
function literalsOf(type: string): string[] | undefined {
  const values = type.split(' | ');

  return values.every((value) => /^'[^']*'$|^-?\d+(\.\d+)?$/.test(value)) ? values : undefined;
}

function code(text: string, className = ''): Node | string {
  return text === '' ? '' : element('code', className, text);
}

function element(tag: string, className: string, text = ''): HTMLElement {
  const node = document.createElement(tag);

  node.className = className;
  node.textContent = text;

  return node;
}
