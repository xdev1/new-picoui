import type { ReactElement } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import type { FileUploadElement, TextFieldElement } from '../../main/index.js';
import type { DialogsController } from '../../main/react/index.js';
import { AppRoot, DialogForm, FileUpload, TextField, useDialogs, useFormValidation } from '../../main/react/index.js';
import { click, form, openDialog } from '../components/dialogs/helpers.js';

const schema = z.object({
  name: z.string().min(2, 'At least 2 characters.'),
  city: z.string(),
  files: z.array(z.string()).min(1, 'Please add a file.'),
});

let root: Root | null = null;

afterEach(() => {
  root?.unmount();
  root = null;
  document.body.replaceChildren();
});

function show(content: ReactElement): void {
  const host = document.createElement('div');

  document.body.append(host);
  root = createRoot(host);
  root.render(<AppRoot>{content}</AppRoot>);
}

type SignUpProps = {
  onSubmit: (values: z.output<typeof schema>) => void;
};

function SignUp({ onSubmit }: SignUpProps) {
  const [form, field] = useFormValidation(schema, { initial: { name: 'Jane' }, onSubmit });

  return (
    <form {...form.props}>
      <TextField className="name" bind={field.name} label="Name" />
      <TextField className="city" bind={field.city} label="City" />
      <FileUpload className="files" bind={field.files} label="Files" upload={async () => 'id-1'} />
      <button type="submit">Save</button>
    </form>
  );
}

const byClass = <E extends Element>(name: string) =>
  vi.waitFor(() => {
    const found = document.querySelector<E>(`.${name}`);

    expect(found).not.toBeNull();

    return found!;
  });

describe('useFormValidation', () => {
  it('focuses the first invalid field on a submit; the file upload\'s message from the schema', async () => {
    const onSubmit = vi.fn();

    show(<SignUp onSubmit={onSubmit} />);

    const city = await byClass<TextFieldElement>('city');
    const files = await byClass<FileUploadElement>('files');

    document.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();

    await vi.waitFor(() => expect(city.matches(':focus-within')).toBe(true));
    expect(city.error).toBe('Please fill in this field.');
    expect(files.error).toBe('Please add a file.');
    expect(files.validity.valid).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('confirms a form dialog through DialogForm', async () => {
    const into: { dialogs?: DialogsController } = {};
    const saved = vi.fn();

    function Grab() {
      into.dialogs = useDialogs();

      return null;
    }

    function NameForm() {
      const [form, field] = useFormValidation(z.object({ name: z.string().min(2, 'At least 2 characters.') }), {
        onSubmit: ({ name }) => saved(name),
      });

      return (
        <DialogForm confirm={form.requestSubmit} dirty={form.isDirty}>
          <TextField className="name" bind={field.name} label="Name" />
        </DialogForm>
      );
    }

    show(<Grab />);
    await vi.waitFor(() => expect(into.dialogs).toBeDefined());

    const handle = into.dialogs!.form({ title: 'New board', content: <NameForm /> });

    await openDialog();
    await vi.waitFor(() => expect(form()!.noValidate).toBe(true));

    const name = await byClass<TextFieldElement>('name');

    await click('OK');
    await vi.waitFor(() => expect(name.error).toBe('Please fill in this field.'));
    await vi.waitFor(() => expect(name.matches(':focus-within')).toBe(true));
    expect(saved).not.toHaveBeenCalled();

    const input = name.shadowRoot!.querySelector('input')!;

    input.value = 'Board';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
    await vi.waitFor(() => expect(name.error).toBe(''));
    await click('OK');

    await vi.waitFor(() => expect(saved).toHaveBeenCalledWith('Board'));
    expect((await handle).canceled).toBe(false);
  });
});
