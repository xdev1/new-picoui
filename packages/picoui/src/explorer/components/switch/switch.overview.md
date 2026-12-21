# Switch

A yes or no drawn as a switch: a track with a thumb, in the accent while on. Everything else is the checkbox's.

## Live demo

```html live
<div class="app-form">
  <ui-switch label="Notifications" description="By email" checked></ui-switch>
  <ui-switch label="Share it with the team"></ui-switch>
  <ui-switch label="Not available" disabled></ui-switch>
</div>
```

## When to use

- A setting that works at once, without a save button: dark mode, notifications.
- A list of settings, each on or off by itself.

When not:

- A choice that counts only when a form is saved: a [checkbox](#checkbox).
- One out of two named options ("Monthly", "Yearly"): a segmented [radio group](#radio-group).

## Features

- **States**: on, off, disabled, and a description below the label. See [States](#switch/states).
- **Its value in the form**: like a checkbox's, its `value` while on. See [Value](#switch/value) and
  [In a form](#switch/in-a-form).
- **Required**: it must be on, with a message in the app's language. See
  [In another language](#switch/in-another-language).

## Keyboard

| Key   | What it does       |
| ----- | ------------------ |
| Space | Turns it on or off |

## Good to know

- For assistive tech it is a switch (`role="switch"`), not a checkbox.
- The label says what is on, not what the click does: "Notifications", not "Turn on notifications".
- The thumb moves without a transition where the user asked for reduced motion.
