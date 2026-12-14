import { useState } from 'react';

import { AppRoot, Button, PageHeader, SelectField, Switch } from '../../main/react/index.js';
import { reactRootElement } from './react-root-element.js';

export { PageHeaderReactDemo };

const WIDTHS = ['100%', '36rem', '20rem'].map((width) => ({ value: width, label: width }));

function Header() {
  const [width, setWidth] = useState('100%');
  const [subheading, setSubheading] = useState(true);
  const [badges, setBadges] = useState(true);
  const [actions, setActions] = useState(true);
  const [result, setResult] = useState('Nothing happened yet');

  return (
    <>
      <p className="ui-note">
        <code>PageHeader</code>: the header of a page: its title, its <code>badges</code>{' '}
        after it, its subtitle below, its <code>actions</code>{' '}
        at the end of the line. In a narrow header the actions wrap below the title.
      </p>
      <form className="ui-toolbar ui-demo__settings">
        <SelectField
          className="ui-demo__setting"
          label="width"
          required
          options={WIDTHS}
          value={width}
          onChange={([value]) => setWidth(value ?? '100%')}
        />
        <Switch label="subheading" checked={subheading} onChange={setSubheading} />
        <Switch label="badges" checked={badges} onChange={setBadges} />
        <Switch label="actions" checked={actions} onChange={setActions} />
      </form>
      <div className="page-header-demo__frame" style={{ width }}>
        <PageHeader
          heading="Supervisory Board"
          subheading={subheading ? 'Acme AG · 9 members' : undefined}
          badges={badges ? <span className="page-header-demo__badge">Active</span> : undefined}
          actions={actions
            ? (
              <>
                <Button type="button" size="small" onClick={() => setResult('Edit')}>Edit</Button>
                <Button type="button" size="small" variant="danger" onClick={() => setResult('Delete')}>Delete</Button>
              </>
            )
            : undefined}
        />
        <p className="ui-note">The page's content.</p>
      </div>
      <output className="ui-result">{result}</output>
    </>
  );
}

// The React side of the page "Page header": the Vanilla side's header as `PageHeader`.
const PageHeaderReactDemo = reactRootElement(() => (
  <AppRoot>
    <Header />
  </AppRoot>
));
