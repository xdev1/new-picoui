import type { FileValue, ValueOf } from 'domain-spec';
import type { Seeds } from 'domain-spec/engine';
import { seed } from 'domain-spec/engine';

import { agendaItem, agendaSection } from '../domain/agenda.js';
import { board } from '../domain/board.js';
import type { Country } from '../domain/countries.js';
import { document } from '../domain/document.js';
import { AgendaSectionId, BoardId, MeetingId, OrganizationId, PersonId } from '../domain/ids.js';
import { meeting } from '../domain/meeting.js';
import { membership } from '../domain/membership.js';
import { organization } from '../domain/organization.js';
import { person } from '../domain/person.js';
import { ItemDuration, Role } from '../domain/values.js';
import type { User } from './user.js';

export { currentUser, seeds, TIME_ZONE };

/** The business's. */
const TIME_ZONE = 'Europe/Berlin';

// The first records: made up but stable (a seeded random generator), with dates relative to today.

// A small seeded generator (mulberry32): the same seed, the same data.
function createRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

let random = createRandom(2026);

function pick<T>(values: readonly T[]): T {
  return values[Math.floor(random() * values.length)] as T;
}

function shuffled<T>(values: readonly T[]): T[] {
  const copy = [...values];

  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other] as T, copy[index] as T];
  }

  return copy;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

// A person and the name of their organization (`''`: none, an independent member).
const peopleSeeds: readonly (readonly [string, string])[] = [
  ['Helena Brandt', 'Brandt Holding'],
  ['Markus Weller', 'Company'],
  ['Sofia Lindqvist', 'Nordic Capital Partners'],
  ['Jonas Albrecht', 'Company'],
  ['Amira Haddad', 'Haddad & Partner Law'],
  ['Thomas Keller', 'Company'],
  ['Claire Dubois', ''],
  ['Viktor Horvath', 'Works Council'],
  ['Mei-Ling Chen', 'Company'],
  ['Daniel Fischer', 'Company'],
  ['Laura Moreno', ''],
  ['Peter Novak', 'Works Council'],
  ['Anna Schröder', 'Company'],
  ['Omar Farouk', 'Gulf Invest'],
  ['Katharina Wolf', 'Company'],
  ['Lukas Berger', 'Works Council'],
  ['Isabel Costa', ''],
  ['Felix Hartmann', 'Company'],
  ['Nadia Petrova', 'Works Council'],
  ['Ben Carter', 'Carter Advisory'],
  ['Julia Richter', 'Company'],
  ['Hannes Vogel', 'Works Council'],
  ['Lea Zimmermann', 'Company'],
  ['Martin Kovács', 'Works Council'],
  ['Sarah Klein', ''],
  ['Wei Zhang', 'Company'],
  ['Elena Popescu', 'Works Council'],
  ['Robert Stein', 'Stein Family Office'],
];

type OrganizationSeed = {
  name: string;
  description: string;
  street: string;
  zipCode: string;
  city: string;
  country: Country;
  website: string;
};

// The organizations of the people (by name), without the id. Not random: the random seed of the rest stays the same.
const organizationSeeds: readonly OrganizationSeed[] = [
  {
    name: 'Company',
    description: 'The company itself: its managers and employees.',
    street: 'Industriestraße 12',
    zipCode: '70565',
    city: 'Stuttgart',
    country: 'DE',
    website: 'https://www.company.example',
  },
  {
    name: 'Works Council',
    description: 'The elected representatives of the employees.',
    street: 'Industriestraße 12',
    zipCode: '70565',
    city: 'Stuttgart',
    country: 'DE',
    website: '',
  },
  {
    name: 'Brandt Holding',
    description: 'The main shareholder.',
    street: 'Königstraße 28',
    zipCode: '70173',
    city: 'Stuttgart',
    country: 'DE',
    website: 'https://www.brandt-holding.example',
  },
  {
    name: 'Nordic Capital Partners',
    description: 'A private equity investor, with a minority stake.',
    street: 'Strandvägen 7A',
    zipCode: '114 56',
    city: 'Stockholm',
    country: 'SE',
    website: 'https://www.nordic-capital.example',
  },
  {
    name: 'Haddad & Partner Law',
    description: 'A law firm, the legal advisor of the Supervisory Board.',
    street: 'Bockenheimer Landstraße 51',
    zipCode: '60325',
    city: 'Frankfurt am Main',
    country: 'DE',
    website: 'https://www.haddad-law.example',
  },
  {
    name: 'Gulf Invest',
    description: 'A sovereign wealth fund, a shareholder since the last capital increase.',
    street: '',
    zipCode: '',
    city: 'Dubai',
    country: 'AE',
    website: 'https://www.gulf-invest.example',
  },
  {
    name: 'Carter Advisory',
    description: '',
    street: '',
    zipCode: '',
    city: 'London',
    country: 'GB',
    website: '',
  },
  {
    name: 'Stein Family Office',
    description: 'The office of the founding family.',
    street: 'Bahnhofstrasse 45',
    zipCode: '8001',
    city: 'Zürich',
    country: 'CH',
    website: 'https://www.stein-family-office.example',
  },
];

