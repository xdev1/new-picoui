import { act, cleanup, render, waitFor } from '@testing-library/react';
import type { DataProvider } from 'domain-spec';
import { inMemoryProvider, seed } from 'domain-spec';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';

import type { ButtonElement, DataTableElement, TextFieldElement } from 'picoui';
import { FormSection, TextField, useDialogs } from 'picoui/react';

import { board, cancel, domain, meeting, organization } from '../../../../../domain-spec/src/test/model.js';
import type { FormBinding } from '../../../main/form/form.js';
import type { EntityFormProps, EntityTableProps } from '../../../main/index.js';
import {
  AppRoot,
  AppRouter,
  defineApp,
  EntityForm,
  EntityTable,
  entityModule,
  FormTab,
  FormTabs,
  page,
} from '../../../main/index.js';

function renderPage(content: () => ReactNode, modules = {}): { container: HTMLElement; data: DataProvider } {
  window.location.hash = '';

  const data = inMemoryProvider(domain, {
    seed: [
      seed(board, [{ id: 'b1', name: 'Council' }]),
      seed(organization, [{ id: 'o1', name: 'Acme', address: { city: 'Berlin' } }]),
      seed(meeting, [
        {
          id: 'm1',
          title: 'Budget',
          board: 'b1',
          start: Temporal.PlainDateTime.from('2027-01-10T09:00'),
          status: 'held',
        },
        {
          id: 'm2',
          title: 'Strategy',
          board: 'b1',
          start: Temporal.PlainDateTime.from('2027-02-10T09:00'),
          status: 'planned',
        },
      ]),
    ],
  });
  const app = defineApp({ domain, title: 'Test', home: page(content), modules });

  const { container } = render(
    <AppRoot app={app} data={data}>
      <AppRouter />
    </AppRoot>,
  );

  return { container, data };
}

const OrganizationForm = (props: Partial<EntityFormProps<typeof organization>>) => (
  <EntityForm
    entity={organization}
    title={(each) => each?.name ?? 'New one'}
    {...props}
  >
    {(field) => (
      <>
        <field.name label="Its name" />
        <FormSection heading="Address">
          <field.address.city label="Town" />
        </FormSection>
        <field.people label="People" />
      </>
    )}
  </EntityForm>
);

// The components' own elements, in the light DOM.
const buttonOf = (container: HTMLElement, label: string) =>
  [...container.querySelectorAll<HTMLElement>('*')].find((each): each is ButtonElement =>
    each.localName.startsWith('internal-button-') && each.textContent === label
  );
const labelsOf = (container: HTMLElement) =>
  [...container.querySelectorAll('.app-kit__record-value-label')].map((each) => each.textContent);
const fieldOf = (container: HTMLElement, label: string) =>
  [...container.querySelectorAll<HTMLElement>('*')].find((each): each is TextFieldElement =>
    each.localName.startsWith('internal-text-field-') && (each as TextFieldElement).label === label
  );
const click = (element: HTMLElement | undefined) => act(async () => element?.click());

const type = (element: TextFieldElement | undefined, value: string) =>
  act(async () => {
    if (element !== undefined) {
      element.value = value;
      element.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
    }
  });

const submit = (container: HTMLElement) =>
  act(async () => {
    container.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });

afterEach(() => {
  cleanup();
  window.location.hash = '';
});

