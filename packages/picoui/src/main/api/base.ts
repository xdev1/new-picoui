import type { IconContent } from './icon.js';

export type {
  AlertTone,
  BadgeAppearance,
  BadgeTone,
  ButtonSize,
  ButtonType,
  ButtonVariant,
  FieldOption,
  FieldOptionLoader,
  FlankSide,
  FormLayoutLabels,
  LayoutAlign,
  LayoutGap,
  LayoutJustify,
  LoginProvider,
  OptionsOrientation,
  RadioGroupAppearance,
  SelectFieldVariant,
  StatusViewKind,
  StatusViewLayout,
  TabsAlign,
  TabsOrientation,
  TextSize,
};

/**
 * Where the form layout puts its fields' labels: `above` (the default) above them; `aside` beside
 * them, in a column as wide as the longest, aligned to its end (next to the fields); `aside-start`
 * the same, aligned to its start.
 */
type FormLayoutLabels = 'above' | 'aside' | 'aside-start';

/** An identity provider (OIDC, SSO) of the login: a button "Continue with <label>". */
type LoginProvider = {
  id: string;
  label: string;
  /** Before the label; a CSS image (`url(…)` of an SVG or a picture) here in its own colors. */
  icon?: IconContent;
};

/**
 * A preset of the status view: its icon, its heading and its message. `default`: none (only what
 * the app gives).
 */
type StatusViewKind =
  | 'default'
  | 'empty'
  | 'no-results'
  | 'not-found'
  | 'forbidden'
  | 'expired'
  | 'maintenance'
  | 'error';

/**
 * How the status view is laid out: `inline` inside a page (the page's background); `screen` a card
 * on a screen of its own, filling its container.
 */
type StatusViewLayout = 'inline' | 'screen';

/**
 * How tabs are laid out: `horizontal` (the default) a row above the panel, `vertical` a column
 * beside it.
 */
type TabsOrientation = 'horizontal' | 'vertical';

/**
 * The side the tabs hug: `start` or `end` (a row of tabs: in the row; a column: the labels in the
 * column).
 */
type TabsAlign = 'start' | 'end';

/**
 * How a group's options are laid out: `vertical` (the default) a column, `horizontal` a row that
 * wraps.
 */
type OptionsOrientation = 'vertical' | 'horizontal';

/**
 * How a radio group looks: `radios` (the default) a radio button per option, `segmented` the
 * options as the segments of one control, side by side (for a few short ones, e.g. All, Yes, No).
 */
type RadioGroupAppearance = 'radios' | 'segmented';

/**
 * The look of a select field: `default` a form field (a frame, as wide as its place), `subtle` a
 * quiet control outside a form (a page size, a view's setting): no frame, a background only under
 * the pointer, as wide as its value.
 */
type SelectFieldVariant = 'default' | 'subtle';

/**
 * The color of a badge, by what it says: `neutral` (the default) gray, `info` the accent, `danger`
 * the danger color, `success` and `warning` the design language's status colors.
 */
type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/**
 * How a badge shows its tone: `filled` a pill in the tone's color, `tinted` a pill in a light tint
 * of it, `outlined` only a line around it, `dot` a dot in the tone's color before plain text.
 */
type BadgeAppearance = 'filled' | 'tinted' | 'outlined' | 'dot';

/**
 * What an alert says, and so its color and its icon: `info` (the default) the accent, `danger` the
 * danger color, `success` and `warning` the design language's status colors.
 */
type AlertTone = 'info' | 'success' | 'warning' | 'danger';

/**
 * What a button does in its form: submits it (the default, like a `<button>`), resets it, or
 * nothing.
 */
type ButtonType = 'submit' | 'reset' | 'button';

/**
 * The look of a button, the design language's: `secondary` (the default), `primary` (the main
 * action of a view, at most one), `danger` (a destructive main action, in place of the primary),
 * `subtle` (a quiet one: a background only on hover), `link` (one that reads like a link, in text).
 */
type ButtonVariant = 'secondary' | 'primary' | 'danger' | 'subtle' | 'link';

/** The size of a button: only its text size, the padding follows it. */
type ButtonSize = 'small' | 'medium' | 'large';

/**
 * The space between the children of a layout element (`<ui-stack>`, `<ui-cluster>`, `<ui-flank>`,
 * `<ui-grid>`), in the size of the text around it: `none`, `extra-small` (0.25em), `small` (0.5em),
 * `medium` (1em, the default) or `large` (2em).
 */
type LayoutGap = 'none' | 'extra-small' | 'small' | 'medium' | 'large';

/**
 * Where a layout element puts its children across its direction: their start, center, end,
 * stretched, on a baseline.
 */
type LayoutAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';

/**
 * Where a cluster puts its children along a row: at its start, center or end, or spread with the
 * room between them.
 */
type LayoutJustify = 'start' | 'center' | 'end' | 'space-between';

/** Which child of a flank keeps its own width: the first (`start`) or the last (`end`). */
type FlankSide = 'start' | 'end';

/** The size of a text: the theme's `smallFontSize`, `fontSize` (`medium`) or `largeFontSize`. */
type TextSize = 'small' | 'medium' | 'large';

/** An option of a select, combo or autocomplete field. */
type FieldOption = {
  /** What the form gets, and the option's identity. */
  value: string;
  /** What the user sees: in the list, in the input, on a chip. */
  label: string;
  /** A second line in the list, dimmed. */
  description?: string;
  /** Cannot be picked; the keyboard skips it. */
  disabled?: boolean;
};

/**
 * Loads the options of an autocomplete field for the typed text; it filters itself. `signal` aborts
 * when a newer text comes, the list closes or the field goes away.
 */
type FieldOptionLoader = (query: string, signal: AbortSignal) => Promise<readonly FieldOption[]>;