type BoardSeed = {
  name: string;
  description: string;
  size: number;
  // One meeting every `every` months, from `from` to `to` months from now.
  every: number;
  from: number;
  to: number;
  kind: string;
  topics: readonly string[];
};

const boardSeeds: readonly BoardSeed[] = [
  {
    name: 'Supervisory Board',
    description: 'Oversees the Executive Board, appoints its members and approves the annual financial statements.',
    size: 9,
    every: 3,
    from: -15,
    to: 6,
    kind: 'Quarterly meeting',
    topics: [
      'Report of the Executive Board',
      'Annual financial statements',
      'Budget for the next year',
      'Report of the Audit Committee',
      'Report of the Remuneration Committee',
      'Strategy update',
      'Acquisition of a minority stake',
      'Appointment of the auditor',
      'Corporate governance statement',
      'Risk report',
      'Succession planning',
      'Investment in the new plant',
    ],
  },
  {
    name: 'Executive Board',
    description: 'Runs the company: strategy, operations, finance and the organization.',
    size: 5,
    every: 1,
    from: -9,
    to: 3,
    kind: 'Monthly meeting',
    topics: [
      'Monthly financial report',
      'Sales pipeline',
      'Hiring plan',
      'IT security incident review',
      'Price adjustment',
      'Product roadmap',
      'Office relocation',
      'Supplier contracts',
      'Customer satisfaction survey',
      'Liquidity planning',
      'Works agreement on mobile work',
      'Trade fair participation',
    ],
  },
  {
    name: 'Audit Committee',
    description: 'Prepares the audit of the annual financial statements and monitors the risk management.',
    size: 4,
    every: 2,
    from: -14,
    to: 6,
    kind: 'Committee meeting',
    topics: [
      'Audit plan',
      'Findings of the internal audit',
      'Quarterly report',
      'Independence of the auditor',
      'Compliance report',
      'Internal control system',
      'Tax audit',
      'Fees of the auditor',
    ],
  },
  {
    name: 'Remuneration Committee',
    description: 'Prepares the remuneration of the Executive Board and its targets.',
    size: 3,
    every: 4,
    from: -16,
    to: 8,
    kind: 'Committee meeting',
    topics: [
      'Targets of the Executive Board',
      'Achievement of the targets',
      'Remuneration report',
      'Pension commitments',
      'Review of the remuneration system',
    ],
  },
  {
    name: 'Sustainability Committee',
    description: 'Sets the sustainability targets and reviews the progress towards them.',
    size: 5,
    every: 3,
    from: -12,
    to: 6,
    kind: 'Committee meeting',
    topics: [
      'Carbon footprint',
      'Sustainability report',
      'Supply chain due diligence',
      'Energy efficiency program',
      'Diversity targets',
      'Green electricity contract',
      'Fleet electrification',
    ],
  },
  {
    name: 'Works Council',
    description: 'Represents the employees: working hours, health and safety, and the works agreements.',
    size: 7,
    every: 1,
    from: -7,
    to: 3,
    kind: 'Regular meeting',
    topics: [
      'Overtime regulation',
      'Health and safety report',
      'Company pension scheme',
      'Training budget',
      'Shift schedule',
      'Canteen',
      'Hiring of new employees',
      'Staff party',
    ],
  },
];

const locations = ['Board room, headquarters', 'Conference room 2.14', 'Video conference', 'Hotel am Park, Stuttgart'];

const times = [[9, 0], [10, 0], [14, 0], [15, 30]] as const;

const discussion = [
  'The members asked about the assumptions and the risks.',
  'The members discussed the proposal in detail.',
  'There were several questions, all of which were answered.',
  'The discussion focused on the timeline and the costs.',
  'The members welcomed the progress.',
];

type Item = {
  title: string;
  presenter: PersonId;
  duration: ValueOf<typeof ItemDuration>;
  description: string | undefined;
  minutes: string | undefined;
  decision: string | undefined;
};

type MeetingSeed = {
  id: MeetingId;
  board: BoardId;
  title: string;
  start: Temporal.PlainDateTime;
  location: string;
  status: { is: 'planned' } | { is: 'held'; minutes: 'draft' | 'approved' } | { is: 'cancelled'; reason: string };
};

// The members of a board by their places.
const roles = ['chair', 'viceChair', 'secretary', 'member'] as const;

