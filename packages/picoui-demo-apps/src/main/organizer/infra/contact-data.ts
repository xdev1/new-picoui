import type { AddressBook, Contact } from '../domain/contacts.js';

export { addressBooks, contacts };

// The made-up address books and their contacts.

const addressBooks: readonly AddressBook[] = [
  { id: 'personal', name: 'Personal' },
  { id: 'work', name: 'Work' },
  { id: 'collected', name: 'Collected addresses' },
];

type ContactDetails = Partial<Omit<Contact, 'id' | 'book' | 'firstName' | 'lastName' | 'emails'>>;

const contact = (book: string, name: string, email: string, details: ContactDetails = {}): Contact => {
  const [firstName = '', lastName = ''] = name.split(' ');

  return {
    id: name.toLowerCase().replace(' ', '-'),
    book,
    firstName,
    lastName,
    emails: [{ label: book === 'work' ? 'Work' : 'Private', value: email }],
    phones: [],
    ...details,
  };
};

const contacts: readonly Contact[] = [
  contact('work', 'Anna Berger', 'anna.berger@example.com', {
    company: 'Example Ltd.',
    role: 'Head of product',
    phones: [
      { label: 'Work', value: '+49 30 5550 101' },
      { label: 'Mobile', value: '+49 170 5550 102' },
    ],
    address: ['Example Street 12', '10115 Berlin', 'Germany'],
    birthday: '1986-05-09',
    note: 'Best reached in the morning.',
  }),
  contact('work', 'David Kim', 'david.kim@example.com', {
    company: 'Example Ltd.',
    role: 'Designer',
    phones: [{ label: 'Work', value: '+49 30 5550 117' }],
  }),
  contact('work', 'Laura Novak', 'laura.novak@example.com', {
    company: 'Example Ltd.',
    role: 'Finance',
    phones: [{ label: 'Work', value: '+49 30 5550 124' }],
  }),
  contact('work', 'Marco Rossi', 'marco.rossi@example.org', {
    company: 'Rossi Trade Fairs',
    role: 'Account manager',
    phones: [{ label: 'Work', value: '+39 02 5550 140' }],
    address: ['Via Esempio 4', '20121 Milan', 'Italy'],
  }),
  contact('work', 'Sofia Lind', 'sofia.lind@example.org', {
    company: 'Lind Consulting',
    role: 'Consultant',
    phones: [{ label: 'Mobile', value: '+46 70 5550 155' }],
  }),
  contact('personal', 'Clara Hoffmann', 'clara@example.net', {
    phones: [{ label: 'Mobile', value: '+49 171 5550 161' }],
    address: ['Garden Lane 3', '14467 Potsdam', 'Germany'],
    birthday: '1990-12-26',
    note: 'Likes books and plants.',
  }),
  contact('personal', 'Tom Hansen', 'tom@example.net', {
    phones: [
      { label: 'Mobile', value: '+49 172 5550 163' },
      { label: 'Home', value: '+49 30 5550 164' },
    ],
    birthday: '1987-08-21',
  }),
  contact('personal', 'Emma Fischer', 'emma@example.net', {
    phones: [{ label: 'Mobile', value: '+49 173 5550 167' }],
    birthday: '1992-01-08',
  }),
  contact('personal', 'Ben Fischer', 'ben@example.net', {
    phones: [{ label: 'Mobile', value: '+49 173 5550 168' }],
    birthday: '1989-12-14',
  }),
  contact('personal', 'Julia Weber', 'practice@example.net', {
    company: 'Dental practice Weber',
    role: 'Dentist',
    phones: [{ label: 'Work', value: '+49 30 5550 180' }],
    address: ['Main Street 12', '10117 Berlin', 'Germany'],
  }),
  contact('collected', 'Nora Olsen', 'nora.olsen@example.org'),
  contact('collected', 'Peter Schmidt', 'peter.schmidt@example.org', { company: 'Schmidt Printing' }),
];
