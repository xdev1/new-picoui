export type { ContentTypes, ItemContent };

/**
 * What the content of an item may be, a type per key. The entries `picoui/react` and `picoui/vue`
 * add what their framework renders (`react`: a `ReactElement`, `vue`: a `VNode`).
 */
interface ContentTypes {
  /** A function that makes the app's DOM node: called for each place that shows it. */
  node: () => Node;
}

/**
 * What the app shows at a place of an item (a menu's): a function that makes a DOM node; with
 * `picoui/react` also a React element (`<UserLine user={user} />`), with `picoui/vue` a node of
 * Vue's (`h(UserLine, { user })`). It is in the app's own DOM (a child of the element, in a slot):
 * the app's CSS reaches it. Only to be seen: no buttons or links.
 */
type ItemContent = ContentTypes[keyof ContentTypes];
