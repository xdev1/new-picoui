import { useMemo, useState } from 'react';

import { AppFrame, AppRoot, Button, SelectField, Switch } from '../../main/react/index.js';
import { createDemoHistory, MODULES, pageOf, SWITCHER, WIDTHS } from '../app-frame/data.js';
import { reactRootElement } from './react-root-element.js';

export { AppFrameReactDemo };

const WIDTH_OPTIONS = WIDTHS.map((width) => ({ value: width, label: width }));

// The app's icon (Tabler's `layout-board`, MIT).
function AppIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z" />
      <path d="M4 9h8" />
      <path d="M12 15h8" />
      <path d="M12 4v16" />
    </svg>
  );
}

function Frame() {
  const history = useMemo(createDemoHistory, []);
  // The made-up router's state is the history's: a step renders again.
  const [, setVisits] = useState(0);
  const [width, setWidth] = useState('100%');
  const [icon, setIcon] = useState(true);
  const [switcher, setSwitcher] = useState(false);
  const [steps, setSteps] = useState(true);
  const [end, setEnd] = useState(false);
  const [result, setResult] = useState('Nothing happened yet');
  const page = pageOf(history.href);

  const after = (text: string): void => {
    setResult(text);
    setVisits((count) => count + 1);
  };

  const go = (href: string): void => {
    history.go(href);
    after(`navigate: ${href}`);
  };

  return (
    <>
      <p className="ui-note">
        <code>AppFrame</code>: the frame of an app: its icon, its title (a switcher of apps), its modules as tabs (a
        folder with a menu),{' '}
        <code>end</code>, Back and Forward, the breadcrumb below, and the app's content, its children. A narrow frame
        has the modules in one menu; a phone's one row, with the page before the current one. <code>onNavigate</code>
        {' '}
        is the app's router (here a made-up one); the current crumb's label is React content.
      </p>
      <form className="ui-toolbar ui-demo__settings">
        <SelectField
          className="ui-demo__setting"
          label="width"
          required
          options={WIDTH_OPTIONS}
          value={width}
          onChange={([value]) => setWidth(value ?? '100%')}
        />
        <Switch label="icon" checked={icon} onChange={setIcon} />
        <Switch label="switcher" checked={switcher} onChange={setSwitcher} />
        <Switch label="Back and Forward" checked={steps} onChange={setSteps} />
        <Switch label="slot end" checked={end} onChange={setEnd} />
      </form>
      <div className="app-frame-demo__frame" style={{ width }}>
        <AppFrame
          heading="Board Manager"
          icon={icon ? <AppIcon /> : undefined}
          modules={MODULES}
          active={page?.module ?? ''}
          crumbs={(page?.crumbs ?? []).map((crumb, index, all) =>
            index === all.length - 1 ? { ...crumb, label: <em>{crumb.label}</em> } : crumb
          )}
          switcher={switcher ? SWITCHER : undefined}
          activeSwitcherItem="board-manager"
          back={steps ? history.back : null}
          forward={steps ? history.forward : null}
          end={end ? <Button size="small">Feedback</Button> : undefined}
          onNavigate={go}
          onBack={() => {
            history.stepBack();
            after('back');
          }}
          onForward={() => {
            history.stepForward();
            after('forward');
          }}
        >
          <main className="app-frame-demo__page">
            {page === undefined ? `Another app: ${history.href}` : (
              <>
                <h2 className="ui-heading">{page.title}</h2>
                {page.links.map((link) => (
                  <Button
                    key={link.id}
                    type="button"
                    variant="link"
                    onClick={() => go(link.href)}
                  >
                    {link.label}
                  </Button>
                ))}
              </>
            )}
          </main>
        </AppFrame>
      </div>
      <output className="ui-result">{result}</output>
    </>
  );
}

// The React side of the page "App frame": the Vanilla side's frame as `AppFrame`.
const AppFrameReactDemo = reactRootElement(() => (
  <AppRoot>
    <Frame />
  </AppRoot>
));
