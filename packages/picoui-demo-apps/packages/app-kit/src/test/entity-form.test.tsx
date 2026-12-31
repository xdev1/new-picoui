import { act, cleanup, render, waitFor } from '@testing-library/react';
import type { FileValue } from 'domain-spec';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { FileUploadElement } from 'picoui';
import { AppRoot, FormSection, useDialogs } from 'picoui/react';

import {
  BoardId,
  board,
  cancel,
  document as documents,
  domain,
  MeetingId,
  meeting,
  OrganizationId,
} from '../../../../../domain-spec/src/test/board-manager.js';
import { admin, anna, backendOf, ben } from '../../../../../domain-spec/src/test/engine/board-manager-engine.js';
import type { EntityFormProps } from '../main/index.js';
import { ActionForm, DataRoot, EntityForm, FormTab, FormTabs, UploadForm, useList, useRecord } from '../main/index.js';
import { RouterContext } from '../main/react/router-context.js';
import { createHashRouter } from '../main/router/hash-router.js';
import { buttonOf, choose, click, fieldOf, inDialogs, labelsOf, renderView, submit, type, valuesOf } from './view.js';

const { entities } = domain;

const statusLabels = { planned: 'Planned', held: 'Held', cancelled: 'Cancelled' };

const MeetingForm = (props: Partial<EntityFormProps<typeof entities.meeting>>) => (
  <EntityForm
    entity={entities.meeting}
    title={(each) => each?.title ?? 'New meeting'}
    {...props}
  >
    {(field) => (
      <>
        <field.title label="Title" />
        <field.board label="Board" show="name" />
        <field.start label="Start" />
        <field.status label="Status" labels={statusLabels} tones={{ held: 'success' }} />
        <field.status.cancelled.reason label="Reason" />
        <field.duration label="Duration" />
        <field.location label="Location" />
      </>
    )}
  </EntityForm>
);

const OrganizationForm = (props: Partial<EntityFormProps<typeof entities.organization>>) => (
  <EntityForm
    entity={entities.organization}
    title={(each) => each?.name ?? 'New one'}
    {...props}
  >
    {(field) => (
      <>
        <field.name label="Name" />
        <FormSection heading="Address">
          <field.address.city label="Town" />
          <field.address.country label="Country" labels={{ DE: 'Germany', FR: 'France' }} />
        </FormSection>
        <field.website label="Website" />
        <field.people label="People" />
      </>
    )}
  </EntityForm>
);

afterEach(cleanup);

