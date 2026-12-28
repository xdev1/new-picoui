import {
  belongsTo,
  choice,
  defineDomain,
  entity,
  fields,
  files,
  list,
  number,
  onlyIf,
  text,
} from '../../main/index.js';

export { domain, order, product };

// An order with everything a form may have besides single fields.

const product = entity('product', { fields: { name: text({ required: true }) }, title: 'name' });

const order = entity('order', {
  fields: {
    title: text({ required: true }),
    note: text(),
    status: choice(['open', 'cancelled'], { default: 'open' }),
    reason: onlyIf((values) => values['status'] === 'cancelled', text({ required: true })),
    lines: list(
      fields({
        product: belongsTo(() => product, { required: true }),
        quantity: number({ required: true, min: 1, default: 1 }),
      }),
      { min: 1, max: 3 },
    ),
    papers: files({ max: 2 }),
  },
  title: 'title',
});

const domain = defineDomain({ entities: [product, order] });
