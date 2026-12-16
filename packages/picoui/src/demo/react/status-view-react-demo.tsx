import { useState } from 'react';

import type { StatusViewKind } from '../../main/react/index.js';
import { AppRoot, SelectField, StatusView, Switch } from '../../main/react/index.js';
import { reactRootElement } from './react-root-element.js';

export { StatusViewReactDemo };

const KINDS: readonly StatusViewKind[] = [
  'empty',
  'no-results',
  'not-found',
  'forbidden',
  'expired',
  'maintenance',
  'error',
  'default',
];

const KIND_OPTIONS = KINDS.map((kind) => ({ value: kind, label: kind }));

const LAYOUT_OPTIONS = ['inline', 'screen'].map((layout) => ({ value: layout, label: layout }));

function Demo() {
  const [kind, setKind] = useState<StatusViewKind>('empty');
  const [layout, setLayout] = useState<'inline' | 'screen'>('inline');
  const [action, setAction] = useState(true);
  const [brand, setBrand] = useState(false);
  const [texts, setTexts] = useState(false);
  const [extras, setExtras] = useState(false);
  const [actions, setActions] = useState(0);

  return (
    <>
      <p className="ui-note">
        <code>StatusView</code>: why there is nothing (else) to show, inline in a page or as a screen of its own. A{' '}
        <code>kind</code> gives the icon, the heading and the message (in the provider's language); the app's{' '}
        <code>heading</code> and <code>message</code> replace them. Its button calls <code>onAction</code>.
      </p>
      <form className="ui-toolbar ui-demo__settings">
        <SelectField
          className="ui-demo__setting"
          label="kind"
          required
          options={KIND_OPTIONS}
          value={kind}
          onChange={([value]) => setKind((value ?? 'empty') as StatusViewKind)}
        />
        <SelectField
          className="ui-demo__setting"
          label="layout"
          required
          options={LAYOUT_OPTIONS}
          value={layout}
          onChange={([value]) => setLayout(value === 'screen' ? 'screen' : 'inline')}
        />
        <Switch label="button" checked={action} onChange={setAction} />
        <Switch label="brand" checked={brand} onChange={setBrand} />
        <Switch label="own texts" checked={texts} onChange={setTexts} />
        <Switch label="extras, footer, hint" checked={extras} onChange={setExtras} />
      </form>
      <div className="status-view-demo__frame" data-screen={layout === 'screen' ? '' : undefined}>
        <StatusView
          kind={kind}
          layout={layout}
          actionLabel={action ? 'Back to the start page' : ''}
          headline={brand ? 'Back Office' : ''}
          subheadline={brand ? 'Acme Corporate' : ''}
          heading={texts ? 'No employees yet' : ''}
          message={texts ? 'Add the first one with "New employee".' : ''}
          footer={extras ? <a href="#status-view">Back to the start page</a> : undefined}
          hint={extras ? 'Version 1.2.3' : undefined}
          onAction={() => setActions((count) => count + 1)}
        >
          {extras ? <code>Error id: 7f3a-22c1</code> : null}
        </StatusView>
      </div>
      <output className="ui-result">{actions === 0 ? 'Nothing happened yet' : `action (${actions})`}</output>
    </>
  );
}

// The React side of the page "Status view": the Vanilla side's view as `StatusView`.
const StatusViewReactDemo = reactRootElement(() => (
  <AppRoot>
    <Demo />
  </AppRoot>
));
