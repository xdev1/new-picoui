export type { IconContent, IconTypes };

/**
 * What an icon may be, a type per key. The entries `picoui/react` and `picoui/vue` add what their
 * framework renders (`react`: a `ReactElement`, `vue`: a `VNode`).
 */
interface IconTypes {
  /** A CSS image (`url(…)` of an SVG), drawn as a mask in the color of its place. */
  image: string;
}

/**
 * An icon: a CSS image (`url(…)` of an SVG), drawn as a mask in the color of its place; with
 * `picoui/react` also a React element (`<IconUsers />`), with `picoui/vue` a node of Vue's
 * (`h(IconUsers)`). One of a framework is drawn as it is, an SVG as large as its place and by
 * `currentColor` in its color. It is in the app's own DOM (a child of the element, in a slot): the
 * app's CSS reaches it.
 */
type IconContent = IconTypes[keyof IconTypes];
