import { defineModel } from 'domain-spec';

import { agendaItem, agendaSection } from './agenda.js';
import { board } from './board.js';
import { document } from './document.js';
import { meeting } from './meeting.js';
import { membership } from './membership.js';
import { organization } from './organization.js';
import { person } from './person.js';

export { model };

const model = defineModel([organization, person, board, membership, meeting, agendaSection, agendaItem, document]);
