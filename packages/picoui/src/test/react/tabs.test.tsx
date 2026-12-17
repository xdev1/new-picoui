import { render } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { TabElement, TabPanelElement, TabsElement } from '../../main/index.js';
import { Tab, TabPanel, Tabs } from '../../main/react/index.js';

describe('Tabs', () => {
  it('renders its tabs and panels in elements of internal tags, its props as properties', () => {
    const ref = createRef<TabsElement>();
    const { container } = render(
      <Tabs ref={ref} orientation="vertical" tabAlign="start" label="Settings">
        <Tab value="account">Account</Tab>
        <Tab value="billing" disabled>Billing</Tab>
        <TabPanel value="account">A</TabPanel>
        <TabPanel value="billing">B</TabPanel>
      </Tabs>,
    );
    const tabs = container.firstElementChild as TabsElement;
    const [account, billing, panel] = [...tabs.children] as [TabElement, TabElement, TabPanelElement];

    expect(ref.current).toBe(tabs);
    expect(tabs.localName).toMatch(/^internal-tabs-\d+$/);
    expect(account.localName).toMatch(/^internal-tab-\d+$/);
    expect(panel.localName).toMatch(/^internal-tab-panel-\d+$/);
    expect(tabs.orientation).toBe('vertical');
    expect(tabs.tabAlign).toBe('start');
    expect(tabs.label).toBe('Settings');
    expect(tabs.value).toBe('account');
    expect(billing.disabled).toBe(true);
    expect(panel.hidden).toBe(false);
  });

  it('calls `onChange` with the chosen tab, and follows `value`', () => {
    const onChange = vi.fn();

    function Demo() {
      const [value, setValue] = useState('b');

      return (
        <Tabs
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        >
          <Tab value="a">A</Tab>
          <Tab value="b">B</Tab>
          <TabPanel value="a">Panel A</TabPanel>
          <TabPanel value="b">Panel B</TabPanel>
        </Tabs>
      );
    }

    const { container } = render(<Demo />);
    const tabs = container.firstElementChild as TabsElement;

    expect(tabs.value).toBe('b');

    (tabs.children[0] as TabElement).click();

    expect(onChange).toHaveBeenCalledWith('a');
    expect(tabs.value).toBe('a');
  });

  it('does not call `onChange` for a change of a field in a panel', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Tabs onChange={onChange}>
        <Tab value="a">A</Tab>
        <TabPanel value="a">
          <input />
        </TabPanel>
      </Tabs>,
    );

    container.querySelector('input')!.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