/** Who uses the app: the first of the people. */
const currentUser: User = {
  id: PersonId.of('p1'),
  isAdmin: true,
  boards: [],
  chairedBoards: [],
};

const mediaTypes: Readonly<Record<string, string>> = {
  pdf: 'application/pdf',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

const textOrNone = (text: string) => (text === '' ? undefined : text);

/** The first records of every entity, made anew with each call but the same. */
function seeds(): readonly Seeds[] {
  // The generator starts again: the same data with each call.
  random = createRandom(2026);

  let nextId = 1;
  const id = (prefix: string) => `${prefix}${nextId++}`;
  const now = Temporal.Now.plainDateTimeISO(TIME_ZONE);

  // The organizations have ids of their own (`o1`, ...), so the ids of everything else do not change with them.
  const organizations = organizationSeeds.map((each, index) => ({
    id: OrganizationId.of(`o${index + 1}`),
    name: each.name,
    description: textOrNone(each.description),
    address: {
      street: textOrNone(each.street),
      zipCode: textOrNone(each.zipCode),
      city: each.city,
      country: each.country,
    },
    website: textOrNone(each.website),
  }));

  const people = peopleSeeds.map(([name, of]) => ({
    id: PersonId.of(id('p')),
    name,
    email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
    organization: organizations.find((candidate) => candidate.name === of)?.id,
  }));

  const boards: { id: BoardId; name: string; description: string }[] = [];
  const memberships: {
    id: string;
    board: BoardId;
    person: PersonId;
    role: ValueOf<typeof Role>;
    since: Temporal.PlainDate;
  }[] = [];
  const meetings: MeetingSeed[] = [];
  const items: (Item & { id: string; meeting: MeetingId; section: AgendaSectionId | undefined })[] = [];
  const sections: { id: AgendaSectionId; meeting: MeetingId; title: string }[] = [];
  const documents: { id: string; meeting: MeetingId; file: FileValue }[] = [];
  // The sections have ids of their own (`s1`, ...), too.
  let nextSection = 1;

  for (const of of boardSeeds) {
    const boardId = BoardId.of(id('b'));
    const members = shuffled(people).slice(0, of.size);

    boards.push({ id: boardId, name: of.name, description: of.description });
    members.forEach((member, index) => {
      memberships.push({
        id: id('ms'),
        board: boardId,
        person: member.id,
        role: roles[Math.min(index, 3)] ?? 'member',
        since: Temporal.PlainDate.from({
          year: now.year - 1 - Math.floor(random() * 6),
          month: 1 + Math.floor(random() * 12),
          day: 1,
        }),
      });
    });

    const [chair, , secretary] = members;
    const boardMeetings: MeetingSeed[] = [];

    for (let month = of.from; month <= of.to; month += of.every) {
      const [hour, minute] = pick(times);
      const day = now.toPlainDate().with({ day: 1 }).add({ months: month }).add({
        days: 7 + Math.floor(random() * 18),
      });
      // Not on a weekend.
      const start = day
        .add({ days: day.dayOfWeek === 6 ? -1 : day.dayOfWeek === 7 ? 1 : 0 })
        .toPlainDateTime({ hour, minute });
      const held = Temporal.PlainDateTime.compare(start, now) < 0;

      boardMeetings.push({
        id: MeetingId.of(id('m')),
        board: boardId,
        title: of.every === 3 && of.name === 'Supervisory Board'
          ? `${of.kind} Q${Math.ceil(start.month / 3)} ${start.year}`
          : `${of.kind} ${start.toPlainDate().toLocaleString('en-US', { month: 'long', year: 'numeric' })}`,
        start,
        location: pick(locations),
        status: !held
          ? { is: 'planned' }
          : random() < 0.08
          ? { is: 'cancelled', reason: 'There was no quorum.' }
          : { is: 'held', minutes: 'draft' },
      });
    }

    // The minutes of every held meeting are approved, except those of the latest one (approved at the next meeting).
    for (const each of boardMeetings.filter((candidate) => candidate.status.is === 'held').slice(0, -1)) {
      each.status = { is: 'held', minutes: 'approved' };
    }

    // Only the next planned meeting has its full agenda already; the later ones only the standard items.
    const next = boardMeetings.find((each) => each.status.is === 'planned');

    for (const each of boardMeetings) {
      const recorded = each.status.is === 'held';
      const topics = each.status.is === 'planned' && each !== next
        ? []
        : shuffled(of.topics).slice(0, 3 + Math.floor(random() * 4));

      const agenda: Item[] = [
        {
          title: 'Opening and adoption of the agenda',
          presenter: chair?.id ?? pick(members).id,
          duration: ItemDuration.of(5),
          description: 'Welcome, quorum, adoption of the agenda.',
          minutes: recorded
            ? `${chair?.name ?? 'The chair'} opened the meeting at ${
              each.start.toPlainTime().toString({ smallestUnit: 'minute' })
            } and welcomed the members. The quorum was established.`
            : undefined,
          decision: recorded ? 'The agenda was adopted without changes.' : undefined,
        },
        {
          title: 'Approval of the minutes of the last meeting',
          presenter: secretary?.id ?? pick(members).id,
          duration: ItemDuration.of(5),
          description: 'The minutes were sent with the invitation.',
          minutes: recorded ? 'There were no comments on the minutes.' : undefined,
          decision: recorded ? 'The minutes of the last meeting were approved.' : undefined,
        },
        ...topics.map((topic): Item => {
          const presenter = pick(members);
          const decision = pick([
            `The board approved the ${lowerFirst(topic)}.`,
            `The board took note of the ${lowerFirst(topic)}.`,
            `${presenter.name} will present a revised proposal at the next meeting.`,
            '',
          ]);

          return {
            title: topic,
            presenter: presenter.id,
            duration: ItemDuration.of(pick([10, 15, 20, 30, 45])),
            description: `${presenter.name} presents the ${
              lowerFirst(topic)
            }. The documents are in the meeting documents.`,
            minutes: recorded
              ? `${presenter.name} presented the ${lowerFirst(topic)}. ${pick(discussion)}`
              : undefined,
            decision: recorded ? textOrNone(decision) : undefined,
          };
        }),
        {
          title: 'Any other business',
          presenter: chair?.id ?? pick(members).id,
          duration: ItemDuration.of(10),
          description: undefined,
          minutes: recorded ? 'There was no other business. The chair closed the meeting.' : undefined,
          decision: undefined,
        },
      ];

      // Only an agenda with four topics or more has sections: "Introduction" (the opening and the minutes of the last
      // meeting), then the first half of the topics as reports, the rest as proposals. The others have none (flat).
      const half = Math.ceil(topics.length / 2);
      const parts = topics.length >= 4
        ? [
          { id: AgendaSectionId.of(`s${nextSection++}`), title: 'Introduction', from: 0, to: 2 },
          { id: AgendaSectionId.of(`s${nextSection++}`), title: 'Reports', from: 2, to: 2 + half },
          {
            id: AgendaSectionId.of(`s${nextSection++}`),
            title: 'Proposals for decision',
            from: 2 + half,
            to: 2 + topics.length,
          },
        ]
        : [];

      sections.push(...parts.map((part) => ({ id: part.id, meeting: each.id, title: part.title })));
      agenda.forEach((item, index) => {
        items.push({
          ...item,
          id: id('a'),
          meeting: each.id,
          section: parts.find((part) => index >= part.from && index < part.to)?.id,
        });
      });

      // The documents: the invitation always, the board pack and the presentations once the agenda is complete, and
      // the minutes once the meeting is held.
      const start = each.start.toZonedDateTime(TIME_ZONE).toInstant();
      const uploadedBefore = (days: number) =>
        start.subtract({ hours: days * 24 }).subtract({ milliseconds: Math.floor(random() * 3600_000) });
      const uploader = secretary?.id ?? currentUser.id;

      const add = (name: string, size: number, uploadedAt: Temporal.Instant, uploadedBy: string = uploader) => {
        const key = id('d');
        const type = mediaTypes[name.split('.').at(-1) ?? ''] ?? '';

        documents.push({
          id: key,
          meeting: each.id,
          file: { id: key, name, type, size, uploadedBy, uploadedAt },
        });
      };

      add('Invitation and agenda.pdf', 80_000 + Math.floor(random() * 60_000), uploadedBefore(14));

      if (topics.length > 0 && each.status.is !== 'cancelled') {
        add('Board pack.pdf', 2_000_000 + Math.floor(random() * 6_000_000), uploadedBefore(7));

        for (const topic of topics.slice(0, 2)) {
          add(
            `${topic}.pptx`,
            900_000 + Math.floor(random() * 4_000_000),
            uploadedBefore(3),
            pick(members).id,
          );
        }
      }

      if (recorded) {
        add(
          each.status.is === 'held' && each.status.minutes === 'approved' ? 'Minutes.pdf' : 'Minutes (draft).docx',
          40_000 + Math.floor(random() * 50_000),
          uploadedBefore(-5),
        );
      }
    }

    meetings.push(...boardMeetings);
  }

  return [
    seed(organization, organizations),
    seed(person, people),
    seed(board, boards),
    seed(membership, memberships),
    seed(meeting, meetings),
    seed(agendaSection, sections),
    seed(agendaItem, items),
    seed(document, documents),
  ];
}
