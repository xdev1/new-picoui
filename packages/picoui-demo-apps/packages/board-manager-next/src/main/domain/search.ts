import { domainFor } from 'domain-spec';

import { agendaItem } from './agenda.js';
import { meeting } from './meeting.js';
import { model } from './model.js';
import { person } from './person.js';

export { searches };

const { search } = domainFor(model);

const searches = [
  search(person, ['name', 'email', 'organization.name']),
  search(meeting, ['title', 'board.name', 'location']),
  search(agendaItem, ['title', 'presenter.name', 'description', 'decision']),
];
