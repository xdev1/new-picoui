import type { VElement } from 'picoui/internal';
import { createRegistry, h } from 'picoui/internal';

import type { PlacedGrid } from '../../record/placed-fields.js';
import type { ValueContent } from '../../record/value-content.js';
import { ValueElement } from '../../record/value-element.js';
import type { ShownField } from '../../shared/view-kit.js';
import type { Shown } from '../shared/content.js';
import { childOf } from '../shared/content.js';
import { tags } from '../shared/elements.js';

export { showFields, showValue };

const valueTag = createRegistry('app-kit-value', () => class extends ValueElement {});

/** A value's content: a plain text as it is, parts by the element of the values. */
const showValue = (content: ValueContent): Shown =>
  typeof content === 'string' ? content : h(valueTag(), { parts: content });

/** A record's fields as labels and values: its page's overview, a list's expanded row. `more`: a further entry. */
const showFields = ({ columns, sections }: PlacedGrid<ShownField<Shown>>, more?: VElement): VElement =>
  h(
    tags.descriptionList(),
    { class: 'app-kit__record-fields', 'data-columns': columns },
    ...sections.flatMap(({ key, heading, fields }) => [
      heading !== undefined && h(
        tags.descriptionListItem(),
        { key: `section:${key}`, class: 'app-kit__record-heading' },
        h(tags.heading(), { level: 3 }, heading),
      ),
      ...fields.map(({ item: { key, label, value }, place }) =>
        h(tags.descriptionListItem(), { key, label, 'data-place': place }, childOf(value))
      ),
    ]),
    more,
  );
