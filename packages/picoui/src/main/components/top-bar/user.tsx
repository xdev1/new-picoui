/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { MenuEntry, TopBarUser } from '../../index.js';
import { menuHeaderSlot, withMenuHeader } from '../shared/menu/menu-header.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { avatarOf, initialsOf, userHeaderCss, userHeaderOf, userHeaderSlotOf, userMenuOf };

// What the top bar and the cockpit share for the signed-in user.

// The first letters of the first two words (one word: its first two letters).
function initialsOf(name: string): string {
  const [first = '', second] = name.split(/[\s\-_/+&]+/).filter((word) => /\p{L}|\p{N}/u.test(word));

  return (second === undefined ? first.slice(0, 2) : `${first.charAt(0)}${second.charAt(0)}`).toUpperCase();
}

// The user's picture, else the initials.
const avatarOf = (user: TopBarUser): VElement =>
  user.avatar === undefined
    ? <span class="avatar" aria-hidden="true">{initialsOf(user.name)}</span>
    : <img class="avatar" src={user.avatar} alt="" />;

// The user's menu, with a header on top of it.
const userMenuOf = (user: TopBarUser, menu: readonly MenuEntry[]): readonly MenuEntry[] =>
  withMenuHeader(menu, { label: user.detail === undefined ? user.name : `${user.name}, ${user.detail}` });

// The slot of the header, for the app's own content in place of the avatar, the name and the detail. `slot`: passed on
// into the slot of an element inside, whose own fallback an assigned slot hides.
const userHeaderSlotOf = (user: TopBarUser, slot?: string): VElement => (
  <slot name="user-menu-header" slot={slot}>
    {avatarOf(user)}
    <span class="user-header-text">
      <span class="user-header-name">{user.name}</span>
      {user.detail === undefined ? null : <span class="user-header-detail">{user.detail}</span>}
    </span>
  </slot>
);

// The header: in the content of the menu button.
const userHeaderOf = (user: TopBarUser): VElement => (
  <div class="user-header" slot={menuHeaderSlot}>{userHeaderSlotOf(user)}</div>
);

const userHeaderCss = /* css */ `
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
