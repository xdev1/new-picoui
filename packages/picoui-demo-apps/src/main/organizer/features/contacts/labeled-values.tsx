import { Button, EmailField, FormSection, SelectField, TextField } from 'picoui/react';

import type { LabeledValue } from '../../domain/contacts.js';
import { appIcons } from '../../shared/icons.js';

export { LabeledValues };

type LabeledValuesProps = {
  /** What the values are: "Email", "Phone". */
  heading: string;
  /** What a value may be for ("Work", "Private"); a new one is for the first. */
  labels: readonly string[];
  values: readonly LabeledValue[];
  /** The values are email addresses. */
  email?: boolean;
  onChange: (values: readonly LabeledValue[]) => void;
};

// Several values of a kind in a contact's dialog (its addresses, its numbers), each with what it is for: a row
// each, to add and to remove.
function LabeledValues({ heading, labels, values, email = false, onChange }: LabeledValuesProps) {
  const Field = email ? EmailField : TextField;
  const set = (index: number, changed: Partial<LabeledValue>) =>
    onChange(values.map((each, at) => (at === index ? { ...each, ...changed } : each)));

  return (
    <FormSection
      heading={heading}
      actions={
        <Button
          type="button"
          variant="subtle"
          size="small"
          onClick={() => onChange([...values, { label: labels[0] ?? '', value: '' }])}
        >
          {appIcons.plus} Add
        </Button>
      }
    >
      {values.map(({ label, value }, index) => (
        <div key={index} className="organizer__value-row">
          <SelectField
            className="organizer__choice organizer__unlabeled"
            label={`${heading} ${index + 1}: what it is for`}
            // Also one that the list does not have: a contact may come with its own.
            options={[...new Set([...labels, label])].map((each) => ({ value: each, label: each }))}
            required
            value={label}
            onChange={([chosen = label]) => set(index, { label: chosen })}
          />
          <Field
            className="organizer__unlabeled"
            label={`${heading} ${index + 1}`}
            value={value}
            onChange={(typed) => set(index, { value: typed })}
          />
          <Button
            type="button"
            variant="subtle"
            aria-label={`Remove ${heading.toLowerCase()} ${index + 1}`}
            onClick={() => onChange(values.filter((_each, at) => at !== index))}
          >
            {appIcons.trash}
          </Button>
        </div>
      ))}
    </FormSection>
  );
}
