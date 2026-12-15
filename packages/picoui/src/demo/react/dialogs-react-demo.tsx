import { useState } from 'react';

import type { DialogFormResult, DialogOptOutStore } from '../../main/react/index.js';
import {
  AppRoot,
  Button,
  Checkbox,
  DialogForm,
  EmailField,
  FormLayout,
  TextField,
  useDialogs,
} from '../../main/react/index.js';
import { reactRootElement } from './react-root-element.js';

export { DialogsReactDemo };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// The opted-out answers: an app keeps them with the user's settings.
const KEPT = new Map<string, string>();

const OPT_OUT_STORE: DialogOptOutStore = {
  get: (key) => KEPT.get(key),
  set: (key, action) => void KEPT.set(key, action),
  remove: (key) => void KEPT.delete(key),
};

// The fields of the demo's forms: this package's React components, in a form layout.
function PersonFields() {
  return (
    <FormLayout>
      <TextField name="name" label="Name" required />
      <EmailField name="email" label="Email" required />
      <Checkbox name="newsletter" label="Newsletter" />
    </FormLayout>
  );
}

type TeamFormProps = {
  save: (name: string) => Promise<void>;
};

// A form that confirms its dialog itself: its state and its errors are its own (an app: its form engine's hook).
function TeamForm({ save }: TeamFormProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const confirm = async (): Promise<DialogFormResult> => {
    if (name.trim().length < 3) {
      setError('At least three characters, please.');

      return { ok: false };
    }

    try {
      await save(name.trim());

      return { ok: true };
    } catch (reason) {
      return { ok: false, error: String(reason) };
    }
  };

  return (
    <DialogForm confirm={confirm} dirty={() => name !== ''}>
      <FormLayout>
        <TextField
          name="name"
          label="Team"
          description={'At least three characters; "taken" is refused.'}
          required
          value={name}
          error={error}
          onChange={(value) => {
            setName(value);
            setError('');
          }}
        />
      </FormLayout>
    </DialogForm>
  );
}

