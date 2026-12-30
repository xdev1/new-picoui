import { defineDomain } from 'domain-spec';
import { describe, expect, expectTypeOf, it } from 'vitest';

import { board, domain, meeting, membership, organization, person } from '../../../../../domain-spec/src/test/model.js';
import { defineApp, entityModule, page, related } from '../../../main/index.js';
import { app } from '../app-model.js';

describe('an app\'s modules', () => {
  it('reads a module\'s sort', () => {
    expect(app.modules['meetings']).toMatchObject({ list: { sort: { field: 'start', direction: 'desc' } } });
    expect(app.modules['organizations']).toMatchObject({ list: { sort: { field: 'name', direction: 'asc' } } });
  });

  it('gives a module without a form every field that is edited', () => {
    expect(app.modules['boards']).toMatchObject({ form: ['name', 'description'] });
  });

  it('takes the short form, the object and the component at every place', () => {
    const List = () => null;
    const Page = () => null;
    const Users = () => null;

    const { modules, home } = defineApp({
      domain,
      title: '',
      home: Page,
      modules: {
        boards: board,
        meetings: entityModule(meeting, { list: ['title', 'start'], page: ['start'] }),
        organizations: entityModule(organization, { list: List, form: Page, page: Page }),
        people: entityModule(person, { page: { fields: Page, tabs: { boards: membership } } }),
        settings: page(Page, { pages: { users: Users } }),
        about: Page,
      },
    });

    expect(home).toMatchObject({ kind: 'page', component: Page });
    expect(modules['boards']).toMatchObject({ kind: 'entity', entity: board, list: {} });
    expect(modules['meetings']).toMatchObject({
      list: { columns: ['title', 'start'] },
      page: { fields: ['start'], subtitle: [], actions: [] },
    });
    expect(modules['organizations']).toMatchObject({
      list: { component: List },
      form: Page,
      page: { component: Page },
    });
    expect(modules['people']).toMatchObject({
      page: { fields: Page, tabs: { boards: { kind: 'related', entity: membership, list: {} } } },
    });
    expect(modules['settings']).toMatchObject({ kind: 'page', pages: { users: Users } });
    expect(modules['about']).toMatchObject({ kind: 'page', component: Page, pages: {} });
  });

  it('types the fields of a view, and what a `render` gets', () => {
    entityModule(meeting, {
      list: [{
        field: 'start',
        render: (record) => {
          expectTypeOf(record.start).toEqualTypeOf<Temporal.PlainDateTime>();

          return null;
        },
      }],
      form: ['board', [{
        field: 'title',
        render: (bind) => {
          expectTypeOf(bind.value).toEqualTypeOf<string>();

          return null;
        },
      }]],
    });

    // @ts-expect-error No such field.
    entityModule(meeting, { list: ['size'] });

    // @ts-expect-error A computed field is not edited.
    entityModule(meeting, { form: ['items'] });

    entityModule(meeting, {
      form: [{ section: 'schedule', fields: [['start', 'title'], 'board'] }],
      page: ['status', { section: 'schedule', fields: [['start', 'title'], 'board'] }],
    });

    entityModule(meeting, {
      page: [
        [{ section: 'schedule', fields: ['start'] }, { section: 'place', fields: ['board'] }],
        { tab: 'details', fields: [{ section: 'state', fields: ['status'] }, 'title'] },
      ],
    });

    // @ts-expect-error No tab in a tab.
    entityModule(meeting, { page: [{ tab: 'a', fields: [{ tab: 'b', fields: ['title'] }] }] });

    // @ts-expect-error No such field, in a tab.
    entityModule(meeting, { form: [{ tab: 'a', fields: [[{ section: 'b', fields: ['size'] }]] }] });

    // @ts-expect-error No section in a section.
    entityModule(meeting, { page: [{ section: 'a', fields: [{ section: 'b', fields: ['title'] }] }] });

    // @ts-expect-error No such field of the other entity.
    related(meeting, ['size']);
  });

  it('refuses a tab with the name of the overview', () => {
    const boards = entityModule(board, { page: { tabs: { overview: meeting } } });

    expect(() => defineApp({ domain, title: '', modules: { boards, meetings: meeting } })).toThrow('"overview"');
  });

  it('refuses an entity that is not one of the domain\'s', () => {
    const small = defineDomain({ entities: [organization] });

    expect(small.entities).not.toContain(meeting);
    expect(() => defineApp({ domain: small, title: '', modules: { meetings: meeting } }))
      .toThrow('the entity "meeting" is not one of the domain\'s');
  });
});