describe('EntityForm', () => {
  it('shows the values under the given labels, then the fields in their place', async () => {
    const { container } = renderPage(() => <OrganizationForm id="o1" />);

    await waitFor(() => expect(labelsOf(container)).toEqual(['Its name', 'Town', 'People']));

    await click(buttonOf(container, 'Edit'));

    // The number of people is computed: still a value.
    expect(labelsOf(container)).toEqual(['People']);
    expect(fieldOf(container, 'Its name')?.value).toBe('Acme');
    expect(fieldOf(container, 'Town')?.value).toBe('Berlin');
    expect(buttonOf(container, 'Edit')).toBeUndefined();
  });

  it('lines up the fields before the first section on their own, shown and edited', async () => {
    const { container } = renderPage(() => <OrganizationForm id="o1" />);
    const layouts = () => [...container.querySelectorAll<HTMLElement>('.app-kit__entity-fields')];

    await waitFor(() => expect(layouts().map(labelsOf)).toEqual([['Its name'], ['Town', 'People']]));

    const before = layouts();

    await click(buttonOf(container, 'Edit'));

    expect(layouts()).toEqual(before);
    expect(fieldOf(layouts()[0]!, 'Its name')).toBeDefined();
    expect(fieldOf(layouts()[1]!, 'Town')).toBeDefined();
  });

  it('has its form beside the content, which names it', async () => {
    const { container } = renderPage(() => <OrganizationForm />);
    const form = await waitFor(() => {
      const found = container.querySelector('form');

      expect(found).not.toBeNull();

      return found!;
    });

    expect(form.children).toHaveLength(0);
    expect(fieldOf(container, 'Its name')?.getAttribute('form')).toBe(form.id);
    expect(buttonOf(container, 'Save')?.getAttribute('form')).toBe(form.id);
  });

  it('saves a record and shows it again', async () => {
    const { container, data } = renderPage(() => <OrganizationForm id="o1" />);

    await waitFor(() => expect(buttonOf(container, 'Edit')).toBeDefined());
    await click(buttonOf(container, 'Edit'));
    await type(fieldOf(container, 'Its name'), 'Acme Ltd');
    await submit(container);

    await waitFor(() => expect(container.querySelector('form')).toBeNull());
    expect(await data.get(organization, 'o1')).toMatchObject({ name: 'Acme Ltd', address: { city: 'Berlin' } });
  });

  it('creates a record, and tells the app', async () => {
    const onCreated = vi.fn();
    const { container } = renderPage(() => <OrganizationForm onCreated={onCreated} />);

    await waitFor(() => expect(fieldOf(container, 'Its name')).toBeDefined());
    expect(labelsOf(container)).toEqual([]);

    await type(fieldOf(container, 'Its name'), 'New Ltd');
    await submit(container);

    await waitFor(() => expect(onCreated).toHaveBeenCalledOnce());
    expect(onCreated.mock.calls[0]?.[0]).toMatchObject({ name: 'New Ltd' });
  });

  it('has the buttons the app and the record allow', async () => {
    const form = (id: string) => (
      <EntityForm
        entity={meeting}
        id={id}
        title={(each) => each?.title ?? ''}
        actions={[cancel]}
        mode="view"
      >
        {(field) => <field.title label="Title" />}
      </EntityForm>
    );
    const planned = renderPage(() => form('m2')).container;

    await waitFor(() => expect(buttonOf(planned, 'Cancel')).toBeDefined());

    expect(buttonOf(planned, 'Delete')).toBeUndefined();
    expect(buttonOf(planned, 'Edit')).toBeUndefined();

    const held = renderPage(() => form('m1')).container;

    await waitFor(() => expect(labelsOf(held)).toEqual(['Title']));

    // Too late.
    expect(buttonOf(held, 'Cancel')).toBeUndefined();
  });

  it('takes a field of the app\'s own', async () => {
    const { container } = renderPage(() => (
      <EntityForm entity={organization} title={() => 'New'}>
        {(field) => (
          <field.name
            label="Name"
            render={(bind) => {
              expectTypeOf(bind).toEqualTypeOf<FormBinding<string>>();

              return <TextField bind={bind} description="Own" />;
            }}
          />
        )}
      </EntityForm>
    ));

    await waitFor(() => expect(fieldOf(container, 'Name')?.description).toBe('Own'));
    expect(fieldOf(container, 'Name')?.getAttribute('form')).toBe(container.querySelector('form')?.id);
  });
});

