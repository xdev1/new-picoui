import type { ElementType, ManifestClass, ReactComponent } from '../../../scripts/elements.js';
import type { DemoStack } from '../stack.js';
import { currentStack, onStackChange } from '../stack.js';
import './api-reference.css';

import { elementApi, pageElements, pageReactComponents, reactApi } from './elements.js';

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

// The API side of a page of the demo (its attribute `page`: the page's id): by the demo's stack (`stack.ts`), the
// reference of the page's elements, from what they declare (the elements' manifest), or of its React components. Per
// element its tag and description, then a table each of its properties, events, slots and parts (plain tables); per
// React component its props; an element that does not declare itself is only named. Only the stack's reference is in
// the DOM: the page's navigation lists its headings. A light DOM custom element; exported and not registered: the
// page registers it under a tag of its choice.
class ApiReference extends HTMLElement {
  #stacks: Record<DemoStack, readonly HTMLElement[]> | undefined;

  #shown: DemoStack | undefined;

  #unsubscribe: (() => void) | undefined;

  connectedCallback(): void {
    this.classList.add('ui-stack', 'api-reference');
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
      this.replaceChildren(...this.#stacks[stack]);
    }
  }
}

// The references of a page, of each stack; a status view for a stack without one.
function referencesOf(page: string): Record<DemoStack, readonly HTMLElement[]> {
  const tags = pageElements(page);
  const declared = tags.flatMap((tag) => elementApi(tag) ?? []);
  const others = tags.filter((tag) => elementApi(tag) === undefined);

  const components = pageReactComponents(page).flatMap(([name, tag]) => {
    const api = reactApi(name);

    return api === undefined ? [] : [{ api, element: elementApi(tag) }];
  });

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
    react: components.length === 0
      ? [emptyView('No React reference', 'This page has no React component with a reference.')]
      : components.flatMap(({ api, element }) => reactReferenceOf(api, element, components.length > 1)),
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
  const type: ApiColumn = { header: 'Type', cell: typeCell };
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

// The props React's own handling covers, the same in every component: named in one line, not in the table.
const commonProps: ReadonlySet<string> = new Set(['ref', 'id', 'className', 'style', 'lang']);

// A React component's reference: a card with its name, then its props. A prop without TSDoc takes the description of
// its element's property of the same name (`elementApi`: what the element declares, where it does).
function reactReferenceOf(
  api: ReactComponent,
  elementApi: ManifestClass | undefined,
  heading: boolean,
): HTMLElement[] {
  const elementDescription = (name: string): string =>
    elementApi?.members.find((member) => member.name === name)?.description ?? '';

  const rows: ApiRow[] = api.props
    .filter((prop) => !commonProps.has(prop.name))
    .map((prop) => ({
      name: prop.name,
      attribute: '',
      reflected: false,
      type: prop.type,
      optional: prop.optional,
      default: '',
      description: prop.description === '' ? elementDescription(prop.name) : prop.description,
    }));

  const common = api.props.filter((prop) => commonProps.has(prop.name)).map((prop) => prop.name);
  const hero = heroOf(`<${api.name}>`, api.description, heading, ['React'], [[rows.length, 'prop', 'props']]);

  if (common.length > 0) {
    const line = element('p', 'api-reference__also', 'Also: ');

    common.forEach((name, index) => line.append(index === 0 ? '' : ', ', element('code', '', name)));
    hero.append(line);
  }

  return [
    hero,
    ...section('props', api.propsType, rows, [
      { header: 'Prop', cell: propCell },
      { header: 'Type', cell: typeCell },
      { header: 'Description', cell: (row) => row.description },
    ]),
  ];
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
  const tag = element(heading ? 'h2' : 'p', heading ? 'ui-heading api-reference__tag' : 'api-reference__tag');
  const badges = element('div', 'api-reference__badges');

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

  const heading = element('h3', 'api-reference__section', title);
  const frame = element('div', 'api-reference__frame');
  const table = document.createElement('table');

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

// A React prop: its name, and "required" for one that is not optional.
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

// A type: as the code names it, and below it what an alias stands for; a union of literals as a chip per value.
function typeCell(row: ApiRow): Node | string {
  if (row.type === undefined) {
    return '';
  }

  const cell = element('span', 'api-reference__type');

  cell.append(code(row.type.text, 'api-reference__type-name'));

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
