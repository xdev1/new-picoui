import type { AppGroup } from 'app-api';
import { useState } from 'react';

import { ComboField, DialogForm, FormLayout, TextField } from 'picoui/react';

import type { StorageChanges, StorageSettings } from '../../infra/http/index.js';
import { accessOf, groupIdsOf, groupOptionsOf } from './access.js';

export { StorageForm };

type StorageFormProps = {
  /** Left out: a new one. */
  storage?: StorageSettings | undefined;
  groups: readonly AppGroup[];
  /** Tells whether something is changed, for who leaves the page. */
  onChange: (hasChanges: boolean) => void;
  save: (changes: StorageChanges) => Promise<void>;
};

/** A storage's name and who may do what in it, as the content of a form dialog. */
function StorageForm({ storage, groups, onChange, save }: StorageFormProps) {
  const [start] = useState(() => ({
    name: storage?.name ?? '',
    editors: groupIdsOf(storage?.access ?? {}, 'edit', groups),
    viewers: groupIdsOf(storage?.access ?? {}, 'view', groups),
  }));

  const [values, setValues] = useState(start);
  const [nameError, setNameError] = useState('');
  const options = groupOptionsOf(groups);

  const change = (changes: Partial<typeof values>) => {
    const next = { ...values, ...changes };

    setValues(next);
    onChange(isChanged(start, next));
  };

  const confirm = async () => {
    if (values.name.trim() === '') {
      setNameError('Please enter a name.');
      return { ok: false } as const;
    }

    try {
      await save({ name: values.name, access: accessOf(values) });
      return { ok: true } as const;
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) } as const;
    }
  };

  return (
    <DialogForm confirm={confirm} dirty={() => isChanged(start, values)}>
      <FormLayout>
        <TextField
          label="Name"
          value={values.name}
          error={nameError}
          maxLength={200}
          onChange={(name) => {
            setNameError('');
            change({ name });
          }}
          required
        />
        <ComboField
          label="May edit"
          description="Upload, create, rename, move and delete"
          placeholder="Nobody"
          options={options}
          values={values.editors}
          onChange={(editors) => change({ editors })}
          multiple
        />
        <ComboField
          label="May view"
          description="Only see and download; who may edit, may view too"
          placeholder="Nobody else"
          options={options}
          values={values.viewers}
          onChange={(viewers) => change({ viewers })}
          multiple
        />
      </FormLayout>
    </DialogForm>
  );
}

const isChanged = (start: object, values: object) => JSON.stringify(start) !== JSON.stringify(values);