describe('a record that shows', () => {
  it('has its values, those of related records and of its state', async () => {
    const { container } = renderView(<MeetingForm id="m5" />);

    await waitFor(() =>
      expect(valuesOf(container)).toEqual({
        Title: 'Staff',
        Board: 'Works council',
        Start: expect.stringContaining('2027'),
        Status: 'Cancelled',
        Reason: 'ill',
        Duration: '0 min',
        Location: 'Board room, headquarters',
      })
    );
  });

  it('leaves out a field of another state', async () => {
    const { container } = renderView(<MeetingForm id="m1" />);

    await waitFor(() => expect(labelsOf(container)).toContain('Status'));
    expect(labelsOf(container)).not.toContain('Reason');
  });

  it('waits for the business\'s day, which is asked once', async () => {
    const data = backendOf().dataFor(admin);
    const about = vi.fn(data.about).mockRejectedValueOnce(new Error('offline'));

    const view = render(
      <DataRoot data={{ ...data, about } as typeof data}>
        <AppRoot>
          <MeetingForm id="m1" />
          <MeetingForm />
        </AppRoot>
      </DataRoot>,
    );

    expect(fieldOf(view.container, 'Title')).toBeUndefined();
    await waitFor(() => expect(fieldOf(view.container, 'Title')).toBeDefined(), { timeout: 3000 });
    // The one that failed, and the one all have.
    expect(about).toHaveBeenCalledTimes(2);
  });

  it('asks for what the fields show, once', async () => {
    const data = backendOf().dataFor(admin);
    const get = vi.fn(data.get);

    const view = render(
      <DataRoot data={{ ...data, get } as typeof data}>
        <AppRoot>
          <MeetingForm id="m1" />
        </AppRoot>
      </DataRoot>,
    );

    await waitFor(() => expect(valuesOf(view.container)['Board']).toBe('Supervisory board'));
    expect(get).toHaveBeenCalledTimes(1);
    expect(get.mock.calls[0]?.[2]).toEqual({ include: { board: ['name'] } });
  });

  it('has "Edit" and "Delete" by the rights, and never "Edit" with `mode="view"`', async () => {
    const remove = { onDone: () => {} };
    const { container } = renderView(<MeetingForm id="m1" remove={remove} />, anna);

    await waitFor(() => expect(buttonOf(container, 'Edit')).toBeDefined());
    expect(buttonOf(container, 'Delete')).toBeDefined();
    cleanup();

    const others = renderView(<MeetingForm id="m1" remove={remove} />, ben);

    await waitFor(() => expect(labelsOf(others.container)).toContain('Title'));
    expect(buttonOf(others.container, 'Edit')).toBeUndefined();
    expect(buttonOf(others.container, 'Delete')).toBeUndefined();
    cleanup();

    const shown = renderView(<MeetingForm id="m1" mode="view" />);

    await waitFor(() => expect(labelsOf(shown.container)).toContain('Title'));
    expect(buttonOf(shown.container, 'Edit')).toBeUndefined();
  });

  it('says that there is no such record', async () => {
    const { container } = renderView(<MeetingForm id="nope" />);

    await waitFor(() =>
      expect([...container.querySelectorAll('*')].some((each) => (each as { kind?: string }).kind === 'not-found'))
        .toBe(true)
    );
  });
});

describe('a record that is edited', () => {
  const edit = async (container: HTMLElement) => {
    await waitFor(() => expect(buttonOf(container, 'Edit')).toBeDefined());
    await click(buttonOf(container, 'Edit'));
  };

  it('has inputs, and values where it cannot be changed', async () => {
    const { container } = renderView(<MeetingForm id="m1" />);

    await edit(container);

    expect(labelsOf(container)).toEqual(['Status', 'Duration']);
    expect(fieldOf(container, 'Title')?.value).toBe('Budget');
    expect(fieldOf(container, 'Start')?.value).toBe('2027-02-01T10:00');
    expect(fieldOf(container, 'Board')?.selectedOptions).toEqual([{ value: 'b1', label: 'Supervisory board' }]);
  });

  it('saves only what changed, and shows it', async () => {
    const { container, backend } = renderView(<MeetingForm id="m1" />);

    await edit(container);
    await type(fieldOf(container, 'Title'), 'Budget 2027');
    await submit(container);

    await waitFor(() => expect(valuesOf(container)['Title']).toBe('Budget 2027'));
    expect(buttonOf(container, 'Edit')).toBeDefined();
    expect((await backend.dataFor(admin).get(meeting, MeetingId.of('m1')))?.title).toBe('Budget 2027');
  });

  it('refuses to overwrite what somebody else saved', async () => {
    const { container, backend } = renderView(<MeetingForm id="m1" />);

    await edit(container);
    await type(fieldOf(container, 'Title'), 'Mine');
    await backend.dataFor(admin).update(meeting, MeetingId.of('m1'), { title: 'Theirs' });
    await submit(container);

    await waitFor(() => expect(container.textContent).toContain('Someone else has changed it'));
    expect(fieldOf(container, 'Title')?.value).toBe('Mine');
  });

  it('checks before it asks the server, and has the server\'s messages at their fields', async () => {
    const { container } = renderView(<OrganizationForm id="o1" />);

    await edit(container);
    await type(fieldOf(container, 'Name'), '');
    await submit(container);
    expect(fieldOf(container, 'Name')?.error).toBe('Please fill out this field.');

    await type(fieldOf(container, 'Name'), 'Zeta');
    await submit(container);
    await waitFor(() => expect(fieldOf(container, 'Name')?.error).toBe('This value is already taken.'));
  });

  it('saves a group with what the form does not show of it', async () => {
    const { container, backend, show } = renderView(null);
    const others = backend.dataFor(admin);
    const id = OrganizationId.of('o1');

    await others.update(entities.organization, id, { address: { city: 'Berlin', street: 'Main street' } });
    show(<OrganizationForm id="o1" />);
    await edit(container);
    await type(fieldOf(container, 'Town'), 'Paris');
    await choose(fieldOf(container, 'Country'), 'FR');
    await type(fieldOf(container, 'Website'), 'example.org');
    await submit(container);

    await waitFor(() => expect(valuesOf(container)['Country']).toBe('France'));
    expect(await others.get(entities.organization, id)).toMatchObject({
      address: { city: 'Paris', country: 'FR', street: 'Main street' },
      website: 'https://example.org',
    });
  });

  it('asks before changes are given up', async () => {
    const { container } = renderView(<OrganizationForm id="o1" />);

    await edit(container);
    await click(buttonOf(container, 'Cancel'));
    expect(buttonOf(container, 'Edit')).toBeDefined();

    await click(buttonOf(container, 'Edit'));
    await type(fieldOf(container, 'Name'), 'Other');
    await click(buttonOf(container, 'Cancel'));
    await waitFor(() => expect(inDialogs().some((each) => each.textContent?.includes('Discard'))).toBe(true));
    expect(fieldOf(container, 'Name')?.value).toBe('Other');
  });

  it('says it when the content leaves out the field that is wrong', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = renderView(
      <EntityForm entity={entities.meeting} title={() => 'New'}>
        {(field) => <field.title label="Title" />}
      </EntityForm>,
    );

    await waitFor(() => expect(fieldOf(container, 'Title')).toBeDefined());
    await type(fieldOf(container, 'Title'), 'Budget');
    await submit(container);

    expect(logged.mock.calls[0]?.[0]).toContain('board (required),start (required)');
    expect(container.textContent).toContain('Please fill out this field.');
    logged.mockRestore();
  });
});

