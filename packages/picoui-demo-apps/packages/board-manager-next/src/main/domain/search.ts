import { search } from 'domain-spec';

import { agendaItem } from './agenda.js';
import { meeting } from './meeting.js';
import { model } from './model.js';
import { person } from './person.js';

export { searches };

const searches = [
  search(model, person, ['name', 'email', 'organization.name']),
  search(model, meeting, ['title', 'board.name', 'location']),
  search(model, agendaItem, ['title', 'presenter.name', 'description', 'decision']),
];
