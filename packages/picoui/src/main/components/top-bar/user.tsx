/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { MenuEntry, TopBarUser } from '../../index.js';
import { menuHeaderSlot, withMenuHeader } from '../shared/menu/menu-header.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { avatarOf, userHeaderCss, userHeaderOf, userHeaderSlotOf, userMenuOf };

// What the top bar and the cockpit share for the signed-in user.

// The user's picture, else the initials: the avatar element, under the tag of the element that shows it. Only
// decoration: what it is in names the user.
const avatarOf = (user: TopBarUser, tag: string): VElement =>
  h(tag, { class: 'avatar', name: user.name, src: user.avatar ?? '', 'aria-hidden': 'true' });

// The user's menu, with a header on top of it.
const userMenuOf = (user: TopBarUser, menu: readonly MenuEntry[]): readonly MenuEntry[] =>
  withMenuHeader(menu, { label: user.detail === undefined ? user.name : `${user.name}, ${user.detail}` });

// The slot of the header, for the app's own content in place of the avatar, the name and the detail. `slot`: passed on
// into the slot of an element inside, whose own fallback an assigned slot hides.
const userHeaderSlotOf = (user: TopBarUser, avatarTag: string, slot?: string): VElement => (
  <slot name="user-menu-header" slot={slot}>
    {avatarOf(user, avatarTag)}
    <span class="user-header-text">
      <span class="user-header-name">{user.name}</span>
      {user.detail === undefined ? null : <span class="user-header-detail">{user.detail}</span>}
    </span>
  </slot>
);

// The header: in the content of the menu button.
const userHeaderOf = (user: TopBarUser, avatarTag: string): VElement => (
  <div class="user-header" slot={menuHeaderSlot}>{userHeaderSlotOf(user, avatarTag)}</div>
);

const userHeaderCss = /* css */ `
  /* The user's avatar: 2em with the border of the button it is in. On the dark ground a stronger tint than the
     avatar's own, which is made for a page and would not show here. */
  .avatar::part(avatar) {
    width: calc(2em - 2px);
    height: calc(2em - 2px);
    background: color-mix(in srgb, var(--ui-accent-color) 35%, var(--ui-dark-background-color));
    color: var(--ui-text-color);
  }

  .user-header {
    display: flex;
    align-items: center;
    gap: 0.625em;
    padding: 0.5em;
    font-size: var(--ui-large-font-size);
    font-weight: 400;
    text-align: start;
  }

  .user-header-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    max-width: 18em;
  }

  .user-header-name,
  .user-header-detail {
    overflow: hidden;
    line-height: 1.4;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .user-header-name {
    font-size: var(--ui-font-size);
    font-weight: 600;
  }

  .user-header-detail {
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
  }
`;