describe('a new record', () => {
  it('has its defaults, and is created with the fixed values', async () => {
    const onCreated = vi.fn();
    const { container, data } = renderView(
      <MeetingForm fixed={{ board: BoardId.of('b2') }} onCreated={onCreated} />,
    );

    await waitFor(() => expect(fieldOf(container, 'Location')?.value).toBe('Board room, headquarters'));
    // Neither asked for nor known yet.
    expect(fieldOf(container, 'Board')).toBeUndefined();
    expect(labelsOf(container)).toEqual([]);

    await type(fieldOf(container, 'Title'), 'Kickoff');
    await choose(fieldOf(container, 'Start'), '2027-05-01T09:00');
    await submit(container);

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(onCreated.mock.calls[0]?.[0]).toMatchObject({
      title: 'Kickoff',
      board: 'b2',
      status: { is: 'planned' },
      related: { board: { name: 'Audit committee' } },
    });
    expect((await data.find(meeting, { where: { title: 'Kickoff' } })).total).toBe(1);
  });

  it('offers the records of a relation the server allows for its values', async () => {
    const { container } = renderView(
      <EntityForm entity={entities.agendaItem} title={() => 'New'} fixed={{ meeting: MeetingId.of('m1') }}>
        {(field) => (
          <>
            <field.title label="Title" />
            <field.presenter label="Presenter" show="name" />
          </>
        )}
      </EntityForm>,
    );

    await waitFor(() => expect(fieldOf(container, 'Presenter')).toBeDefined());

    // The members of the meeting's board.
    expect(await fieldOf(container, 'Presenter')?.load('', new AbortController().signal)).toEqual([
      { value: 'anna', label: 'Anna' },
      { value: 'ben', label: 'Ben' },
    ]);
  });

  it('uploads a file with its record, whose name can be changed', async () => {
    const onCreated = vi.fn();
    const { container } = renderView(
      <EntityForm
        entity={entities.document}
        title={() => 'New'}
        fixed={{ meeting: MeetingId.of('m1') }}
        onCreated={onCreated}
      >
        {(field) => (
          <>
            <field.file label="File" />
            <field.file.name label="Name" />
          </>
        )}
      </EntityForm>,
    );
    const upload = await waitFor(() => {
      const found = [...container.querySelectorAll<HTMLElement>('*')]
        .find((each) => each.localName.startsWith('internal-file-upload-'));

      expect(found).toBeDefined();

      return found!;
    });

    expect(fieldOf(container, 'Name')).toBeUndefined();

    const input = upload.shadowRoot!.querySelector<HTMLInputElement>('input[type="file"]')!;

    Object.defineProperty(input, 'files', { value: [new File(['x'], 'plan.pdf', { type: 'application/pdf' })] });
    await act(async () => input.dispatchEvent(new Event('change')));
    await waitFor(() => expect(fieldOf(container, 'Name')?.value).toBe('plan.pdf'));

    await type(fieldOf(container, 'Name'), 'budget.pdf');
    await submit(container);

    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(onCreated.mock.calls[0]?.[0]).toMatchObject({ file: { name: 'budget.pdf', size: 1 } });
  });
});

