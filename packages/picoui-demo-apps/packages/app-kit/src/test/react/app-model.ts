import { defineApp, entityModule, listOf } from '../../main/react/index.js';
import { approve, board, cancel, domain, meeting, organization, person } from '../model.js';

export { app };

// The model as an app.
const app = defineApp({
  domain,
  title: 'Boards',
  modules: {
    organizations: entityModule(organization, {
      list: { columns: ['name', 'address.city', 'website', 'people'], sort: 'name' },
      form: ['name', 'address', 'website'],
    }),
    people: entityModule(person, {
      list: { columns: ['name', 'email', 'organization', 'boards'], sort: 'name' },
      page: { tabs: { meetings: listOf(meeting, (record) => ({ attendee: record.id })) } },
    }),
    boards: entityModule(board, { list: { columns: ['name', 'members'], sort: 'name' } }),
    meetings: entityModule(meeting, {
      list: { columns: ['start', 'title', 'board', 'status'], sort: { start: 'desc' } },
      form: ['board', 'title', ['start']],
      page: { actions: [cancel, approve] },
    }),
  },
});
