import type { MenuEntry, MenuSection, TopBarUser } from '../../index.js';

export { initialsOf, userMenuOf };

// What the top bar and the cockpit's sidebar share for the signed-in user.

// The first letters of the first two words (one word: its first two letters).
function initialsOf(name: string): string {
  const [first = '', second] = name.split(/[\s\-_/+&]+/).filter((word) => /\p{L}|\p{N}/u.test(word));

  return (second === undefined ? first.slice(0, 2) : `${first.charAt(0)}${second.charAt(0)}`).toUpperCase();
}

// The user's menu: the name (and the second line) as the heading of its first section.
function userMenuOf(user: TopBarUser, menu: readonly MenuEntry[]): MenuEntry[] {
  const [first, ...rest] = menu.map((entry): MenuSection => ('items' in entry ? entry : { items: [entry] }));
  const heading = user.detail === undefined ? user.name : `${user.name} · ${user.detail}`;

  return first === undefined || first.label !== undefined
    ? [{ label: heading, items: [] }, ...(first === undefined ? [] : [first]), ...rest]
    : [{ label: heading, items: first.items }, ...rest];
}