describe('a record that is deleted', () => {
  const confirm = async (label: string) => {
    const button = await waitFor(() => {
      const found = inDialogs().find((each) =>
        each.localName.startsWith('internal-dialogs-button-') && each.textContent?.trim() === label
      );

      expect(found).toBeDefined();

      return found;
    });

    await click(button);
  };

  it('is gone after the question, and the app goes on', async () => {
    const onDone = vi.fn();
    const { container, data } = renderView(<OrganizationForm id="o2" remove={{ onDone }} />);

    await waitFor(() => expect(buttonOf(container, 'Delete')).toBeDefined());
    await click(buttonOf(container, 'Delete'));
    expect(inDialogs().some((each) => each.textContent?.includes('Delete "Zeta"?'))).toBe(true);
    await confirm('Delete');

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(await data.get(entities.organization, OrganizationId.of('o2'))).toBeUndefined();
    // Not "There is no such record" for the moment.
    expect(labelsOf(container)).toContain('Name');
  });

  it.each(
    [
      [
        { kind: 'notPossible', code: 'inUse', params: { entity: 'person', count: 1 } },
        'other records still refer to it',
      ],
      // The app's own mistake: no word of what was wrong with the request.
      [{ kind: 'malformed', code: 'shape', at: 'ids' }, 'Something went wrong. Please try again.'],
    ] as const,
  )('stays when the server refuses it, which the form says (%o)', async (error, told) => {
    const onDone = vi.fn();
    const data = backendOf().dataFor(admin);
    const remove = async () => ({ ok: false, error }) as const;

    const { container } = render(
      <DataRoot data={{ ...data, remove } as typeof data}>
        <AppRoot>
          <OrganizationForm id="o1" remove={{ onDone }} />
        </AppRoot>
      </DataRoot>,
    );

    await waitFor(() => expect(buttonOf(container, 'Delete')).toBeDefined());
    await click(buttonOf(container, 'Delete'));
    await confirm('Delete');

    await waitFor(() => expect(container.textContent).toContain(told));
    expect(onDone).not.toHaveBeenCalled();
  });
});

