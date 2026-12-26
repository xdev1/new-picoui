import { describe, expect, it, vi } from 'vitest';

import { TabElement, TabPanelElement, TabsElement } from '../../../main/index.js';

customElements.define('plain-tabs', class extends TabsElement {});
customElements.define('plain-tab', class extends TabElement {});
customElements.define('plain-tab-panel', class extends TabPanelElement {});

const tabsHtml = `
  <plain-tabs label="Settings">
    <plain-tab value="account">Account</plain-tab>
    <plain-tab value="security">Security</plain-tab>
    <plain-tab value="billing" disabled>Billing</plain-tab>
    <plain-tab value="team">Team</plain-tab>
    <plain-tab-panel value="account">A</plain-tab-panel>
    <plain-tab-panel value="security">S</plain-tab-panel>
    <plain-tab-panel value="billing">B</plain-tab-panel>
    <plain-tab-panel value="team">T</plain-tab-panel>
  </plain-tabs>
`;

// Runs the batched renders of the tabs and their tabs and panels (reading an element's shadow root does): the tabs
// and the panels first, they tell their owner.
function settle(tabs: TabsElement): void {
  for (const element of [...tabs.querySelectorAll('*'), tabs]) {
    void element.shadowRoot;
  }
}

function mount(html = tabsHtml): TabsElement {
  document.body.innerHTML = html;

  const tabs = document.querySelector<TabsElement>('plain-tabs')!;

  settle(tabs);

  return tabs;
}

const tabOf = (tabs: TabsElement, value: string) =>
  [...tabs.children].find((child) => child instanceof TabElement && child.value === value) as TabElement;

const panelOf = (tabs: TabsElement, value: string) =>
  [...tabs.children].find((child) => child instanceof TabPanelElement && child.value === value) as TabPanelElement;

const press = (tab: TabElement, key: string) =>
  tab.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

