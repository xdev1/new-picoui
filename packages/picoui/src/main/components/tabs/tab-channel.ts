export type { TabsOwner };
export { syncTabs };

// The owner's internal method that a tab or a panel calls when its `value` or `disabled` changed (no entry exports
// it): a tab knows its owner only as its parent element.
const syncTabs = Symbol('syncTabs');

type TabsOwner = { [syncTabs]: () => void };
