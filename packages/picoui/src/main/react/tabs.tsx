import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { TabElement, TabPanelElement, TabsElement } from '../index.js';
import type { TabPanelProps, TabProps, TabsProps } from './api/index.js';
import { setChanged, useUiElement } from './use-ui-element.js';

export { Tab, TabPanel, Tabs };

// The props of the tabs that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  { orientation: 'horizontal', tabAlign: null, label: '' } as const satisfies Partial<
    Record<keyof TabsElement, unknown>
  >,
);

const tabsTagOf = createRegistry('tabs', () => class extends TabsElement {});

const tabTagOf = createRegistry('tab', () => class extends TabElement {});

const tabPanelTagOf = createRegistry('tab-panel', () => class extends TabPanelElement {});

/**
 * The React component of the tabs (`TabsElement`), with the theme of the nearest `AppRoot`; its children are
 * `Tab`s and `TabPanel`s, paired by their `value`. Its element classes are registered on the first render on the
 * client, under tags of their own (`internal-tabs-1`, …); on the server it renders nothing.
 */
function Tabs(props: TabsProps): ReactNode {
  const { onChange, ...others } = props;
  const { value } = others;

  const render = useUiElement<TabsElement>(tabsTagOf, others, {
    properties: PROPERTY_DEFAULTS,
    // Controlled only with a value.
    sync: (element) => {
      if (value !== undefined) {
        setChanged(element, 'value', value);
      }
    },
    events: { change: (element) => onChange?.(element.value) },
  });

  return render(props.children);
}

/** A tab of `Tabs` (`TabElement`): its content is its label, its `value` names its `TabPanel`. */
function Tab(props: TabProps): ReactNode {
  const render = useUiElement<TabElement>(tabTagOf, props, {
    hostProps: { value: props.value, disabled: props.disabled === true },
  });

  return render(props.children);
}

/** The content of a tab of `Tabs` (`TabPanelElement`), paired with its `Tab` by `value`; only the selected one shows. */
function TabPanel(props: TabPanelProps): ReactNode {
  const render = useUiElement<TabPanelElement>(tabPanelTagOf, props, { hostProps: { value: props.value } });

  return render(props.children);
}