describe('TabsElement', () => {
  it('selects the first enabled tab while its value names none, and shows only its panel', () => {
    const tabs = mount();

    expect(tabs.value).toBe('account');
    expect(tabOf(tabs, 'account').selected).toBe(true);
    expect(panelOf(tabs, 'account').hidden).toBe(false);
    expect(panelOf(tabs, 'security').hidden).toBe(true);
    expect(panelOf(tabs, 'account').slot).toBe('panel');
  });

  it('gives the roles, the one tab stop and the links between the tabs and their panels', () => {
    const tabs = mount();
    const account = tabOf(tabs, 'account');
    const panel = panelOf(tabs, 'account');
    const tablist = tabs.shadowRoot!.querySelector('[role="tablist"]')!;

    expect(account.getAttribute('role')).toBe('tab');
    expect(panel.getAttribute('role')).toBe('tabpanel');
    expect(tablist.getAttribute('aria-label')).toBe('Settings');
    expect(tablist.getAttribute('aria-orientation')).toBe('horizontal');
    expect(account.getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(account.id);
    expect(account.tabIndex).toBe(0);
    expect(tabOf(tabs, 'security').tabIndex).toBe(-1);
    expect(tabOf(tabs, 'billing').getAttribute('aria-disabled')).toBe('true');
  });

  it('chooses a tab by a click, with `change`; not a disabled one, nor the selected one again', () => {
    const tabs = mount();
    const change = vi.fn();

    tabs.addEventListener('change', change);
    tabOf(tabs, 'security').click();

    expect(tabs.value).toBe('security');
    expect(panelOf(tabs, 'security').hidden).toBe(false);
    expect(change).toHaveBeenCalledOnce();

    tabOf(tabs, 'billing').click();
    tabOf(tabs, 'security').click();

    expect(tabs.value).toBe('security');
    expect(change).toHaveBeenCalledOnce();
  });

  it('moves with the arrow keys (around the ends, past disabled tabs), Home and End', () => {
    const tabs = mount();

    press(tabOf(tabs, 'account'), 'ArrowRight');
    expect(tabs.value).toBe('security');

    press(tabOf(tabs, 'security'), 'ArrowRight');
    expect(tabs.value).toBe('team');

    press(tabOf(tabs, 'team'), 'ArrowRight');
    expect(tabs.value).toBe('account');

    press(tabOf(tabs, 'account'), 'ArrowLeft');
    expect(tabs.value).toBe('team');

    press(tabOf(tabs, 'team'), 'Home');
    expect(tabs.value).toBe('account');

    press(tabOf(tabs, 'account'), 'End');
    expect(tabs.value).toBe('team');
    expect(document.activeElement).toBe(tabOf(tabs, 'team'));

    // Not the keys of the other orientation.
    press(tabOf(tabs, 'team'), 'ArrowDown');
    expect(tabs.value).toBe('team');
  });

  it('takes the arrow keys of its orientation', () => {
    const tabs = mount();

    tabs.orientation = 'vertical';
    press(tabOf(tabs, 'account'), 'ArrowDown');

    expect(tabs.value).toBe('security');
    expect(tabs.shadowRoot!.querySelector('[role="tablist"]')!.getAttribute('aria-orientation')).toBe('vertical');
  });

  it('follows its value, and a tab removed or added (the attribute stays)', async () => {
    const tabs = mount();

    tabs.value = 'team';
    settle(tabs);
    expect(panelOf(tabs, 'team').hidden).toBe(false);

    tabOf(tabs, 'team').remove();
    // `slotchange` comes after a microtask.
    await new Promise((resolve) => setTimeout(resolve));
    expect(tabs.value).toBe('account');

    const added = document.createElement('plain-tab') as TabElement;

    added.value = 'new';
    tabs.prepend(added);
    await new Promise((resolve) => setTimeout(resolve));
    // The attribute still names the removed tab: the first enabled tab is selected, now the new one.
    expect(tabs.getAttribute('value')).toBe('team');
    expect(tabs.value).toBe('new');

    const team = document.createElement('plain-tab') as TabElement;

    team.value = 'team';
    tabs.append(team);
    await new Promise((resolve) => setTimeout(resolve));
    expect(team.selected).toBe(true);
  });

  it('has the defaults for a missing or invalid attribute, and throws on an invalid value', () => {
    const tabs = mount('<plain-tabs orientation="diagonal" tab-align="middle"></plain-tabs>');

    expect(tabs.orientation).toBe('horizontal');
    expect(tabs.tabAlign).toBeNull();
    expect(tabs.dataset['align']).toBe('start');

    tabs.orientation = 'vertical';
    settle(tabs);
    expect(tabs.dataset['align']).toBe('end');

    tabs.tabAlign = 'start';
    expect(tabs.getAttribute('tab-align')).toBe('start');

    tabs.tabAlign = null;
    expect(tabs.hasAttribute('tab-align')).toBe(false);
    expect(() => {
      tabs.orientation = 'diagonal' as never;
    }).toThrow(RangeError);
  });

  it('leaves the keys and clicks of tabs nested in a panel to their own tabs', () => {
    const tabs = mount(`
      <plain-tabs>
        <plain-tab value="outer">Outer</plain-tab>
        <plain-tab value="other">Other</plain-tab>
        <plain-tab-panel value="outer">
          <plain-tabs>
            <plain-tab value="a">A</plain-tab>
            <plain-tab value="b">B</plain-tab>
          </plain-tabs>
        </plain-tab-panel>
      </plain-tabs>
    `);
    const inner = tabs.querySelector<TabsElement>('plain-tabs')!;

    tabOf(inner, 'b').click();
    press(tabOf(inner, 'b'), 'ArrowRight');

    expect(inner.value).toBe('a');
    expect(tabs.value).toBe('outer');
  });

  it('follows a change of a tab', () => {
    const tabs = mount();

    tabOf(tabs, 'billing').disabled = false;
    settle(tabs);
    expect(tabOf(tabs, 'billing').getAttribute('aria-disabled')).toBe('false');

    tabOf(tabs, 'account').value = 'profile';
    settle(tabs);
    expect(tabOf(tabs, 'profile').getAttribute('aria-controls')).toBeNull();
  });
});

describe('tabs: content that asks to be shown', () => {
  const ask = (element: Element) =>
    element.dispatchEvent(new Event('ui-reveal-request', { bubbles: true, composed: true }));

  it('selects the tab of a panel whose content asks, and fires change', () => {
    const tabs = mount();
    const change = vi.fn();
    const inner = document.createElement('span');

    panelOf(tabs, 'security').append(inner);
    tabs.addEventListener('change', change);
    ask(inner);

    expect(tabs.value).toBe('security');
    expect(panelOf(tabs, 'security').hidden).toBe(false);
    expect(panelOf(tabs, 'account').hidden).toBe(true);
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('stays where it is for content of the shown panel, and for a disabled tab', () => {
    const tabs = mount();
    const change = vi.fn();
    const shown = document.createElement('span');
    const closed = document.createElement('span');

    panelOf(tabs, 'account').append(shown);
    panelOf(tabs, 'billing').append(closed);
    tabs.addEventListener('change', change);
    ask(shown);
    ask(closed);

    expect(tabs.value).toBe('account');
    expect(change).not.toHaveBeenCalled();
  });

  it('nested tabs each show their own panel', () => {
    const outer = mount();
    const inner = document.createElement('plain-tabs') as TabsElement;
    const content = document.createElement('span');

    inner.innerHTML = `
      <plain-tab value="one">One</plain-tab>
      <plain-tab value="two">Two</plain-tab>
      <plain-tab-panel value="one">1</plain-tab-panel>
      <plain-tab-panel value="two">2</plain-tab-panel>
    `;
    panelOf(outer, 'team').append(inner);
    settle(inner);
    panelOf(inner, 'two').append(content);
    ask(content);

    expect(inner.value).toBe('two');
    expect(outer.value).toBe('team');
  });
});
