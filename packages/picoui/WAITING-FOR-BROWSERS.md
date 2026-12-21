# Waiting for the browsers

What picoui does in another way today because a platform feature is missing in at least one of the major browsers
(Chrome, Edge, Firefox, Safari), and what to do once all of them have it. The status of each is as of December 2026;
look again before starting.

## A custom element as a submit button

- **Missing:** a form-associated custom element cannot be a submit button. `form.requestSubmit(element)` and
  `new FormData(form, element)` throw a `TypeError`; the `submit` event of a form sent by `requestSubmit()` has no
  `submitter`; Enter in a field sends no submitter; the element never matches `:default`.
- **Today:** the button calls `form.requestSubmit()` without a submitter, and its `name` and `value` are its form
  value while that runs, so they are in the form's data; `submitter` stays `null`. Enter in a field clicks the
  form's first submit button, found by an internal key (`shared/implicit-submit.ts`); a native field (`<input>`)
  passes this package's buttons by (`api/elements/button/about.md`).
- **Then:** the button declares itself a submit button through its internals; no stand-in. `event.submitter` is the
  element, its `name` and `value` are sent, Enter in any field (also a native one) clicks it as the form's default
  button, without our own lookup, and the button matches `:default`. `formAction` and the other `form…` props of React's `<button>` become possible.
- **Status:** no spec text, no consensus.
  - [WICG/webcomponents #814](https://github.com/WICG/webcomponents/issues/814): `internals.submitButton = true`,
    since 2019.
  - [whatwg/html #11061](https://github.com/whatwg/html/issues/11061): `internals.type = 'submit'`.
  - [whatwg/html #12150](https://github.com/whatwg/html/issues/12150): "Platform-Provided Behaviors"
    (`internals.behaviors.button`); Stage 1, an implementer prototyping behind a flag; whether `event.submitter` and
    `FormData` accept the element is not said yet.

## One stylesheet for every server-rendered element of a kind

- **Missing:** Declarative Shadow DOM has no way to adopt a shared stylesheet: each server-rendered element has its
  whole CSS in a `<style>` of its template.
- **Today:** a `<style data-server-style>` per element, which the browser's element replaces by the shared adopted
  stylesheet (`AGENTS.md`, "Server rendering"; `TODO-SERVER-RENDERING.md`, "One stylesheet per page").
- **Then:** the server writes each stylesheet once per page and the templates refer to it; the takeover in the
  browser keeps the adopted stylesheet.
- **Status:** a proposal of Microsoft Edge: `<template shadowrootadoptedstylesheets>`, an origin trial in Chrome 148,
  since cut back and redesigned (now a `<link>` with an `import`). Nothing in Firefox and Safari.
  - [Explainer](https://microsoftedge.github.io/MSEdgeExplainers/ShadowDOM/explainer.html),
    [WICG/webcomponents #939](https://github.com/WICG/webcomponents/issues/939),
    [TAG review #1000](https://tag-github-bot.w3.org/gh/w3ctag/design-reviews/1000).

## ARIA references into a shadow root (Reference Target)

- **Missing:** an id inside a shadow root cannot be the target of an attribute outside it (`for`,
  `aria-labelledby`, `aria-describedby`, `popovertarget`).
- **Today:**
  - The tooltip puts its text on the trigger itself, as `aria-label` or `aria-description`, and hides its popup
    from assistive tech (`api/elements/tooltip/about.md`).
  - The data table puts a label of an own filter or editor beside the app's node in the light DOM, hidden, so
    `aria-labelledby` finds it (`api/elements/data-table/about.md`).
  - A `<label for>` outside a field names the element (its internals), not the inner `<input>`.
- **Then:** each shadow root names its reference target (`shadowRoot.referenceTarget`, and
  `shadowrootreferencetarget` in a server's template): a `<label for>` and `aria-*` point at the inner control; the
  tooltip's popup can be the trigger's `aria-describedby`.
- **Status:** on by default in Chrome and Edge 152; behind a flag in Firefox and Safari.
  - [Explainer](https://github.com/WICG/webcomponents/blob/gh-pages/proposals/reference-target-explainer.md),
    [whatwg/html #10995](https://github.com/whatwg/html/pull/10995).
