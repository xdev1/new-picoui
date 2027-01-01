import type { AppHost } from 'app-api';
import { useSyncExternalStore } from 'react';

import type { I18nAdapter } from 'picoui';
import {
  AppFrame,
  AppRoot,
  Button,
  Cluster,
  ListDetail,
  Stack,
  StatusView,
  TextareaField,
  TextField,
  useDialogs,
} from 'picoui/react';

import type { Translate } from './i18n.js';
import { translateIn } from './i18n.js';
import type { Note } from './note.js';
import { MAX_TEXT_LENGTH, MAX_TITLE_LENGTH } from './note.js';
import type { NoteStore } from './note-store.js';
import type { NotesRouter } from './router.js';

export { NotesApp };

type NotesAppProps = {
  host: AppHost;
  i18n: I18nAdapter;
  store: NoteStore;
  router: NotesRouter;
  load: () => void;
};

function NotesApp({ host, i18n, store, router, load }: NotesAppProps) {
  const theme = useSyncExternalStore(host.onChange, () => host.theme);
  const locale = useSyncExternalStore(host.onChange, () => host.locale);
  const { status, notes, isUnsaved } = useSyncExternalStore(store.subscribe, store.getState);
  const path = useSyncExternalStore(router.subscribe, router.getPath);

  const mayWrite = host.may('create');
  const t = translateIn(locale);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const note = notes.find(({ id }) => id === path);

  const items = notes.map(({ id, title, text, createdAt }) => ({
    id,
    label: title || t('noTitle'),
    description: text,
    detail: date.format(new Date(createdAt)),
  }));

  return (
    <AppRoot i18n={i18n} theme={theme}>
      <AppFrame
        heading={t('notes')}
        hideBreadcrumb
        endContent={
          <>
            {isUnsaved && (
              <Button size="small" variant="link" danger onClick={() => store.save()}>{t('notSaved')}</Button>
            )}
            {mayWrite && (
              <Button
                size="small"
                variant="primary"
                disabled={status !== 'ready'}
                onClick={() => router.go(store.create('').id)}
              >
                {t('newNote')}
              </Button>
            )}
          </>
        }
      >
        {status === 'loading' && <StatusView heading={t('loading')} />}
        {status === 'failed' && (
          <StatusView
            kind="error"
            heading={t('loadFailed')}
            message={t('loadFailedMessage')}
            actionLabel={t('retry')}
            onAction={load}
          />
        )}
        {status === 'ready' && (
          <ListDetail
            items={items}
            label={t('notes')}
            selected={path}
            onSelect={(id) => router.go(id)}
            emptyContent={
              <StatusView kind="empty" heading={t('notes')} message={t(mayWrite ? 'choose' : 'chooseReadOnly')} />
            }
          >
            {note === undefined
              ? <StatusView kind="not-found" heading={t('notFound')} message={t('notFoundMessage')} />
              : <NoteForm key={note.id} note={note} readOnly={!mayWrite} store={store} router={router} t={t} />}
          </ListDetail>
        )}
      </AppFrame>
    </AppRoot>
  );
}

type NoteFormProps = {
  note: Note;
  readOnly: boolean;
  store: NoteStore;
  router: NotesRouter;
  t: Translate;
};

function NoteForm({ note, readOnly, store, router, t }: NoteFormProps) {
  const dialogs = useDialogs();

  const deleteNote = async () => {
    const answer = await dialogs.confirm({
      critical: true,
      content: t('deleteQuestion', { title: note.title || t('noTitle') }),
      buttons: { confirm: t('delete') },
    });

    if (!answer.canceled) {
      store.delete(note.id);
      router.replace('');
    }
  };

  return (
    <Stack>
      <TextField
        label={t('title')}
        maxLength={MAX_TITLE_LENGTH}
        readOnly={readOnly}
        value={note.title}
        onChange={(title) => store.update(note.id, { title })}
      />

      <TextareaField
        label={t('text')}
        rows={8}
        maxLength={MAX_TEXT_LENGTH}
        readOnly={readOnly}
        value={note.text}
        onChange={(text) => store.update(note.id, { text })}
      />

      {!readOnly && (
        <Cluster>
          <Button danger onClick={() => void deleteNote()}>{t('delete')}</Button>
        </Cluster>
      )}
    </Stack>
  );
}