describe('FormTabs', () => {
  const TabbedForm = ({ id }: { id?: string }) => (
    <EntityForm
      entity={organization}
      id={id}
      title={() => 'Title'}
    >
      {(field) => (
        <FormTabs>
          <FormTab label="General">
            <field.name label="Name" />
          </FormTab>
          <FormTab label="More" modes={['view', 'edit']}>
            <field.website label="Website" />
          </FormTab>
          <FormTab label="Others" modes={['view']}>Others of it</FormTab>
        </FormTabs>
      )}
    </EntityForm>
  );

  const tabsOf = (container: HTMLElement) =>
    [...container.querySelectorAll('[role="tab"]')].map((each) => each.textContent);

  it('has the tabs of its mode, and comes back to the one that was open', async () => {
    const { container } = renderPage(() => <TabbedForm id="o1" />);

    await waitFor(() => expect(tabsOf(container)).toEqual(['General', 'More', 'Others']));
    // Only what shows is there.
    expect(container.querySelectorAll('[role="tabpanel"]')).toHaveLength(1);

    await click(container.querySelectorAll<HTMLElement>('[role="tab"]')[2]);
    expect(container.textContent).toContain('Others of it');

    await click(buttonOf(container, 'Edit'));
    expect(tabsOf(container)).toEqual(['General', 'More']);
    // All of it is saved.
    expect(container.querySelectorAll('[role="tabpanel"]')).toHaveLength(2);

    await click(buttonOf(container, 'Cancel'));
    await waitFor(() => expect(container.textContent).toContain('Others of it'));
  });

  it('has its open tab in the path of the record\'s page', async () => {
    const OrganizationPage = ({ record }: { record: { readonly id: string } }) => (
      <EntityForm
        entity={organization}
        id={record.id}
        title={() => 'Title'}
      >
        {(field) => (
          <FormTabs>
            <FormTab name="general" label="General">
              <field.name label="Name" />
            </FormTab>
            <FormTab name="more" label="More">
              <field.website label="Website" />
            </FormTab>
            <FormTab name="others" label="Others" modes={['view']}>Others of it</FormTab>
            <FormTab label="Unnamed" modes={['view']}>Without a name</FormTab>
          </FormTabs>
        )}
      </EntityForm>
    );
    const { container } = renderPage(() => null, {
      organizations: entityModule(organization, { page: OrganizationPage }),
    });
    const openTab = () => container.querySelector('[role="tab"][aria-selected="true"]')?.textContent;
    const chooseTab = (index: number) => click(container.querySelectorAll<HTMLElement>('[role="tab"]')[index]);

    await act(async () => {
      window.location.hash = '#/organizations/o1/others';
    });
    await waitFor(() => expect(openTab()).toBe('Others'));

    await chooseTab(1);
    expect(window.location.hash).toBe('#/organizations/o1/more');
    expect(openTab()).toBe('More');

    await act(async () => history.back());
    await waitFor(() => expect(openTab()).toBe('Others'));

    await chooseTab(0);
    expect(window.location.hash).toBe('#/organizations/o1');
    await chooseTab(3);
    expect(window.location.hash).toBe('#/organizations/o1');
    expect(openTab()).toBe('Unnamed');

    // Edited, a tab is only chosen: with changes, another path would ask.
    await chooseTab(0);
    await click(buttonOf(container, 'Edit'));
    await type(fieldOf(container, 'Name'), 'Changed');
    await chooseTab(1);
    expect(openTab()).toBe('More');
    expect(window.location.hash).toBe('#/organizations/o1');
  });

  it('is only the content of a single tab', async () => {
    const { container } = renderPage(() => <TabbedForm />);

    await waitFor(() => expect(fieldOf(container, 'Name')).toBeDefined());
    expect(tabsOf(container)).toEqual([]);
  });
});

