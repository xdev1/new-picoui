import type { HTMLAttributes, ReactNode } from 'react';
import { createElement } from 'react';
import { flushSync } from 'react-dom';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import type { ButtonElement } from '../../main/index.js';
import type { HtmlProps } from '../../main/react/api/element-props.js';
import type { htmlAttributes } from '../../main/react/host-props.js';
import * as components from '../../main/react/index.js';

const {
  Button,
  Cockpit,
  DataTable,
  Dialog,
  FileUpload,
  NumberField,
  Tabs,
  Tab,
  TabPanel,
  TextField,
  TreeView,
  useDataTableController,
} = components;

// Every component of an element, with the props it needs.
const all: Readonly<Record<string, object>> = {
  Alert: {},
  AppFrame: {},
  AutocompleteField: { load: async () => [] },
  Badge: {},
  Breadcrumb: {},
  Button: {},
  Card: {},
  Checkbox: {},
  CheckboxGroup: {},
  Cockpit: {},
  ComboField: { options: [] },
  ContextMenu: {},
  DateField: {},
  DescriptionList: {},
  DescriptionListItem: {},
  EmailField: {},
  EventCalendar: {},
  FileUpload: {},
  FormLayout: {},
  FormSection: {},
  FormActions: {},
  Login: {},
  MenuButton: {},
  Meter: {},
  NavTree: {},
  NumberField: {},
  PageHeader: {},
  PasswordField: {},
  RadioGroup: {},
  SelectField: { options: [] },
  StatusView: {},
  Switch: {},
  Tabs: {},
  TextareaField: {},
  TextField: {},
  Timeline: {},
  TimelineItem: {},
  Tooltip: {},
  Pagination: {},
  Popover: {},
  Link: {},
  ListDetail: { items: [] },
  Sparkline: {},
  SplitPanel: {},
  TopBar: {},
  TreeView: { nodes: [] },
};

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  root.unmount();
  document.body.replaceChildren();
});

function show(content: ReactNode): HTMLElement {
  flushSync(() => root.render(content));

  return host.firstElementChild as HTMLElement;
}

function Table(props: HTMLAttributes<HTMLElement>) {
  const controller = useDataTableController<{ id: string }>({
    source: async () => ({ rows: [], total: 0 }),
    columns: [{ key: 'id' }],
  });

  return <DataTable controller={controller} {...(props as object)} />;
}

