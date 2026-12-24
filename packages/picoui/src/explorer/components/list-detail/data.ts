import type { ListDetailItem } from '../../../main/index.js';

export type { Message };
export { itemOf, messages };

type Message = {
  id: string;
  from: string;
  subject: string;
  text: string;
  time: string;
  day: string;
  unread?: boolean;
};

// Made-up messages, for the page of the list with its detail.
const messages: readonly Message[] = [
  {
    id: 'agenda',
    from: 'Anna Berger',
    subject: 'Agenda for the planning',
    text: 'Here is the draft of the agenda. Please add your topics until Friday.',
    time: '9:42 AM',
    day: 'Today',
    unread: true,
  },
  {
    id: 'booth',
    from: 'Marco Rossi',
    subject: 'Our booth at the trade fair',
    text: 'The plan of the booth is ready. The screens are on the left side now.',
    time: '8:15 AM',
    day: 'Today',
    unread: true,
  },
  {
    id: 'invoice',
    from: 'Laura Novak',
    subject: 'Invoice for November',
    text: 'The invoice is attached. Thank you for the quick answer.',
    time: '4:30 PM',
    day: 'Yesterday',
  },
  {
    id: 'lunch',
    from: 'Tom Hansen',
    subject: 'Lunch on Thursday?',
    text: 'The new place around the corner is open. Shall we try it?',
    time: '11:05 AM',
    day: 'Yesterday',
  },
  {
    id: 'relaunch',
    from: 'David Kim',
    subject: 'Relaunch of the website',
    text: 'The new pages are online for a first look. The texts still need a check.',
    time: 'Dec 18',
    day: 'Last week',
  },
];

const itemOf = ({ id, from, subject, time, day, unread }: Message): ListDetailItem => ({
  id,
  label: from,
  description: subject,
  detail: time,
  group: day,
  marked: unread === true,
});
