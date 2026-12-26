# The avatar

- `AvatarElement` (`<ui-avatar>`): who or what something is about, as a small picture: a person in a list of
  members, the author of a message, a workspace. Only a display: no click, no menu, no role but an image's.
- What it shows, the first that there is:
  - The picture (`src`, an attribute, reflected), once it loads: it covers the avatar (`object-fit: cover`, the
    part `image`). One that fails to load is not shown, until `src` changes.
  - Its content (the default slot): an icon, for what has no initials to speak of (a channel, a group).
  - The initials of `name` (an attribute, reflected): the first letters of its first and its last word, as
    people's are written ("Mia van der Lindgren": "ML"), of one word its first two letters, in upper case. Its own
    rule: the initials of a label (the cockpit's, the app frame's: `shared/initials.ts`) are of its first two
    words.
- `size` (`AvatarSize`, reflected): `small` (`1.5em`: a table's row), `medium` (`2em`, the default), `large`
  (`3em`: a header), `extra-large` (`5em`: a profile). The initials are 40% of it. A step of the scale, never a
  free value.
- `shape` (`AvatarShape`, reflected): `circle` (the default: a person) or `square` (the theme's `borderRadius`:
  anything else, a workspace, a team).
- An invalid attribute (`size`, `shape`) is the default, an invalid property throws a `RangeError`.
- For assistive tech an image (`role="img"` of its internals) named by `name`; without a name it has no role
  and is hidden from them. Beside the name as a text, the app hides it itself (`aria-hidden="true"`): the name
  would be read twice.
- The look from the package's theme, no keys of its own: a light tint of the accent (14% of it on
  `backgroundColor`), the initials and an icon in the accent, a bit stronger. One color for all: none per person
  (a color made of a name says nothing, and not every one is readable). In forced colors a line around it.
  The part `avatar`. No texts.
- Inline, in the middle of its line, and never squeezed in a flex row (`flex: none`).
- Not in it: a dot for a state (who is online), a group of avatars that overlap, a color per name, a click of
  its own (a button around it), until a page needs them.
- React: `Avatar` (`name`, `src`, `size`, `shape`, `children`, `ref`); on the server nothing. Vue: `Avatar`, its
  default slot.
- Tests: `src/test/components/avatar/avatar.test.ts`, `src/test/react/avatar.test.tsx`,
  `src/test/vue/elements.test.ts`. Explorer: the page "Avatar" in "Data"
  (`src/explorer/components/avatar/avatar.md`, see "Pages written in Markdown").
