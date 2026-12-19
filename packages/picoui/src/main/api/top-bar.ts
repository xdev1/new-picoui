import type { IconContent } from './icon.js';
import type { MenuEntry } from './menu.js';

export type { TopBarAction, TopBarUser };

/**
 * A button at the end of the top bar: an icon with a tooltip. With `menu` it opens that menu, else
 * a click calls `onSelect`.
 */
type TopBarAction = {
  id: string;
  /** The tooltip and the name for assistive tech. */
  label: string;
  /** In the text color. */
  icon: IconContent;
  onSelect?: () => void;
  menu?: readonly MenuEntry[];
  /** In the cockpit's narrow layout: in its head line, not in the drawer. */
  pinned?: boolean;
};

/**
 * The signed-in user of the top bar: an avatar at its end (the picture, else the name's initials).
 */
type TopBarUser = {
  name: string;
  /** A second line (e.g. a role, an email address), on top of the user's menu. */
  detail?: string;
  /** The URL of a picture. */
  avatar?: string;
  /**
   * In the cockpit's narrow layout: the avatar (with the user's menu) in its head line, not in the
   * drawer.
   */
  pinned?: boolean;
};