describe('in a dialog', () => {
  const primary = () =>
    inDialogs().find((each) =>
      each.localName.startsWith('internal-dialogs-button-') && (each as { variant?: string }).variant === 'primary'
    );

  const Opener = ({ content }: { content: ReactNode }) => {
    const dialogs = useDialogs();

    return <button type="button" onClick={() => void dialogs.form({ title: 'Dialog', content })}>Open</button>;
  };

  const open = (container: HTMLElement) => click(container.querySelector('button') ?? undefined);

  it('an action asks for its parameters and is carried out', async () => {
    const { container, data } = renderView(
      <Opener
        content={
          <ActionForm action={cancel} id="m1">
            {(field) => <field.reason label="Reason" rows={3} />}
          </ActionForm>
        }
      />,
    );

    await open(container);
    await waitFor(() => expect(fieldOf(document, 'Reason')).toBeDefined());

    await click(primary());
    await waitFor(() => expect(fieldOf(document, 'Reason')?.error).toBe('Please fill out this field.'));

    await type(fieldOf(document, 'Reason'), 'No budget');
    await click(primary());
    await waitFor(async () =>
      expect((await data.get(meeting, MeetingId.of('m1')))?.status).toEqual({ is: 'cancelled', reason: 'No budget' })
    );
  });

  it('a record is edited from the start, and saved by the dialog', async () => {
    const { container, data } = renderView(<Opener content={<MeetingForm id="m1" />} />);

    await open(container);
    await waitFor(() => expect(fieldOf(document, 'Title')?.value).toBe('Budget'));
    expect(buttonOf(document, 'Save')).toBeUndefined();

    await type(fieldOf(document, 'Title'), 'Budget 2027');
    await click(primary());
    await waitFor(async () => expect((await data.get(meeting, MeetingId.of('m1')))?.title).toBe('Budget 2027'));
  });

  describe('several files', () => {
    const openUpload = async () => {
      const data = backendOf().dataFor(admin);
      const discard = vi.spyOn(data, 'discard');
      const save = vi.fn((file: FileValue) => data.create(documents, { meeting: MeetingId.of('m1'), file }));
      const { container, unmount } = render(
        <DataRoot data={data}>
          <AppRoot>
            <Opener content={<UploadForm label="Documents" save={save} />} />
          </AppRoot>
        </DataRoot>,
      );

      await open(container);

      const upload = await waitFor(() => {
        const found = inDialogs().find((each) => each.localName.startsWith('internal-file-upload-'));

        expect(found).toBeDefined();

        return found as FileUploadElement;
      });
      const add = async (...names: readonly string[]) => {
        const input = upload.shadowRoot!.querySelector<HTMLInputElement>('input[type="file"]')!;

        Object.defineProperty(input, 'files', { value: names.map((name) => new File(['x'], name)) });
        await act(async () => input.dispatchEvent(new Event('change')));
        await waitFor(() => expect(upload.items.every(({ status }) => status === 'done')).toBe(true));
      };
      const names = async () =>
        (await data.find(documents, { where: { meeting: MeetingId.of('m1') } })).records.map(({ file }) => file?.name);

      return { save, discard, add, names, unmount };
    };

    it('are saved as a record each', async () => {
      const { save, add, names } = await openUpload();
      const before = await names();

      await click(primary());
      expect(save).not.toHaveBeenCalled();

      await add('a.pdf', 'b.pdf');
      await click(primary());
      await waitFor(async () => expect((await names()).toSorted()).toEqual([...before, 'a.pdf', 'b.pdf'].toSorted()));
    });

    it('after a refusal only those that are missing', async () => {
      const { save, add, names } = await openUpload();
      const before = await names();

      await add('a.pdf', 'b.pdf');
      save.mockImplementationOnce(save.getMockImplementation()!)
        .mockResolvedValueOnce({ ok: false, error: { kind: 'forbidden' } });
      await click(primary());
      await waitFor(() => expect(save).toHaveBeenCalledTimes(2));

      await click(primary());
      await waitFor(async () => expect(await names()).toHaveLength(before.length + 2));
      expect(save.mock.calls.map(([{ name }]) => name)).toEqual(['a.pdf', 'b.pdf', 'b.pdf']);
    });

    it('are given up with the dialog', async () => {
      const { discard, add, unmount } = await openUpload();

      await add('a.pdf');
      unmount();
      await waitFor(() => expect(discard).toHaveBeenCalledWith([expect.objectContaining({ name: 'a.pdf' })]));
    });
  });
});