describe('the props of every HTML element', () => {
  it('knows every attribute of React\'s types', () => {
    type Other = 'autoFocus' | 'style' | 'suppressHydrationWarning' | `on${string}` | `aria-${string}`;

    expectTypeOf<Exclude<keyof HtmlProps<HTMLElement>, Other>>().toEqualTypeOf<(typeof htmlAttributes)[number]>();
  });

  const cases = [
    ...Object.entries(all).map(([name, own]) =>
      [name, (props: object) => createElement(Reflect.get(components, name) as never, { ...own, ...props })] as const
    ),
    ['DataTable', (props: object) => <Table {...props} />] as const,
  ];

  it.each(cases)('%s hands them to its element, and takes them away again', (_name, make) => {
    const onMouseDown = vi.fn();
    const element = show(make({
      id: 'it',
      className: 'one two',
      title: 'A title',
      hidden: true,
      style: { color: 'red' },
      'data-testid': 'it',
      'aria-busy': true,
      onMouseDown,
    }));

    expect(element.id).toBe('it');
    expect(element.className).toBe('one two');
    expect(element.title).toBe('A title');
    expect(getComputedStyle(element).display).toBe('none');
    expect(element.style.color).toBe('red');
    expect(element.dataset['testid']).toBe('it');
    expect(element.getAttribute('aria-busy')).toBe('true');

    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(onMouseDown).toHaveBeenCalledOnce();

    expect(show(make({}))).toBe(element);

    for (const name of ['id', 'class', 'title', 'hidden', 'data-testid', 'aria-busy']) {
      expect(element.getAttribute(name), name).toBeNull();
    }

    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(onMouseDown).toHaveBeenCalledOnce();
  });

  it('keeps a `false` that is a value, and no other', () => {
    const element = show(<Button aria-pressed={false} draggable={false} hidden={false}>Save</Button>);

    expect(element.getAttribute('aria-pressed')).toBe('false');
    expect(element.getAttribute('draggable')).toBe('false');
    expect(element.hasAttribute('hidden')).toBe(false);
  });

  it('names an icon-only button by its `aria-label`', async () => {
    show(<Button aria-label="Close">✕</Button>);

    await expect.element(page.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('calls a component\'s own callbacks once, with its values, and React\'s with the event', async () => {
    const onChange = vi.fn();
    const onBlur = vi.fn();
    const onKeyDown = vi.fn();
    const onInput = vi.fn();
    const onFocus = vi.fn();

    show(
      <TextField
        label="Name"
        onChange={onChange}
        onBlur={onBlur}
        onKeyDown={(event) => onKeyDown(event.key)}
        onInput={onInput}
        onFocus={onFocus}
      />,
    );

    await userEvent.click(page.getByRole('textbox'));
    await userEvent.keyboard('a');
    await userEvent.tab();

    expect(onChange.mock.calls).toEqual([['a']]);
    expect(onBlur.mock.calls).toEqual([[]]);
    expect(onKeyDown.mock.calls[0]).toEqual(['a']);
    expect(onInput).toHaveBeenCalledOnce();
    expect(onFocus).toHaveBeenCalledOnce();
  });

  it('gives no other component\'s own callback React\'s event too', () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    const onToggle = vi.fn();
    const onClose = vi.fn();

    show(
      <>
        <Tabs onChange={onChange}>
          <Tab value="a">A</Tab>
          <Tab value="b">B</Tab>
          <TabPanel value="a">1</TabPanel>
          <TabPanel value="b">2</TabPanel>
        </Tabs>
        <TreeView
          nodes={[{ id: 'n', label: 'N', children: [{ id: 'm', label: 'M' }] }]}
          onSelect={onSelect}
          onToggle={onToggle}
        />
        <Cockpit onClose={onClose} />
        <FileUpload onChange={onChange} />
        <NumberField onChange={onChange} />
      </>,
    );

    const [tabs, tree, cockpit, upload] = [...host.children] as HTMLElement[];

    (tabs!.children[1] as HTMLElement).click();
    expect(onChange.mock.calls).toEqual([['b']]);

    tree!.dispatchEvent(new CustomEvent('select', { bubbles: true, detail: { id: 'n' } }));
    tree!.dispatchEvent(new Event('toggle'));
    cockpit!.dispatchEvent(new CustomEvent('close', { bubbles: true, detail: { id: 'n' } }));
    expect(onSelect.mock.calls).toEqual([['n']]);
    expect(onToggle).toHaveBeenCalledOnce();
    expect(onClose.mock.calls).toEqual([['n']]);

    upload!.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onChange.mock.calls).toEqual([['b'], [[]]]);
  });

  it('focuses the element once it is there, with `autoFocus`', () => {
    const element = show(<TextField label="Name" autoFocus />);

    expect(document.activeElement).toBe(element);
    expect(element.shadowRoot!.activeElement?.localName).toBe('input');

    element.blur();
    show(<TextField label="First name" autoFocus />);
    expect(document.activeElement).toBe(document.body);
  });

  it('has the attribute `autofocus` with `autoFocus`, so a dialog that opens focuses it', async () => {
    show(
      <Dialog open heading="Reply">
        <TextField label="To" />
        <TextField label="Message" autoFocus />
      </Dialog>,
    );

    const [to, message] = [...host.querySelectorAll<HTMLElement>('[label]')];

    expect(to!.hasAttribute('autofocus')).toBe(false);
    expect(message!.getAttribute('autofocus')).toBe('');

    // The dialog chooses its first focus a frame after it opened.
    await expect.poll(() => host.ownerDocument.activeElement).toBe(message);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    expect(host.ownerDocument.activeElement).toBe(message);
  });
});

describe('the `form` of the button', () => {
  it('is the form it submits from outside', async () => {
    const onSubmit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());

    show(
      <>
        <form id="my-form" onSubmit={onSubmit} />
        <Button form="my-form">Save</Button>
      </>,
    );

    const button = host.lastElementChild as ButtonElement;

    expect(button.form).toBe(host.firstElementChild);
    button.click();
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());

    show(
      <>
        <form id="my-form" onSubmit={onSubmit} />
        <Button>Save</Button>
      </>,
    );
    expect(button.form).toBeNull();
  });
});
