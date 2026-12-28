// The app: its modules, how each shows its entity, on the business of `../domain/`.

import { defineApp, entityModule, listOf, page, related } from 'app-kit/react';

import { approveMinutes, cancel, markHeld, recordMinutes } from '../domain/actions.js';
import { domain } from '../domain/domain.js';
import { agendaItem, board, document, meeting, membership, organization, person } from '../domain/entities.js';
import { HomePage } from '../features/home/home-page.js';
import { MinutesTab } from '../features/minutes/minutes-tab.js';
import { icons } from '../shared/icons.js';
import { en } from '../shared/texts/en.js';

export { app };

const app = defineApp({
  domain,
  title: 'Board Manager',
  icon: icons.app,
  home: page(HomePage, { icon: icons.overview }),
  texts: en,
  modules: {
    boards: entityModule(board, {
      icon: icons.boards,
      list: { sort: 'name' },
      page: {
        subtitle: ['description'],
        tabs: {
          meetings: meeting,
          members: related(membership, {
            columns: ['person', 'organization', 'email', 'role', 'since'],
            hidden: ['email'],
          }),
        },
      },
    }),
    meetings: entityModule(meeting, {
      icon: icons.meetings,
      list: {
        columns: ['start', 'title', 'board', 'location', 'status', 'minutes', 'items', 'documents'],
        hidden: ['location', 'documents'],
        sort: { start: 'desc' },
      },
      form: ['board', 'title', ['start', 'location']],
      page: {
        subtitle: ['board', 'start', 'location', 'duration'],
        fields: ['board', 'start', 'end', 'location', 'status', 'minutes', 'items', 'sections', 'documents'],
        actions: [cancel, markHeld, approveMinutes],
        tabs: {
          agenda: related(agendaItem, {
            columns: ['title', 'presenter', 'duration', 'recorded'],
            group: 'section',
            numbered: true,
            sum: 'duration',
            detail: ['description', 'minutes', 'decision'],
            actions: [{ action: recordMinutes, icon: icons.minutes, width: 'extraWide', maximizable: true }],
          }),
          minutes: MinutesTab,
          documents: document,
        },
      },
    }),
    members: entityModule(person, {
      icon: icons.members,
      list: {
        columns: ['name', 'organization', 'email', 'boards', 'roles'],
        hidden: ['email'],
        sort: 'name',
      },
      page: {
        subtitle: ['organization'],
        tabs: {
          boards: related(membership, ['board', 'role', 'since']),
          meetings: listOf(meeting, (each) => ({ attendee: each.id })),
        },
      },
    }),
    organizations: entityModule(organization, {
      icon: icons.organizations,
      list: {
        columns: ['name', 'description', 'address.city', 'address.country', 'website', 'people'],
        hidden: ['description'],
        sort: 'name',
      },
      page: { subtitle: ['description'], tabs: { people: person } },
    }),
  },
});
