import type { FileValue, WriteResult } from 'domain-spec';
import type { ReactElement } from 'react';
import { useEffect, useRef } from 'react';

import type { FileItem, FileUploadElement, UploadParams } from 'picoui';
import { DialogForm, FileUpload, useToasts } from 'picoui/react';

import type { UploadFormProps } from './api.js';
import { useViewData, useViewTexts } from './data.js';

export { UploadForm };

/**
 * Several files at once in the content of a dialog, whose main button saves them one after the other: a record each. One
 * file of a record is a field of its form.
 *
 * ```tsx
 * dialogs.form({
 *   title: t('uploadDocuments'),
 *   content: <UploadForm label={t('documents')} save={(file) => data.create(document, { meeting, file })} />,
 * });
 * ```
 */
function UploadForm({ label, save }: UploadFormProps): ReactElement {
  const { data } = useViewData();
  const texts = useViewTexts();
  const toasts = useToasts();
  const element = useRef<FileUploadElement>(null);
  // What is uploaded and in no record yet.
  const staged = useRef(new Map<string, FileValue>());
  const items = useRef<readonly FileItem[]>([]);

  const latest = useRef(data);

  latest.current = data;

  // What no record took: files removed from the list again, or all of a canceled dialog.
  useEffect(() => () => {
    const given = [...staged.current.values()];

    staged.current.clear();

    if (given.length > 0) {
      latest.current.discard(given).catch((error: unknown) => console.error(error));
    }
  }, []);

  const upload = async ({ file, signal, onProgress }: UploadParams) => {
    const stored = await data.upload(file, { signal, onProgress });

    staged.current.set(stored.id, stored);

    return stored.id;
  };

  // After a failure only what is not saved yet.
  const saveAll = async (): Promise<WriteResult<unknown>> => {
    for (const { result = '' } of items.current) {
      const file = staged.current.get(result);

      if (file !== undefined) {
        const saved = await save(file);

        if (!saved.ok) {
          return saved;
        }

        staged.current.delete(result);
      }
    }

    return { ok: true, value: undefined };
  };

  const confirm = async () => {
    // None, or one that is not uploaded: the field says it.
    if (element.current?.reportValidity() !== true) {
      return { ok: false } as const;
    }

    try {
      const result = await saveAll();

      if (!result.ok) {
        return { ok: false, error: texts.error(result.error) } as const;
      }
    } catch (error) {
      console.error(error);

      return { ok: false, error: texts.kit('failed') } as const;
    }

    const [first, ...more] = items.current;

    toasts.success(texts.kit('uploaded', { count: more.length + 1, title: first?.file.name }));

    return { ok: true } as const;
  };

  return (
    <DialogForm confirm={confirm} dirty={() => items.current.length > 0}>
      <FileUpload
        ref={element}
        aria-label={label}
        multiple
        previews
        required
        upload={upload}
        onChange={(all) => {
          items.current = all;
        }}
      />
    </DialogForm>
  );
}
