import type { ReactNode } from 'react';

import { DescriptionList, DescriptionListItem } from 'picoui/react';

import type { ShownField } from '../../shared/view-kit.js';

export { RecordFields };

type RecordFieldsProps = { fields: readonly ShownField<ReactNode>[] };

/** A record's fields as labels and values: its page's overview, a list's expanded row. */
function RecordFields({ fields }: RecordFieldsProps) {
  return (
    <DescriptionList className="app-kit__record-fields">
      {fields.map(({ key, label, value }) => <DescriptionListItem key={key} label={label}>{value}
      </DescriptionListItem>)}
    </DescriptionList>
  );
}
