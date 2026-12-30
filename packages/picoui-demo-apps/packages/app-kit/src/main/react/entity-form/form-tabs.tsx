import type { ReactElement, ReactNode } from 'react';
import { Children, Fragment, isValidElement, useState } from 'react';

import { FormLayout, FormSection, Tab, TabPanel, Tabs } from 'picoui/react';

import { pathFrom, routeOf } from '../../router/paths.js';
import type { FormTabProps, FormTabsProps } from '../api/index.js';
import { useWatch } from '../data/queries.js';
import { useKit } from '../shared/context.js';
import type { ShownForm } from './form-context.js';
import { useFormContext } from './form-context.js';

export { FieldLayout, FormTab, FormTabs };

type ShownTab = FormTabProps & { readonly key: string };

/** The tab the user chose, and the path it was chosen for: on another one it no longer counts. */
type ChosenTab = { readonly path: string; readonly key: string };

/**
 * The tabs in the content of an `EntityForm`. With one of them left, only its content shows. When the shown one goes
 * (its `modes`), the first one shows, and it again when it is back. On the record's own page the path names the tab.
 */
function FormTabs({ children }: FormTabsProps): ReactElement | null {
  const context = useFormContext('FormTabs');
  const { kit: { router }, state: { mode } } = context;
  const { path } = useWatch(router);
  const [chosen, setChosen] = useState<ChosenTab>();
  const ownPath = useOwnPath(context, path);

  const tabs = tabsOf(children).filter(({ modes }) => modes === undefined || modes.includes(mode));
  const [first] = tabs;

  if (first === undefined) {
    return null;
  }

  if (tabs.length === 1) {
    return <FieldLayout key={first.key}>{first.children}</FieldLayout>;
  }

  const isOpen = ({ key, name }: ShownTab) =>
    chosen?.path === path ? key === chosen.key : ownPath !== undefined && name !== undefined && name === ownPath.tab;
  const { key: value } = tabs.find(isOpen) ?? first;

  const choose = (key: string) => {
    const name = key === first.key ? undefined : tabs.find((each) => each.key === key)?.name;
    // A form that is edited stays at its path: leaving it would ask for its changes.
    const next = ownPath === undefined || mode !== 'view' ? path : pathFrom(...ownPath.record, name);

    setChosen({ path: next, key });
    // The user may stay, for changes in the tab's own content: then the path, and so the tab, is the one before.
    router.navigate(next);
  };

  // All of a form's fields are there, as all are saved. Of a record only what shows is, so it alone is loaded.
  const panels = mode === 'view' ? tabs.filter(({ key }) => key === value) : tabs;

  return (
    <Tabs className="app-kit__record-tabs" value={value} onChange={choose}>
      {tabs.map(({ key, label }) => <Tab key={`tab:${key}`} value={key}>{label}</Tab>)}
      {panels.map(({ key, children }) => (
        <TabPanel key={`panel:${key}`} value={key} className="app-kit__record-panel">
          <FieldLayout>{children}</FieldLayout>
        </TabPanel>
      ))}
    </Tabs>
  );
}

// The path of the page that is all of the record's (`meetings/m1`), and its tab; none elsewhere, e.g. in a dialog.
function useOwnPath({ entity, state: { record } }: ShownForm, path: string) {
  const { app } = useKit();
  const { module: key = '', id, tab } = routeOf(path);
  const module = app !== undefined && Object.hasOwn(app.modules, key) ? app.modules[key] : undefined;
  const isOwn = module?.kind === 'entity' && module.entity === entity && module.page.component !== undefined
    && record !== undefined && record.id === id;

  return isOwn ? { record: [key, id], tab } : undefined;
}

/** A tab of `FormTabs`, which reads it: rendered elsewhere it says so. */
function FormTab(_props: FormTabProps): ReactElement {
  throw new Error('app-kit: a FormTab is a direct child of FormTabs.');
}

const tabsOf = (children: ReactNode): readonly ShownTab[] =>
  Children.toArray(children).map((child) => {
    if (!isValidElement<FormTabProps>(child) || child.type !== FormTab) {
      throw new Error('app-kit: the children of FormTabs are each a FormTab.');
    }

    return { ...child.props, key: String(child.key) };
  });

type FieldLayoutProps = { children: ReactNode };

/**
 * The labels beside the fields, in line. The fields before the first section have a layout of their own, so their
 * labels are only as wide as theirs need.
 */
function FieldLayout({ children }: FieldLayoutProps): ReactElement {
  // The children's keys say their places, so a field stays the same one while others come and go.
  const items = Children.toArray(isFragment(children) ? children.props.children : children);
  const first = items.findIndex((item) => isValidElement(item) && item.type === FormSection);
  const parts = first < 1 ? [items] : [items.slice(0, first), items.slice(first)];

  return (
    <>
      {parts.map((part, index) => (
        <FormLayout key={index} className="app-kit__entity-fields" labels="aside">{part}</FormLayout>
      ))}
    </>
  );
}

const isFragment = (content: ReactNode): content is ReactElement<{ children?: ReactNode }> =>
  isValidElement(content) && content.type === Fragment;
