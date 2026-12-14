import type { ReactNode } from 'react';
import { createContext, StrictMode, useContext, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';

import type { FileItem } from '../../../main/components/file-upload/index.js';
import { createFileUploadComponent } from '../../../main/components/file-upload/react/index.js';
import { Button, SelectField, Switch } from '../../../main/react/index.js';
import { submitted, summarize } from '../format.js';
import { createLocaleI18n } from '../i18n.js';
import { createUpload } from '../upload.js';

export { mountReactDemo };

// The language of a part of the page, as a React context (like the provider of an i18n library).
const Locale = createContext('en-US');

// Each instance follows the nearest `Locale`: the hook runs in the component on every render.
const Upload = createFileUploadComponent({
  useI18n: () => {
    const locale = useContext(Locale);

    return useMemo(() => createLocaleI18n(locale), [locale]);
  },
});

const upload = createUpload('works');

const LANGUAGES = [{ value: 'en-US', label: 'English' }, { value: 'de-DE', label: 'Deutsch' }];

// One column: its own language, one component in a form. A submit shows what the form sends (the ids of the uploaded
// files); while the component is invalid, the browser blocks it and the component shows the message itself.
function Column(
  { title, initialLocale, label, prompt }: { title: string; initialLocale: string; label: ReactNode; prompt?: string },
) {
  const [locale, setLocale] = useState(initialLocale);
  const [required, setRequired] = useState(false);
  const [failed, setFailed] = useState(false);
  const [items, setItems] = useState<readonly FileItem[]>([]);
  const [sent, setSent] = useState('');

  return (
    <section className="ui-stack">
      <h2 className="ui-heading">{title}</h2>
      <div className="ui-toolbar ui-demo__settings">
        <SelectField
          className="ui-demo__setting"
          label="Language"
          options={LANGUAGES}
          value={locale}
          onChange={([value]) => setLocale(value ?? initialLocale)}
          required
        />
        <Switch label="Required" checked={required} onChange={setRequired} />
        <Switch label="Error (set by the app)" checked={failed} onChange={setFailed} />
      </div>
      <Locale value={locale}>
        <form
          className="ui-stack ui-stack--tight"
          onSubmit={(event) => {
            event.preventDefault();
            setSent(submitted(new FormData(event.currentTarget)));
          }}
        >
          <Upload
            name="attachments"
            upload={upload}
            multiple
            previews
            required={required}
            error={failed
              ? (
                <>
                  Please check your <b>attachments</b>.
                </>
              )
              : undefined}
            label={label}
            prompt={prompt}
            onChange={setItems}
          />
          <p className="ui-note">{summarize(items)}</p>
          <div className="ui-toolbar">
            <Button variant="primary">Submit</Button>
            <output className="ui-result">{sent}</output>
          </div>
        </form>
      </Locale>
    </section>
  );
}

// The content of the "React" tab.
function App() {
  return (
    <div className="ui-columns">
      <Column title="English" initialLocale="en-US" label="Attachments" />
      <Column
        title="German, own prompt (a slot)"
        initialLocale="de-DE"
        label={
          <>
            Rechnungen <small>(PDF, a JSX label)</small>
          </>
        }
        prompt="Rechnungen hierher ziehen oder"
      />
    </div>
  );
}

// Renders the React demo into the container. Returns the unmount.
function mountReactDemo(container: Element): () => void {
  const root = createRoot(container);

  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );

  return () => root.unmount();
}
