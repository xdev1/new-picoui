import { localPage } from 'picoui/react';

import type { RecordId, ResourceData, ResourceRecord } from '../main/index.js';
import { ValidationError } from '../main/index.js';

export type { Customer, Order };
export { customerData, orderData, ordersOf };

type Customer = {
  id: string;
  name: string;
  email?: string;
  status: 'lead' | 'active' | 'lost';
  since?: string;
  newsletter: boolean;
  notes?: string;
  version: number;
};

type Order = {
  id: string;
  number: string;
  customerId: string;
  date: string;
  status: 'open' | 'shipped' | 'cancelled';
  total: number;
  version: number;
};

const companies = [
  'Acme',
  'Globex',
  'Initech',
  'Umbrella',
  'Stark',
  'Wayne',
  'Hooli',
  'Vehement',
  'Massive',
  'Soylent',
];
const kinds = ['Industries', 'Trading', 'Logistics'];
const statuses = ['active', 'active', 'lead', 'lost'] as const;

const day = (index: number): string => new Date(Date.UTC(2026, index % 12, 1 + index % 27)).toISOString().slice(0, 10);

const customers: Customer[] = Array.from({ length: 30 }, (_, index) => {
  const company = companies[index % companies.length]!;

  return {
    id: `c${index + 1}`,
    name: `${company} ${kinds[Math.floor(index / companies.length)]}`,
    email: `office@${company.toLowerCase()}.example`,
    status: statuses[index % statuses.length]!,
    since: day(index * 5),
    newsletter: index % 3 === 0,
    version: 1,
  };
});

const orders: Order[] = Array.from({ length: 80 }, (_, index) => ({
  id: `o${index + 1}`,
  number: `O-${1001 + index}`,
  customerId: `c${(index * 7) % 30 + 1}`,
  date: day(index * 11),
  status: index % 5 === 0 ? 'shipped' : index % 11 === 0 ? 'cancelled' : 'open',
  total: 100 + (index * 137) % 4900,
  version: 1,
}));

// As a server's answer takes.
const delay = () => new Promise((resolve) => setTimeout(resolve, 200));

// A server's calls over a list in memory.
function memory<T extends ResourceRecord>(
  rows: T[],
  search: readonly (keyof T & string)[],
  prefix: string,
  check: (record: T) => void,
): ResourceData<T> {
  let next = rows.length;

  const find = (id: RecordId) => rows.findIndex((row) => row.id === id);

  return {
    list: async (query) => {
      await delay();

      return localPage(rows, query, { search });
    },
    get: async (id) => {
      await delay();

      return rows[find(id)];
    },
    getMany: async (ids) => {
      await delay();

      return rows.filter((row) => ids.includes(row.id));
    },
    create: async (values) => {
      await delay();

      const record = { ...values, id: `${prefix}${++next}`, version: 1 } as unknown as T;

      check(record);
      rows.unshift(record);

      return record;
    },
    update: async (id, changes, { version }) => {
      await delay();

      const index = find(id);
      const before = rows[index]!;

      if (before.version !== version) {
        throw new ValidationError({}, 'Someone else changed this record. Open it again.');
      }

      // An emptied field comes as `null`: the record does not have it.
      const record = Object.fromEntries(
        Object.entries({ ...before, ...changes, version: Number(version) + 1 }).filter(([, value]) => value !== null),
      ) as unknown as T;

      check(record);
      rows[index] = record;

      return record;
    },
    remove: async (ids) => {
      await delay();
      ids.forEach((id) => rows.splice(find(id), 1));
    },
  };
}

const customerData = memory(customers, ['name', 'email'], 'c', (record) => {
  if (customers.some((other) => other.id !== record.id && other.name === record.name)) {
    throw new ValidationError({ name: 'There is a customer with this name already.' });
  }
});

const orderData = memory(orders, ['number'], 'o', () => {});

const ordersOf = (customer: Customer): number => orders.filter((order) => order.customerId === customer.id).length;
