import type { ReactNode } from 'react';
import { Fragment } from 'react';

import { DescriptionList, DescriptionListItem, Heading } from 'picoui/react';

import type { PlacedGrid } from '../../record/placed-fields.js';
import type { ShownField } from '../../shared/view-kit.js';

export { RecordFields };

type RecordFieldsProps = { grid: PlacedGrid<ShownField<ReactNode>>; children?: ReactNode };

/** A record's fields as labels and values: its page's overview, a list's expanded row. The children: more entries. */
function RecordFields({ grid: { columns, sections }, children }: RecordFieldsProps) {
  return (
    <DescriptionList className="app-kit__record-fields" data-columns={columns}>
      {sections.map(({ key, heading, fields }) => (
        <Fragment key={key}>
          {heading !== undefined && (
            <DescriptionListItem className="app-kit__record-heading">
              <Heading level={3}>{heading}</Heading>
            </DescriptionListItem>
          )}
          {fields.map(({ item: { key, label, value }, place }) => (
            <DescriptionListItem key={key} label={label} data-place={place}>{value}</DescriptionListItem>
          ))}
        </Fragment>
      ))}
      {children}
    </DescriptionList>
  );
}
