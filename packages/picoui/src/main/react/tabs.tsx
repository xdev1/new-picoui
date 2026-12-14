import type { ReactNode } from 'react';
import { createElement, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { TabElement, TabPanelElement, TabsElement } from '../index.js';
import type { TabPanelProps, TabProps, TabsProps } from './api/index.js';
import { useProvidedConfig } from './app-root.js';
import { assignRef } from './assign-ref.js';

export { Tab, TabPanel, Tabs };

const tabsTagOf = createRegistry('tabs', () => class extends TabsElement {});

const tabTagOf = createRegistry('tab', () => class extends TabElement {});

const tabPanelTagOf = createRegistry('tab-panel', () => class extends TabPanelElement {});

/**
 * The React component of the tabs (`TabsElement`), with the theme of the nearest `AppRoot`; its children are
 * `Tab`s and `TabPanel`s, paired by their `value`. Its element classes are registered on the first render on the
 * client, under tags of their own (`internal-tabs-1`, …); on the server it renders nothing.
 */
function Tabs(props: TabsProps): ReactNode {
  const { ref, id, className, style, lang, children, value, orientation, tabAlign, label, onChange } = props;
  const [element, setElement] = useState<TabsElement | null>(null);
  const onChangeRef = useRef(onChange);

  onChangeRef.current = onChange;
  useProvidedConfig(element);

  useLayoutEffect(() => {
    if (element === null) {
      return;
    }

    if (element.orientation !== (orientation ?? 'horizontal')) {
      element.orientation = orientation ?? 'horizontal';
    }

    if (element.tabAlign !== (tabAlign ?? null)) {
      element.tabAlign = tabAlign ?? null;
    }

    if (element.label !== (label ?? '')) {
      element.label = label ?? '';
    }

    if (value !== undefined && element.value !== value) {
      element.value = value;
    }
  });

  useEffect(() => {
    if (element === null) {
      return;
    }

    const listener = () => onChangeRef.current?.(element.value);

    element.addEventListener('change', listener);

    return () => element.removeEventListener('change', listener);
  }, [element]);

  useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

  // The server has no custom elements: nothing to render there.
  if (typeof customElements === 'undefined') {
    return null;
  }

  return createElement(tabsTagOf(), { ref: setElement, id, className, style, lang }, children);
}

/** A tab of `Tabs` (`TabElement`): its content is its label, its `value` names its `TabPanel`. */
function Tab({ ref, id, className, style, lang, value, disabled, children }: TabProps): ReactNode {
  const [element, setElement] = useState<TabElement | null>(null);

  useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

  if (typeof customElements === 'undefined') {
    return null;
  }

  return createElement(tabTagOf(), {
    ref: setElement,
    id,
    className,
    style,
    lang,
    value,
    disabled: disabled === true,
  }, children);
}

/** The content of a tab of `Tabs` (`TabPanelElement`), paired with its `Tab` by `value`; only the selected one shows. */
function TabPanel({ ref, id, className, style, lang, value, children }: TabPanelProps): ReactNode {
  const [element, setElement] = useState<TabPanelElement | null>(null);

  useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

  if (typeof customElements === 'undefined') {
    return null;
  }

  return createElement(tabPanelTagOf(), { ref: setElement, id, className, style, lang, value }, children);
}