function Dialogs() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('Nothing answered yet');

  const show = (value: unknown): void => setResult(JSON.stringify(value));

  const actions = {
    info: async () => show(await dialogs.info({ content: 'The report is ready.' })),
    success: async () => show(await dialogs.success({ title: 'Saved', content: 'Your changes were saved.' })),
    warn: async () =>
      show(
        await dialogs.warn({
          content: (
            <>
              Three files were <strong>skipped</strong>.
            </>
          ),
        }),
      ),
    error: async () =>
      show(
        await dialogs.error({
          content: 'The server could not be reached.',
          details: <pre>{'GET /api/report 503\nService Unavailable\nRetry-After: 30'}</pre>,
        }),
      ),
    confirm: async () => show(await dialogs.confirm({ content: 'Send the invitation now?' })),
    delete: async () =>
      show(
        await dialogs.confirm({
          critical: true,
          title: 'Delete project',
          content: (
            <>
              The project <strong>Apollo</strong> and its 12 files are deleted for good.
            </>
          ),
          buttons: { confirm: 'Delete' },
        }),
      ),
    decide: async () =>
      show(
        await dialogs.decide({
          content: 'Save your changes before closing?',
          buttons: { later: { text: 'Ask later', variant: 'link' } },
        }),
      ),
    optOut: async () => show(await dialogs.confirm({ content: 'Archive this message?', optOutKey: 'demo-archive' })),
    optIn: async () => {
      await dialogs.optIn('demo-archive');
      show('The question is asked again.');
    },
    prompt: async () =>
      show(
        await dialogs.prompt({
          title: 'Rename file',
          label: 'Name',
          value: 'report.pdf',
          required: true,
          buttons: { confirm: 'Rename' },
        }),
      ),
    form: async () => {
      const answer = await dialogs.form({ title: 'New person', content: <PersonFields />, maximizable: true });

      show(answer.canceled ? answer : { ...answer, data: answer.data.toRecord() });
    },
    save: async () => {
      const handle = dialogs.form({ title: 'New person', content: <PersonFields />, buttons: { confirm: 'Save' } });

      // Each submit comes here: a made-up server refuses "taken".
      for await (const attempt of handle) {
        await wait(700);

        if (attempt.data.string('name', '').toLowerCase() === 'taken') {
          attempt.reject('This name is taken. (Any name but "taken" is saved.)');
        } else {
          attempt.accept();
        }
      }

      show(await handle);
    },
    another: async () => {
      const saved: string[] = [];
      const handle = dialogs.form({ title: 'New person', content: <PersonFields />, createAnother: true });

      for await (const attempt of handle) {
        saved.push(attempt.data.string('name', ''));
        attempt.accept();
      }

      await handle;
      show({ saved });
    },
    own: async () => {
      const saved: string[] = [];

      const answer = await dialogs.form({
        title: 'New team',
        content: (
          <TeamForm
            save={async (name) => {
              await wait(700);

              if (name.toLowerCase() === 'taken') {
                throw 'This name is taken.';
              }

              saved.push(name);
            }}
          />
        ),
        buttons: { confirm: 'Save' },
      });

      show(answer.canceled ? answer : { ...answer, data: undefined, saved });
    },
    drawer: async () => {
      const answer = await dialogs.form({ title: 'Edit person', content: <PersonFields />, surface: 'drawer' });

      show(answer.canceled ? answer : { ...answer, data: answer.data.toRecord() });
    },
    progress: async () => {
      using progress = dialogs.progress({ title: 'Exporting', content: 'Please wait…', value: 0, cancelable: true });

      for (let step = 1; step <= 10 && !progress.signal.aborted; step++) {
        await wait(300);
        progress.update({ value: step / 10, status: `${step * 10} %` });
      }

      show(progress.signal.aborted ? 'Canceled' : 'Exported');
    },
    scope: async () => {
      // One modal surface from the question to the result: the backdrop stays.
      using scope = dialogs.scope();
      const answer = await scope.confirm({ content: 'Start the import?', buttons: { confirm: 'Import' } });

      if (answer.canceled) {
        show(answer);

        return;
      }

      await wait(1200);
      show(
        await scope.success({
          content: (
            <>
              <strong>248</strong> rows were imported.
            </>
          ),
        }),
      );
    },
    scopeWait: async () => {
      // A scope before its first dialog: the page is blocked at once, a spinner shows while the work takes long.
      using scope = dialogs.scope();

      await wait(1500);

      const answer = await scope.confirm({ content: '3 of the 248 rows have no email. Import them anyway?' });

      // The work after the answer, still in the scope: the spinner again.
      if (!answer.canceled) {
        await wait(1000);
      }

      show(answer);
    },
  };

  const button = (action: keyof typeof actions, label: string, subtle = false) => (
    <Button
      type="button"
      variant={subtle ? 'subtle' : 'secondary'}
      onClick={() => void actions[action]()}
    >
      {label}
    </Button>
  );

  return (
    <>
      <p className="ui-note">
        <code>useDialogs()</code>: the dialogs of the{' '}
        <code>AppRoot</code>, every one a promise of its answer. Its content is anything React renders: a text with
        markup, a form of this package's React fields.
      </p>
      <div className="ui-stack">
        <h3 className="ui-demo__heading">Messages</h3>
        <div className="ui-toolbar">
          {button('info', 'Info')}
          {button('success', 'Success')}
          {button('warn', 'Warning')}
          {button('error', 'Error with details')}
        </div>
        <h3 className="ui-demo__heading">Questions</h3>
        <div className="ui-toolbar">
          {button('confirm', 'Confirm')}
          {button('delete', 'Critical confirm')}
          {button('decide', 'Decide')}
          {button('optOut', 'Don\'t ask again')}
          {button('optIn', 'Ask again', true)}
        </div>
        <h3 className="ui-demo__heading">Forms</h3>
        <div className="ui-toolbar">
          {button('prompt', 'Prompt')}
          {button('form', 'Form')}
          {button('save', 'Form with a save that may fail')}
          {button('another', 'Create another')}
          {button('drawer', 'Form in a drawer')}
          {button('own', 'A form that confirms itself')}
        </div>
        <h3 className="ui-demo__heading">Progress and scopes</h3>
        <div className="ui-toolbar">
          {button('progress', 'Progress')}
          {button('scope', 'Confirm, work, done')}
          {button('scopeWait', 'Work, then ask')}
        </div>
      </div>
      <output className="ui-result">{result}</output>
    </>
  );
}

// The React side of the page "Dialogs": the same dialogs as the Vanilla side, of an `AppRoot` without an adapter and
// a theme (the page's provider's).
const DialogsReactDemo = reactRootElement(() => (
  <AppRoot dialogs={{ optOutStore: OPT_OUT_STORE }}>
    <Dialogs />
  </AppRoot>
));
