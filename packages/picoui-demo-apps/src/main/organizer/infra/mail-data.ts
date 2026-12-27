import type { MailAccount, MailFolder, MailFolderKind, MailPerson } from '../domain/mail.js';

export type { SampleFolder, SampleMessage };
export { accounts, folders, messages };

/** A made-up folder; how many of its messages are unread is counted. */
type SampleFolder = Omit<MailFolder, 'unread'>;

/** A made-up message, its text a paragraph each. */
type SampleMessage = {
  id: string;
  folder: string;
  subject: string;
  from: MailPerson;
  to: readonly MailPerson[];
  /** The time on the clock (`2026-12-23T14:30`). */
  date: string;
  body: readonly string[];
  /** Its markup, of a message that was written here; none: only the text. */
  html?: string;
  attachments?: readonly { name: string; size: number }[];
  unread?: boolean;
  starred?: boolean;
};

// The made-up mail accounts, their folders and messages, the newest from today.

const today = Temporal.Now.plainDateISO();

/** A time so many days ago. */
const ago = (days: number, time: string) => `${today.subtract({ days })}T${time}`;

const accounts: readonly MailAccount[] = [
  {
    id: 'work',
    name: 'Work',
    person: 'Alex Morgan',
    email: 'alex.morgan@example.com',
    signature: 'Alex Morgan\nProduct manager',
  },
  {
    id: 'private',
    name: 'Private',
    person: 'Alex Morgan',
    email: 'alex@example.net',
    signature: 'Alex',
  },
];

const standardFolders: readonly { kind: MailFolderKind; name: string }[] = [
  { kind: 'inbox', name: 'Inbox' },
  { kind: 'drafts', name: 'Drafts' },
  { kind: 'sent', name: 'Sent' },
  { kind: 'archive', name: 'Archive' },
  { kind: 'junk', name: 'Junk' },
  { kind: 'trash', name: 'Trash' },
];

const foldersOf = (account: string, own: readonly string[]): readonly SampleFolder[] => [
  ...standardFolders.map(({ kind, name }) => ({ id: `${account}-${kind}`, account, name, kind })),
  ...own.map((name): SampleFolder => ({
    id: `${account}-${name.toLowerCase().replace(' ', '-')}`,
    account,
    name,
    kind: 'folder',
  })),
];

const folders: readonly SampleFolder[] = [
  ...foldersOf('work', ['Trade fair', 'Invoices']),
  ...foldersOf('private', ['Travel']),
];

const me: MailPerson = { name: 'Alex Morgan', email: 'alex.morgan@example.com' };
const mePrivate: MailPerson = { name: 'Alex Morgan', email: 'alex@example.net' };
const anna: MailPerson = { name: 'Anna Berger', email: 'anna.berger@example.com' };
const david: MailPerson = { name: 'David Kim', email: 'david.kim@example.com' };
const laura: MailPerson = { name: 'Laura Novak', email: 'laura.novak@example.com' };
const marco: MailPerson = { name: 'Marco Rossi', email: 'marco.rossi@example.org' };
const sofia: MailPerson = { name: 'Sofia Lind', email: 'sofia.lind@example.org' };
const peter: MailPerson = { name: 'Peter Schmidt', email: 'peter.schmidt@example.org' };
const clara: MailPerson = { name: 'Clara Hoffmann', email: 'clara@example.net' };
const tom: MailPerson = { name: 'Tom Hansen', email: 'tom@example.net' };