describe('EntityForm in a dialog', () => {
  type OpenerProps = { content: ReactNode };

  function Opener({ content }: OpenerProps) {
    const dialogs = useDialogs();

    return (
      <button type="button" onClick={() => void dialogs.form({ title: 'A form', content })}>
        Show
      </button>
    );
  }

  const openDialog = async (content: ReactNode, modules = {}) => {
    const rendered = renderPage(() => <Opener content={content} />, modules);

    await waitFor(() => expect(rendered.container.querySelector('button')).not.toBeNull());
    await click(rendered.container.querySelector('button') ?? undefined);

    return rendered;
  };

  const allOf = (root: ParentNode): readonly Element[] =>
    [...root.querySelectorAll('*')].flatMap((each) => [
      each,
      ...(each.shadowRoot === null ? [] : allOf(each.shadowRoot)),
    ]);

  // The dialog's own button, which is in its shadow root.
  const confirm = (container: HTMLElement) =>
    click(
      allOf(container).find((each): each is ButtonElement =>
        each.localName.startsWith('internal-dialogs-button-') && each.textContent?.trim() === 'OK'
      ),
    );

  it('edits a record from the start, without buttons of its own, and closes once it is saved', async () => {
    const { container, data } = await openDialog(<OrganizationForm id="o1" remove={{ onDone: () => {} }} />);

    await waitFor(() => expect(fieldOf(container, 'Its name')?.value).toBe('Acme'));

    expect(buttonOf(container, 'Delete')).toBeUndefined();
    expect(buttonOf(container, 'Save')).toBeUndefined();

    await type(fieldOf(container, 'Its name'), '');
    await confirm(container);

    // Refused: it stays.
    await waitFor(() => expect(fieldOf(container, 'Its name')?.error).not.toBe(''));

    await type(fieldOf(container, 'Its name'), 'Acme Ltd');
    await confirm(container);

    await waitFor(() => expect(container.querySelector('.app-kit__entity-form')).toBeNull(), { timeout: 3000 });
    expect((await data.get(organization, 'o1')).name).toBe('Acme Ltd');
  });

  it('creates a record with the fixed values, which it does not ask for', async () => {
    const onCreated = vi.fn();
    const { container } = await openDialog(
      <EntityForm entity={meeting} fixed={{ board: 'b1' }} title={() => ''} onCreated={onCreated}>
        {(field) => (
          <>
            <field.board label="Board" />
            <field.title label="Title" />
            <field.start label="Start" />
          </>
        )}
      </EntityForm>,
    );

    await waitFor(() => expect(fieldOf(container, 'Title')).toBeDefined());

    const labels = [...container.querySelectorAll<HTMLElement & { label?: string }>('.app-kit__entity-fields *')]
      .flatMap(({ label }) => label ?? []);

    expect(labels).toEqual(['Title', 'Start']);

    await type(fieldOf(container, 'Title'), 'Kickoff');
    await act(async () => {
      const start = [...container.querySelectorAll<HTMLElement & { label?: string; value?: string }>('*')]
        .find(({ label }) => label === 'Start');

      if (start !== undefined) {
        start.value = '2027-03-01T09:00';
        start.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await confirm(container);

    await waitFor(() => expect(onCreated).toHaveBeenCalledOnce());
    expect(onCreated.mock.calls[0]?.[0]).toMatchObject({ title: 'Kickoff', board: 'b1' });
  });
});

describe('EntityTable', () => {
  it('has the given headings, and no buttons but the app\'s', async () => {
    const onOpen = vi.fn();
    const { container } = renderPage(() => (
      <EntityTable
        entity={organization}
        columns={{ name: 'Company', 'address.city': { label: 'Town', render: (each) => <b>{each.address.city}!</b> } }}
        onOpen={onOpen}
      />
    ));
    const table = await waitFor(() =>
      [...container.querySelectorAll('*')].find((each): each is DataTableElement =>
        each.localName.startsWith('internal-data-table')
      )!
    );

    await waitFor(() => expect(table.shadowRoot?.textContent).toContain('Acme'));
    expect(table.shadowRoot?.textContent).toContain('Company');
    expect(table.shadowRoot?.textContent).toContain('Town');
    expect(container.textContent).toContain('Berlin!');
    expect(table.shadowRoot?.textContent).not.toContain('New');

    const cell = [...table.shadowRoot!.querySelectorAll('*')].find((each) =>
      each.childElementCount === 0 && each.textContent === 'Acme'
    );

    await act(async () => {
      cell?.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 1 }));
      cell?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true, detail: 2 }));
    });

    expect(onOpen.mock.calls[0]?.[0]).toMatchObject({ id: 'o1' });
  });
});

describe('a module\'s page of a new record', () => {
  it('is at `new`, before any record', async () => {
    const { container } = renderPage(() => null, {
      organizations: entityModule(organization, { create: () => <p>A new one</p> }),
    });

    await act(async () => {
      window.location.hash = '#/organizations/new';
    });

    await waitFor(() => expect(container.textContent).toContain('A new one'));
  });
});

describe('the types', () => {
  it('know the fields and the columns of the entity', () => {
    type Fields = Parameters<EntityFormProps<typeof organization>['children']>[0];
    type Columns = EntityTableProps<typeof organization>['columns'];

    expectTypeOf<keyof Fields>().toEqualTypeOf<'name' | 'address' | 'website' | 'people'>();
    expectTypeOf<keyof Fields['address']>().toEqualTypeOf<'street' | 'city' | 'country'>();
    expectTypeOf<'address.city'>().toExtend<keyof Columns>();
    expectTypeOf<'town'>().not.toExtend<keyof Columns>();
  });
});
