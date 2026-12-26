# Tabs

A row or a column of tabs, and the panel of the selected one. Only that panel shows; the others keep their state.

## Live demo

```html live
<ui-tabs label="Settings">
  <ui-tab value="account">Account</ui-tab>
  <ui-tab value="security">Security</ui-tab>
  <ui-tab value="billing" disabled>Billing</ui-tab>
  <ui-tab-panel value="account">
    <ui-text-field label="Display name" value="Ada" style="max-width: 24rem"></ui-text-field>
  </ui-tab-panel>
  <ui-tab-panel value="security">Two-factor authentication is on.</ui-tab-panel>
  <ui-tab-panel value="billing">Invoices</ui-tab-panel>
</ui-tabs>
```

## When to use

- Views of the same thing, of which one is looked at at a time: a record's details, history and files.
- A few tabs with short labels, all of which fit in sight.

When not:

- Steps the user goes through in order: that is a wizard, not tabs.
- A navigation between pages: a [nav tree](#nav-tree) or a [top bar](#top-bar).
- Two or three modes of one view: a segmented [radio group](#radio-group).

## Features

- **Tabs and panels as markup**: paired by their `value`, in any order. See
  [Tabs and panels](#tabs/tabs-and-panels).
- **The selected tab**: `value`, and `change` for the user's choice. See [Selected tab](#tabs/selected-tab).
- **At the end**: the row of tabs at the end of its line. See [At the end](#tabs/at-the-end).
- **Vertical**: a column of tabs beside the panel. See [Vertical](#tabs/vertical).
- **In a form**: a submit that fails shows the tab of the first invalid field. See [In a form](#tabs/in-a-form).

## Keyboard

The tabs are one tab stop, the selected one.

| Key                     | What it does                                     |
| ----------------------- | ------------------------------------------------ |
| Arrow Left, Arrow Right | To the previous and the next tab, and selects it |
| Arrow Up, Arrow Down    | The same, in vertical tabs                       |
| Home, End               | To the first and the last tab                    |
| Tab                     | From the tab into its panel                      |

## Good to know

- An arrow key selects at once: a panel should show without a wait.
- The arrows go around the ends and past disabled tabs.
- The panels that do not show stay in the DOM: what was typed in them is still there.
- `change` fires for the user's choice only, not for a `value` the app sets.