it('is not left with changes by the app\'s router, unless the user says so', async () => {
  window.location.hash = '#/start';

  const router = createHashRouter();
  const { container } = renderView(
    <RouterContext value={router}>
      <OrganizationForm id="o1" />
    </RouterContext>,
  );

  await waitFor(() => expect(buttonOf(container, 'Edit')).toBeDefined());
  await click(buttonOf(container, 'Edit'));
  await type(fieldOf(container, 'Name'), 'Other');
  await act(async () => router.navigate('/elsewhere'));

  expect(router.state().path).toBe('/start');
  await waitFor(() => expect(inDialogs().some((each) => each.textContent?.includes('Discard'))).toBe(true));
  router.destroy();
});

it('hooks give the records to the app\'s own views', async () => {
  const View = () => {
    const { records, total } = useList(entities.meeting, {
      where: { status: 'planned' },
      sort: 'start',
      include: { board: ['name'] },
    });
    const { record } = useRecord(entities.person, 'anna', { organization: ['name'] });

    return (
      <p>
        {total}: {records.map(({ title, related }) => `${title} (${related.board?.name})`).join()}{' '}
        {record?.related.organization?.name}
      </p>
    );
  };
  const { container } = renderView(<View />);

  await waitFor(() =>
    expect(container.textContent).toBe(
      '3: Strategy (Supervisory board),Budget (Supervisory board),Audit (Audit committee) Acme',
    )
  );
});

describe('the tabs', () => {
  it('are there by their modes; all of a form\'s are rendered, of a record the open one', async () => {
    const { container } = renderView(
      <EntityForm entity={entities.board} id="b1" title={(each) => each?.name ?? ''}>
        {(field) => (
          <FormTabs>
            <FormTab label="General">
              <field.name label="Name" />
            </FormTab>
            <FormTab label="More">
              <field.description label="Description" />
            </FormTab>
            <FormTab label="Meetings" modes={['view']}>meetings</FormTab>
          </FormTabs>
        )}
      </EntityForm>,
    );

    await waitFor(() => expect(labelsOf(container)).toEqual(['Name']));
    expect(container.textContent).toContain('Meetings');
    await click(buttonOf(container, 'Edit'));
    expect(container.textContent).not.toContain('Meetings');
    expect(fieldOf(container, 'Description')).toBeDefined();
  });
});

it('has mistakes in the content as type errors', () => {
  const forms = [
    <EntityForm key="1" entity={entities.meeting} title={(each) => each?.title ?? ''}>
      {(field) => (
        <>
          {/* @ts-expect-error No such field. */}
          <field.tittle label="Title" />
          {/* @ts-expect-error A relation without `show`. */}
          <field.board label="Board" />
          {/* @ts-expect-error No such field of a board. */}
          <field.board label="Board" show="title" />
          {/* @ts-expect-error A state without the names of all its values. */}
          <field.status label="Status" labels={{ planned: 'Planned', held: 'Held' }} />
          {/* @ts-expect-error No such state. */}
          <field.status.gone.reason label="Reason" />
          <field.location label="Location" rows={2} />
          {/* @ts-expect-error A text has no names. */}
          <field.start label="Start" rows={2} />
        </>
      )}
    </EntityForm>,
    // @ts-expect-error `title` may have no record.
    <EntityForm key="2" entity={entities.meeting} title={(each) => each.title}>{() => null}</EntityForm>,
    // @ts-expect-error The entity alone does not know those it points to.
    <EntityForm key="3" entity={board} title={() => ''}>{() => null}</EntityForm>,
    // @ts-expect-error Another entity's id.
    <EntityForm key="4" entity={entities.agendaItem} fixed={{ meeting: BoardId.of('b1') }} title={() => ''}>
      {() => null}
    </EntityForm>,
    <EntityForm
      key="5"
      entity={entities.meeting}
      include={{ board: ['name'] }}
      title={(each) => each?.related.board?.name ?? ''}
      actions={(each) => each.can.cancel && each.status.is}
    >
      {() => null}
    </EntityForm>,
  ];

  expect(forms).toHaveLength(5);
});