const writtenMessages: readonly SampleMessage[] = [
  {
    id: 'planning',
    folder: 'work-inbox',
    subject: 'Agenda for the quarterly planning',
    from: anna,
    to: [me, david, laura],
    date: ago(0, '09:42'),
    unread: true,
    starred: true,
    body: [
      'Hi all,',
      'here is the agenda for our quarterly planning. Please have a look at the goals of your team and add what is missing.',
      'We start with the budget, so it would be great to have the current numbers by then. Laura, could you bring them?',
      'After that we go through the projects one by one, about ten minutes each.',
      'Best regards\nAnna',
    ],
    attachments: [
      { name: 'agenda.pdf', size: 148_000 },
      { name: 'goals.xlsx', size: 36_500 },
    ],
  },
  {
    id: 'designs',
    folder: 'work-inbox',
    subject: 'New designs for the start page',
    from: david,
    to: [me],
    date: ago(0, '08:15'),
    unread: true,
    body: [
      'Hi Alex,',
      'the new designs are ready: two versions of the start page, one with the large picture and one without it.',
      'I like the second one better. What do you think?',
      'David',
    ],
    attachments: [{ name: 'start-page.png', size: 1_840_000 }],
  },
  {
    id: 'budget',
    folder: 'work-inbox',
    subject: 'Re: Budget for next year',
    from: laura,
    to: [me],
    date: ago(1, '16:30'),
    body: [
      'Hi Alex,',
      'thanks for the draft. Two numbers do not match the ones of last year: travel and training.',
      'Can you check them and send me the final version this week?',
      'Thanks\nLaura',
    ],
  },
  {
    id: 'booth',
    folder: 'work-inbox',
    subject: 'Your booth at the trade fair',
    from: marco,
    to: [me],
    date: ago(1, '11:05'),
    starred: true,
    body: [
      'Dear Alex,',
      'your booth is confirmed: hall 4, booth 12. You can set it up from 8 am on the day before.',
      'The plan of the hall is attached. Please tell us how many power outlets you need.',
      'Kind regards\nMarco Rossi',
    ],
    attachments: [{ name: 'hall-4.pdf', size: 920_000 }],
  },
  {
    id: 'workshop',
    folder: 'work-inbox',
    subject: 'Notes of our workshop',
    from: sofia,
    to: [me, anna],
    date: ago(3, '14:20'),
    body: [
      'Hello Alex, hello Anna,',
      'thank you for the good workshop. My notes are below, please correct me where I got something wrong.',
      'The next step is a list of the open questions, which I will send you next week.',
      'Best\nSofia',
    ],
  },
  {
    id: 'flyers',
    folder: 'work-inbox',
    subject: 'Offer: 500 flyers',
    from: peter,
    to: [me],
    date: ago(5, '10:48'),
    body: [
      'Dear Alex Morgan,',
      'thank you for your request. We can print 500 flyers within four working days.',
      'The offer is valid for two weeks.',
      'Peter Schmidt',
    ],
    attachments: [{ name: 'offer.pdf', size: 88_000 }],
  },
  {
    id: 'draft-booth',
    folder: 'work-drafts',
    subject: 'Re: Your booth at the trade fair',
    from: me,
    to: [marco],
    date: ago(0, '10:02'),
    body: ['Dear Marco,', 'thank you. We need four power outlets and'],
  },
  {
    id: 'sent-budget',
    folder: 'work-sent',
    subject: 'Budget for next year',
    from: me,
    to: [laura],
    date: ago(2, '17:12'),
    body: ['Hi Laura,', 'here is the draft of the budget. Is anything missing?', 'Alex'],
    attachments: [{ name: 'budget.xlsx', size: 52_000 }],
  },
  {
    id: 'fair-hotel',
    folder: 'work-trade-fair',
    subject: 'Hotels near the fair',
    from: marco,
    to: [me],
    date: ago(12, '09:30'),
    body: ['Dear Alex,', 'these hotels are close to the fair and still have rooms.', 'Marco Rossi'],
  },
  {
    id: 'dinner',
    folder: 'private-inbox',
    subject: 'Dinner on Friday?',
    from: tom,
    to: [mePrivate],
    date: ago(0, '07:55'),
    unread: true,
    body: [
      'Hey Alex,',
      'shall we try the new Italian place? I could book a table for seven.',
      'Tom',
    ],
  },
  {
    id: 'party',
    folder: 'private-inbox',
    subject: 'My birthday',
    from: clara,
    to: [mePrivate, tom],
    date: ago(4, '19:21'),
    starred: true,
    body: [
      'Dear friends,',
      'I would like to celebrate my birthday with you. Cake at three, dinner at seven, and bring a good mood.',
      'Please tell me whether you can come.',
      'Clara',
    ],
  },
  {
    id: 'tickets',
    folder: 'private-travel',
    subject: 'Train to the sea',
    from: clara,
    to: [mePrivate],
    date: ago(20, '12:00'),
    body: ['Hi Alex,', 'I found cheap tickets for the summer. Shall I book them?', 'Clara'],
  },
];

// Many more messages for the work account's inbox, so its list is as long as a real one: made from a few senders,
// subjects and texts, older than the written ones, one to three a day.

/** How many messages are made. */
const MADE_COUNT = 200;

const madeSenders = [anna, david, laura, marco, sofia, peter] as const;

const madeSubjects = [
  ['Minutes of the weekly', 'here are the minutes of our weekly. Please tell me by Friday if something is missing.'],
  ['Question about the release', 'do we still plan the release for the end of the month? The tests look good so far.'],
  ['Offer for the new laptops', 'attached is the offer you asked for. It is valid for two weeks.'],
  ['Feedback on the draft', 'thanks for the draft. I added a few comments, most of them about the second chapter.'],
  ['Room for the workshop', 'the large room is taken that day. Would the one on the third floor do as well?'],
  ['Numbers of last month', 'the numbers of last month are in. Sales are a bit above the plan, support is on it.'],
  ['Vacation in the summer', 'I would like to take two weeks off in August. Is that fine with the team\'s plans?'],
  ['Customer call moved', 'the customer asked to move our call by a day. I sent a new invitation.'],
  ['New colleague next week', 'our new colleague starts on Monday. Could you show her the project in her first days?'],
  ['Invoice for the trade fair', 'the invoice for the booth arrived. Please check it before I pass it on.'],
] as const;

const madeTopics = ['spring', 'summer', 'autumn', 'winter', 'the north', 'the south', 'the east', 'the west'] as const;

const madeMessages: readonly SampleMessage[] = Array.from({ length: MADE_COUNT }, (_, index): SampleMessage => {
  const from = madeSenders[index % madeSenders.length]!;
  const [subject, text] = madeSubjects[index % madeSubjects.length]!;
  const topic = madeTopics[Math.floor(index / madeSubjects.length) % madeTopics.length]!;
  const hour = 8 + ((index * 7) % 10);
  const minute = (index * 13) % 60;

  return {
    id: `made-${index + 1}`,
    folder: 'work-inbox',
    subject: index % 3 === 0 ? `Re: ${subject}, ${topic}` : `${subject}, ${topic}`,
    from,
    to: [me],
    date: ago(5 + Math.floor(index / 2), `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`),
    body: ['Hi Alex,', text, `Best regards\n${from.name.split(' ')[0]}`],
    ...(index % 9 === 4 ? { attachments: [{ name: `document-${index + 1}.pdf`, size: 40_000 + index * 1_300 }] } : {}),
    ...(index % 40 === 7 ? { unread: true } : {}),
    ...(index % 23 === 11 ? { starred: true } : {}),
  };
});

const messages: readonly SampleMessage[] = [...writtenMessages, ...madeMessages];
