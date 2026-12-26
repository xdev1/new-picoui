import { useState } from 'react';

import type { FieldOption } from 'picoui/react';
import { SelectField } from 'picoui/react';

export { Choice };

type ChoiceProps = {
  label: string;
  options: readonly FieldOption[];
  /** The value at the start. */
  start: string;
  disabled?: boolean;
};

// A select that keeps the user's choice itself: the settings are not saved anywhere. It always has a value, so it
// is required (no clear button), without the mark.
function Choice({ label, options, start, disabled = false }: ChoiceProps) {
  const [value, setValue] = useState(start);

  return (
    <SelectField
      className="organizer__choice"
      label={label}
      options={options}
      required
      disabled={disabled}
      value={value}
      onChange={([chosen = start]) => setValue(chosen)}
    />
  );
}
