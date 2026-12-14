import { useEffect, useState } from 'react';

import type { TextFieldElement } from '../../../../../../main/index.js';
import { DialogForm, TextField } from '../../../../../../main/react/index.js';

export { NameForm };

type NameFormProps = {
  label: string;
  initial?: string;
  file?: boolean;
  save: (name: string) => Promise<void>;
};

// The name of a new folder, or the new name of a folder or a file, as the content of a form dialog. "OK" saves it
// (`save`, which may refuse it: its message shows at the field, and the dialog stays open). For a file, the name
// without its extension is selected first, like in a file manager: typing replaces the name and keeps the type.
function NameForm({ label, initial = '', file = false, save }: NameFormProps) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState('');
  // The field's element, as state: the wrapper gives it after its first render.
  const [element, setElement] = useState<TextFieldElement | null>(null);

  // When the dialog focuses the field (or has done so already): select the name, a file's without its extension. A
  // frame later: the browser selects the whole text of an input that gets the focus through its host.
  useEffect(() => {
    const dot = file ? initial.lastIndexOf('.') : -1;

    const select = () => requestAnimationFrame(() => element?.setSelectionRange(0, dot > 0 ? dot : initial.length));

    if (element?.matches(':focus-within') === true) {
      select();
      return;
    }

    element?.addEventListener('focusin', select, { once: true });

    return () => element?.removeEventListener('focusin', select);
  }, [element, file, initial]);

  // The message shows while the field has the focus (the theme's overlay), and the field is not invalid yet when the
  // dialog looks for one: the form puts the focus there itself.
  const refuse = (message: string) => {
    setError(message);
    element?.focus();
  };

  return (
    <DialogForm
      confirm={async () => {
        if (name.trim() === '') {
          refuse('Please enter a name.');
          return { ok: false };
        }

        try {
          await save(name);
          return { ok: true };
        } catch (cause) {
          refuse(cause instanceof Error ? cause.message : String(cause));
          return { ok: false };
        }
      }}
    >
      <TextField
        ref={setElement}
        name="name"
        label={label}
        value={name}
        error={error}
        onChange={(value) => {
          setName(value);
          setError('');
        }}
      />
    </DialogForm>
  );
}
