import { z } from 'zod';

import { Badge, FormSection } from 'picoui/react';

import { resource } from '../main/index.js';
import type { Order } from './data.js';
import { customerData, orderData, ordersOf } from './data.js';
import { customerIcon, orderIcon } from './icons.js';

export { customers, orders };

const statusLabels = { lead: 'Lead', active: 'Active', lost: 'Lost' };

const customers = resource({
  name: 'customers',
  singular: 'customer',
  subtitle: 'Companies you sell to, and those you want to',
  icon: customerIcon,
  schema: z.object({
    name: z.string().min(1),
    email: z.email().optional(),
    status: z.enum(['lead', 'active', 'lost']),
    since: z.iso.date().optional(),
    newsletter: z.boolean(),
    notes: z.string().optional(),
  }),
  data: customerData,
  title: (customer) => customer.name,
  fields: {
    status: {
      options: statusLabels,
      cell: (customer) => (
        <Badge tone={customer.status === 'active' ? 'success' : customer.status === 'lead' ? 'info' : 'neutral'}>
          {statusLabels[customer.status]}
        </Badge>
      ),
    },
    since: { label: 'Customer since' },
    notes: { multiline: true },
  },
  columns: ['name', 'status', 'since', 'email'],
  related: ['orders'],
  form: (field) => (
    <>
      <FormSection heading="Company">
        <field.name />
        <field.status />
        <field.since />
      </FormSection>
      <FormSection heading="Contact">
        <field.email />
        <field.notes />
        <field.newsletter />
      </FormSection>
    </>
  ),
  // Not while it has orders.
  can: { remove: (customer) => ordersOf(customer) === 0 },
});

// Changes the status of orders, each with its version.
const setStatus = (status: Order['status']) => (records: readonly Order[]) =>
  Promise.all(records.map((order) => orderData.update?.(order.id, { status }, { version: order.version })));

const orders = resource({
  name: 'orders',
  singular: 'order',
  subtitle: 'What your customers have ordered',
  icon: orderIcon,
  schema: z.object({
    number: z.string().min(1),
    customerId: z.string().min(1),
    date: z.iso.date(),
    status: z.enum(['open', 'shipped', 'cancelled']),
    total: z.number().min(0),
  }),
  data: orderData,
  title: (order) => order.number,
  fields: {
    customerId: { label: 'Customer', reference: customers },
    status: { options: { open: 'Open', shipped: 'Shipped', cancelled: 'Cancelled' } },
  },
  columns: ['number', 'customerId', 'date', 'status'],
  can: {
    update: (order) => order.status === 'open',
    remove: (order) => order.status !== 'shipped',
  },
  actions: {
    ship: { label: 'Mark as shipped', visible: (order) => order.status === 'open', run: setStatus('shipped') },
    cancel: {
      label: 'Cancel order',
      confirm: 'Cancel this order?',
      danger: true,
      visible: (order) => order.status === 'open',
      run: setStatus('cancelled'),
    },
  },
});
