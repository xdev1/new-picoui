# Card button

A card that is one button: an icon, a title and a short description. A way into a part of an app: the entries of a start
page, the subjects of an administration.

## Live demo

```html live
<ui-grid min-column-width="15em">
  <ui-card-button heading="Members" description="Add people and set their roles." href="#card-button">
    <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7" r="4" /><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9" /></svg>
  </ui-card-button>
  <ui-card-button heading="Billing" description="Invoices, the plan and the payment method." href="#card-button">
    <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 10h18M7 15h2" /></svg>
    <ui-badge slot="end" tone="warning">2 open</ui-badge>
  </ui-card-button>
  <ui-card-button heading="Audit log" description="Who changed what, and when."></ui-card-button>
</ui-grid>
```

## When to use

- The ways into the parts of an app, side by side: a start page, an overview, the subjects of settings.
- A choice between a few things that each need a line of explanation.

When not:

- Content with controls of its own (buttons, fields, links): a [card](#card).
- An action in a row of actions: a [button](#buttons).
- A link in a text: a [link](#link).
- Many entries, or entries in a hierarchy: a [nav tree](#nav-tree).

## Features

- **Icons**: the app's icon, else the heading's initials. See [Icons](#card-button/icons).
- **Badges**: something at the end of the title's line, e.g. a count. See [Badges](#card-button/badges).
- **Router**: a click on a card button with an `href` asks the app's router first. See [Router](#card-button/router).
- **Plain buttons**: without an `href`, a click is the app's. See [Actions](#card-button/actions).
- **Disabled**: a card button that cannot be used. See [Disabled](#card-button/disabled).

## Good to know

- A card button is a button, not a link: the browser shows no address for it, and it cannot be opened in a new tab.
- Screen readers read the heading as its name, and the description and the badge as its description.
- The card buttons of a grid's row are equally high. The grid is the app's, e.g. a [grid](#layout/grid) of the layout elements.
- The description shows at most two lines.
