# Inputs

The fields for typed values: a text, several lines of text, an email address, a password and a number. Each one brings
its label, its description and its messages, and is a field of the `<form>` around it.

## Live demo

```html live
<div class="app-form">
  <ui-text-field label="Name" placeholder="Jane Doe" clearable></ui-text-field>
  <ui-email-field label="Email" value="jane@example.com"></ui-email-field>
  <ui-password-field label="Password" value="secret"></ui-password-field>
  <ui-number-field label="Amount" description="From 0 to 10,000" min="0" max="10000" step="0.5" value="1250"></ui-number-field>
  <ui-textarea-field label="Message" rows="2" max-rows="6"></ui-textarea-field>
</div>
```

## When to use

- A value the user types, of any length: a name, a comment, an amount.
- A text field for one line, a textarea for several, an email or a password field for what their names say, a number
  field for a number in the user's own format.

When not:

- A value out of a list: a select, a combo or an autocomplete field, see [Choices](#choices).
- A date or a time: the [date field](#date-field).
- A yes or no: a [checkbox](#checkbox) or a [switch](#switch).

## Features

- **Like an `<input>`**: `value`, `name`, `required`, `disabled`, `readonly`, `minlength`, `maxlength`, and the form's
  validity members. See [Text field](#inputs/text-field) and [Value](#inputs/value).
- **Messages when they help**: nothing while the field is untouched, the message after the user left it or on a
  submit. See [Validation](#inputs/validation).
- **Errors of the app**: a message of the server or of a schema, shown at once. See
  [Errors of the app](#inputs/errors-of-the-app) and [Schema validation](#inputs/schema-validation).
- **Clear button and start**: a button that empties a text field, and content before its input, e.g. a currency. See
  [Clear button and start](#inputs/clear-button-and-start).
- **A textarea that grows** with its text, between a least and a most number of lines. See
  [Textarea](#inputs/textarea).
- **Email and password**: an address checked by the HTML standard's rule, a password with a button that shows it. See
  [Email](#inputs/email) and [Password](#inputs/password).
- **Numbers in the user's format**: `1,234.5` in English, `1.234,5` in German, with optional step buttons. See
  [Number](#inputs/number).

## Keyboard

| Key                  | What it does                                                  |
| -------------------- | ------------------------------------------------------------- |
| Enter                | Submits the form; in a textarea a new line                    |
| Arrow Up, Arrow Down | In a number field: a step up and down (by 1 without a `step`) |

## Good to know

- `autocomplete` is `off` by default, also in the email and the password field: a login form sets `current-password`,
  or a password manager may not offer its password.
- A number field's `value` is a number or `null`, never a text; the form gets the plain number (`1234.5`).
- `step` of a number field is only what the arrows add: it is no rule for the value.
- A disabled or read-only field is not validated.
