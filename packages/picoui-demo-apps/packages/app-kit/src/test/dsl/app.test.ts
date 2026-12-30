import { describe, expect, it } from 'vitest';

import { board, domain, meeting, organization, person } from '../../../../domain-spec/src/test/model.js';
import { createDefinitions } from '../../main/dsl/app.js';

// Its components are objects here.
const { defineApp, entityModule, listOf, page, related } = createDefinitions<string>((value) => 'setup' in value);

const component = { setup: () => {} };

describe('the definitions of an app', () => {
  it('take each place left out, described or as a component', () => {
    const app = defineApp({
      domain,
      title: 'Boards',
      home: component,
      modules: {
        boards: board,
        people: entityModule(person, { list: component, page: component }),
        organizations: entityModule(organization, { list: ['name'], page: { tabs: { people: person } } }),
        meetings: entityModule(meeting, { list: { sort: 'start' }, form: component }),
        settings: page(component, { pages: { users: component } }),
        about: component,
      },
    });
    const { boards, people, organizations, meetings, settings, about } = app.modules;

    expect(app.home).toMatchObject({ kind: 'page', component });
    expect(boards).toMatchObject({ kind: 'entity', entity: board, list: {}, page: { subtitle: [], actions: [] } });
    expect(people).toMatchObject({ list: { component }, page: { component } });
    expect(organizations).toMatchObject({
      list: { columns: ['name'] },
      page: { tabs: { people: { kind: 'related', entity: person } } },
    });
    expect(meetings).toMatchObject({ list: { sort: { field: 'start', direction: 'asc' } }, form: component });
    expect(settings).toMatchObject({ kind: 'page', pages: { users: component } });
    expect(about).toMatchObject({ kind: 'page', component });
  });

  it('refuse a tab whose records do not point to the record, but not a list by a query', () => {
    const appWith = (tab: object) => () =>
      defineApp({ domain, title: 'Boards', modules: { people: entityModule(person, { page: { tabs: { tab } } }) } });

    expect(appWith(related(organization))).toThrow('does not point to it');
    expect(appWith(listOf(organization, () => ({})))).not.toThrow();
    expect(appWith(component)).not.toThrow();
  });
});
