# Tooltip

A short text about a button or another control, shown while the pointer rests on it or the keyboard's focus is on it.

## Icon button

A button with only an icon gets its name from the tooltip: no `aria-label` of its own is needed.

```html example
<div class="app-buttons">
  <ui-tooltip text="New board">
    <ui-button type="button">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </ui-button>
  </ui-tooltip>
  <ui-tooltip text="Delete">
    <ui-button type="button" variant="subtle">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
      </svg>
    </ui-button>
  </ui-tooltip>
</div>
```

```tsx example
import { Button, Tooltip } from 'picoui/react';

function PlusIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </svg>
  );
}

function Example() {
  return (
    <>
      <Tooltip text="New board">
        <Button type="button">
          <PlusIcon />
        </Button>
      </Tooltip>{' '}
      <Tooltip text="Delete">
        <Button type="button" variant="subtle">
          <TrashIcon />
        </Button>
      </Tooltip>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { Button, Tooltip } from 'picoui/vue';
</script>

<template>
  <div class="app-buttons">
    <Tooltip text="New board">
      <Button type="button">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </Button>
    </Tooltip>
    <Tooltip text="Delete">
      <Button type="button" variant="subtle">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
        </svg>
      </Button>
    </Tooltip>
  </div>
</template>
```

## Description

A trigger with a text keeps its name: the tooltip is its description, which a screen reader reads after the name.

```html example
<div class="app-buttons">
  <ui-tooltip text="Sends the board to every member for approval. They have 14 days to answer.">
    <ui-button type="button" variant="primary">Submit</ui-button>
  </ui-tooltip>
  <ui-tooltip text="Ctrl S">
    <ui-button type="button">Save</ui-button>
  </ui-tooltip>
</div>
```

```tsx example
import { Button, Tooltip } from 'picoui/react';

<>
  <Tooltip text="Sends the board to every member for approval. They have 14 days to answer.">
    <Button type="button" variant="primary">
      Submit
    </Button>
  </Tooltip>{' '}
  <Tooltip text="Ctrl S">
    <Button type="button">Save</Button>
  </Tooltip>
</>;
```

```vue example
<script setup lang="ts">
import { Button, Tooltip } from 'picoui/vue';
</script>

<template>
  <div class="app-buttons">
    <Tooltip text="Sends the board to every member for approval. They have 14 days to answer.">
      <Button type="button" variant="primary">Submit</Button>
    </Tooltip>
    <Tooltip text="Ctrl S">
      <Button type="button">Save</Button>
    </Tooltip>
  </div>
</template>
```

## Several lines

A long text wraps into lines: the tooltip is at most `20em` wide. A line break in the text (`\n`, in markup `&#10;`)
starts a new line, e.g. for a shortcut. Still a few sentences at most; what is longer belongs in the page.

```html example
<div class="app-buttons">
  <ui-tooltip
    text="Archived boards are hidden from every list and from the search. Their members keep their access, and an administrator can restore a board within 30 days."
  >
    <ui-button type="button">Archive</ui-button>
  </ui-tooltip>
  <ui-tooltip text="Saves the board&#10;Ctrl S">
    <ui-button type="button" variant="primary">Save</ui-button>
  </ui-tooltip>
</div>
```

```tsx example
import { Button, Tooltip } from 'picoui/react';

<>
  <Tooltip text="Archived boards are hidden from every list and from the search. Their members keep their access, and an administrator can restore a board within 30 days.">
    <Button type="button">Archive</Button>
  </Tooltip>{' '}
  <Tooltip text={'Saves the board\nCtrl S'}>
    <Button type="button" variant="primary">
      Save
    </Button>
  </Tooltip>
</>;
```

```vue example
<script setup lang="ts">
import { Button, Tooltip } from 'picoui/vue';
</script>

<template>
  <div class="app-buttons">
    <Tooltip
      text="Archived boards are hidden from every list and from the search. Their members keep their access, and an administrator can restore a board within 30 days."
    >
      <Button type="button">Archive</Button>
    </Tooltip>
    <Tooltip :text="'Saves the board\nCtrl S'">
      <Button type="button" variant="primary">Save</Button>
    </Tooltip>
  </div>
</template>
```

## Any element

The trigger is the tooltip's first element, whatever it is; it should take the keyboard's focus, or only a mouse
reaches the text.

```html example
<p>
  The fee is 2.5% of the
  <ui-tooltip text="The sum of all positions before taxes."><a href="#tooltip/any-element">net amount</a></ui-tooltip>.
</p>
```

```tsx example
import { Tooltip } from 'picoui/react';

<p>
  The fee is 2.5% of the{' '}
  <Tooltip text="The sum of all positions before taxes.">
    <a href="#tooltip/any-element">net amount</a>
  </Tooltip>
  .
</p>;
```

```vue example
<script setup lang="ts">
import { Tooltip } from 'picoui/vue';
</script>

<template>
  <p>
    The fee is 2.5% of the
    <Tooltip text="The sum of all positions before taxes."><a href="#tooltip/any-element">net amount</a></Tooltip>.
  </p>
</template>
```
