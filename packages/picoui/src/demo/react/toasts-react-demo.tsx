import { useEffect, useState } from 'react';

import type { ToastAppearance, ToastPlacement, ToastType } from '../../main/react/index.js';
import { AppRoot, Button, SelectField, Switch, useToasts } from '../../main/react/index.js';
import { reactRootElement } from './react-root-element.js';

export { ToastsReactDemo };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const MESSAGES: Record<Exclude<ToastType, 'loading'>, string> = {
  info: 'The report is ready.',
  success: 'Your changes were saved.',
  warn: 'Three files were skipped.',
  error: 'The server could not be reached.',
};

const optionsOf = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

const PLACEMENTS = optionsOf(['bottom-end', 'bottom-center', 'bottom-start', 'top-end', 'top-center', 'top-start']);

const APPEARANCES = optionsOf(['light', 'dark', 'solid']);

function Toasts() {
  const toasts = useToasts();
  const [placement, setPlacement] = useState<ToastPlacement>('bottom-end');
  const [appearance, setAppearance] = useState<ToastAppearance>('light');
  const [stacked, setStacked] = useState(false);
  const [autoTitles, setAutoTitles] = useState(false);
  const [result, setResult] = useState('Nothing happened yet');
  const [made, setMade] = useState(1);

  // The settings are the controller's config: `configure()` replaces it, also for the toasts on screen.
  useEffect(() => {
    toasts.configure({ placement, appearance, stacked, autoTitles });
  }, [toasts, placement, appearance, stacked, autoTitles]);

  const load = async (): Promise<void> => {
    const toast = toasts.loading('Exporting…');

    await wait(1500);
    toast.set({
      type: 'success',
      message: (
        <>
          Exported <strong>report.pdf</strong>.
        </>
      ),
    });
  };

  return (
    <>
      <p className="ui-note">
        <code>useToasts()</code>: the toasts of the <code>AppRoot</code>,{' '}
        <code>toasts.success('Saved')</code>. Its content is anything React renders: the message, the title, an action's
        label.
      </p>
      <div className="ui-stack">
        <form className="ui-toolbar ui-demo__settings">
          <SelectField
            className="ui-demo__setting"
            label="placement"
            required
            options={PLACEMENTS}
            value={placement}
            onChange={([value]) => setPlacement(value as ToastPlacement)}
          />
          <SelectField
            className="ui-demo__setting"
            label="appearance"
            required
            options={APPEARANCES}
            value={appearance}
            onChange={([value]) => setAppearance(value as ToastAppearance)}
          />
          <Switch label="stacked" checked={stacked} onChange={setStacked} />
          <Switch label="autoTitles" checked={autoTitles} onChange={setAutoTitles} />
        </form>
        <h3 className="ui-demo__heading">Messages</h3>
        <div className="ui-toolbar">
          <Button type="button" onClick={() => toasts.info(MESSAGES.info)}>Info</Button>
          <Button type="button" onClick={() => toasts.success(MESSAGES.success)}>Success</Button>
          <Button type="button" onClick={() => toasts.warn(MESSAGES.warn)}>Warning</Button>
          <Button type="button" onClick={() => toasts.error(MESSAGES.error)}>Error</Button>
          <Button
            type="button"
            onClick={() => {
              toasts.success({
                title: 'Saved',
                message: (
                  <>
                    Draft <strong>{made}</strong> is on the server.
                  </>
                ),
              });
              setMade(made + 1);
            }}
          >
            With a title
          </Button>
        </div>
        <h3 className="ui-demo__heading">Actions and tasks</h3>
        <div className="ui-toolbar">
          <Button
            type="button"
            onClick={() =>
              toasts.info({
                message: 'The message was archived.',
                duration: 8000,
                actions: [{ label: 'Undo', onClick: () => setResult('Undone') }],
              })}
          >
            With an action
          </Button>
          <Button type="button" onClick={() => void load()}>Loading, then done</Button>
          <Button
            type="button"
            onClick={() =>
              void toasts.promise(wait(1500).then(() => 248), {
                loading: 'Importing…',
                success: (rows) => ({
                  message: (
                    <>
                      <strong>{rows}</strong> rows were imported.
                    </>
                  ),
                }),
                error: 'The import failed.',
              })}
          >
            A promise
          </Button>
          <Button
            type="button"
            onClick={() => toasts.warn({ message: 'This one stays until it is closed.', duration: Infinity })}
          >
            Stays
          </Button>
          <Button type="button" variant="subtle" onClick={() => toasts.dismissAll()}>Dismiss all</Button>
        </div>
      </div>
      <output className="ui-result">{result}</output>
    </>
  );
}

// The React side of the page "Toasts": the same toasts as the Vanilla side, of an `AppRoot` without an adapter and a
// theme (the page's provider's).
const ToastsReactDemo = reactRootElement(() => (
  <AppRoot>
    <Toasts />
  </AppRoot>
));
