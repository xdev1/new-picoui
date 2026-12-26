# Avatar

Who or what something is about, as a small picture: a person's photo, else the initials of the name; an icon for a thing
that has no initials to speak of. In lists of people, beside a message, in a header.

## Live demo

```html live
<ui-cluster>
  <ui-avatar name="Priya Nair" size="small"></ui-avatar>
  <ui-avatar name="Tom Okafor"></ui-avatar>
  <ui-avatar name="Mia Lindgren" size="large"></ui-avatar>
  <ui-avatar name="Acme" shape="square" size="large"></ui-avatar>
  <ui-avatar name="Alex Morgan" size="extra-large"></ui-avatar>
</ui-cluster>
```

## When to use

- A person in a list or a table: members, contacts, the people of a chat.
- Who wrote or did something: beside a message, a comment, an entry of a history.
- A thing with a name: a workspace, a team, a channel.

When not:

- A state or a count: a [badge](#badge).
- An icon that says what a button does: the [button](#buttons) with its icon.

## Features

- **Initials**: from the name, without a picture. See [Initials](#avatar/initials).
- **Pictures**: a photo, with the initials while it does not load. See [Pictures](#avatar/pictures).
- **Sizes**: four, from a table's row to a profile. See [Sizes](#avatar/sizes).
- **Shapes**: a circle for people, a square for anything else. See [Shapes](#avatar/shapes).
- **Icons**: own content in place of the initials. See [Icons](#avatar/icons).

## Good to know

- Screen readers read the name, as an image's. Beside the name as a text, hide the avatar from them
  (`aria-hidden="true"`), or the name is read twice.
- Every avatar has the same color: a color made of a name would say nothing.
- It is only a picture. To make it open something, put it into a button.
