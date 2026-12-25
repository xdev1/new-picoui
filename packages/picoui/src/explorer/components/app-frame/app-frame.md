# App frame

The frame of an app inside a larger one: a header with its title, its modules as tabs and a breadcrumb, and the app's
content below. It fills its container, whose height the app gives.

## Modules

The `modules` are the tabs: a link each, or a folder of links (`children`), a tab with a menu. A click fires `navigate`
(React: `onNavigate`, Vue: `@navigate`); the app's router takes the `href` and sets the `active` module.

```html example
<div class="app-window">
  <ui-app-frame heading="Board Manager" active="overview">
    <main class="app-page">/</main>
  </ui-app-frame>
</div>
```

```ts example
import 'picoui/app-frame';

import { modules, moduleOf } from './data.js';

const frame = document.querySelector('ui-app-frame')!;
const page = document.querySelector('main')!;

frame.modules = modules;

frame.addEventListener('navigate', (event) => {
  event.preventDefault();
  frame.active = moduleOf(event.detail.href);
  page.textContent = event.detail.href;
});
```

```tsx example
import { useState } from 'react';

import { AppFrame } from 'picoui/react';

import { modules, moduleOf } from './data.js';

function Example() {
  const [href, setHref] = useState('/');

  return (
    <div className="app-window">
      <AppFrame heading="Board Manager" modules={modules} active={moduleOf(href)} onNavigate={setHref}>
        <main className="app-page">{href}</main>
      </AppFrame>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { AppFrame } from 'picoui/vue';

import { modules, moduleOf } from './data.js';

const path = ref('/');
</script>

<template>
  <div class="app-window">
    <AppFrame
      heading="Board Manager"
      :modules="modules"
      :active="moduleOf(path)"
      @navigate="(href) => (path = href)"
    >
      <main class="app-page">{{ path }}</main>
    </AppFrame>
  </div>
</template>
```

## Breadcrumb

The `crumbs` follow "Home", which leads to `home-href`; the last one is the current page. Without any, it is the app's
start page: only "Home".

```html example
<div class="app-window">
  <ui-app-frame heading="Board Manager" active="boards">
    <main class="app-page">/boards/supervisory/meeting</main>
  </ui-app-frame>
</div>
```

```ts example
import 'picoui/app-frame';

import { crumbsOf, modules, moduleOf } from './data.js';

const frame = document.querySelector('ui-app-frame')!;
const page = document.querySelector('main')!;

frame.modules = modules;
frame.crumbs = crumbsOf('/boards/supervisory/meeting');

frame.addEventListener('navigate', (event) => {
  const { href } = event.detail;

  event.preventDefault();
  frame.active = moduleOf(href);
  frame.crumbs = crumbsOf(href);
  page.textContent = href;
});
```

```tsx example
import { useState } from 'react';

import { AppFrame } from 'picoui/react';

import { crumbsOf, modules, moduleOf } from './data.js';

function Example() {
  const [href, setHref] = useState('/boards/supervisory/meeting');

  return (
    <div className="app-window">
      <AppFrame
        heading="Board Manager"
        modules={modules}
        active={moduleOf(href)}
        crumbs={crumbsOf(href)}
        onNavigate={setHref}
      >
        <main className="app-page">{href}</main>
      </AppFrame>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { AppFrame } from 'picoui/vue';

import { crumbsOf, modules, moduleOf } from './data.js';

const path = ref('/boards/supervisory/meeting');
</script>

<template>
  <div class="app-window">
    <AppFrame
      heading="Board Manager"
      :modules="modules"
      :active="moduleOf(path)"
      :crumbs="crumbsOf(path)"
      @navigate="(href) => (path = href)"
    >
      <main class="app-page">{{ path }}</main>
    </AppFrame>
  </div>
</template>
```

## Without a breadcrumb

An app without pages below its modules has no use for a breadcrumb: `hide-breadcrumb` leaves it out.

```html example
<div class="app-window">
  <ui-app-frame heading="Board Manager" active="boards" hide-breadcrumb>
    <main class="app-page">/boards</main>
  </ui-app-frame>
</div>
```

```ts example
import 'picoui/app-frame';

import { modules, moduleOf } from './data.js';

const frame = document.querySelector('ui-app-frame')!;
const page = document.querySelector('main')!;

frame.modules = modules;

frame.addEventListener('navigate', (event) => {
  const { href } = event.detail;

  event.preventDefault();
  frame.active = moduleOf(href);
  page.textContent = href;
});
```

```tsx example
import { useState } from 'react';

import { AppFrame } from 'picoui/react';

import { modules, moduleOf } from './data.js';

function Example() {
  const [href, setHref] = useState('/boards');

  return (
    <div className="app-window">
      <AppFrame heading="Board Manager" modules={modules} active={moduleOf(href)} hideBreadcrumb onNavigate={setHref}>
        <main className="app-page">{href}</main>
      </AppFrame>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { AppFrame } from 'picoui/vue';

import { modules, moduleOf } from './data.js';

const href = ref('/boards');
</script>

<template>
  <div class="app-window">
    <AppFrame
      heading="Board Manager"
      :modules="modules"
      :active="moduleOf(href)"
      hide-breadcrumb
      @navigate="(to) => (href = to)"
    >
      <main class="app-page">{{ href }}</main>
    </AppFrame>
  </div>
</template>
```

## Back and Forward

`back` and `forward` say whether there is a step in the history, and to which `page`. The events `back` and `forward`
(React: `onBack`, `onForward`, Vue: `@back`, `@forward`) take it. With both `null`, there are no such buttons.

```html example
<div class="app-window">
  <ui-app-frame heading="Board Manager">
    <main class="app-page"></main>
  </ui-app-frame>
</div>
```

```ts example
import 'picoui/app-frame';

import { modules, moduleOf } from './data.js';

const frame = document.querySelector('ui-app-frame')!;
const page = document.querySelector('main')!;

let history = ['/', '/boards', '/meetings'];
let index = 1;

function show() {
  const back = history[index - 1];
  const forward = history[index + 1];

  frame.active = moduleOf(history[index]!);
  frame.back = back === undefined ? null : { page: back };
  frame.forward = forward === undefined ? null : { page: forward };
  page.textContent = history[index]!;
}

frame.modules = modules;

frame.addEventListener('navigate', (event) => {
  event.preventDefault();
  history = [...history.slice(0, index + 1), event.detail.href];
  index++;
  show();
});

frame.addEventListener('back', (event) => {
  event.preventDefault();
  index--;
  show();
});

frame.addEventListener('forward', (event) => {
  event.preventDefault();
  index++;
  show();
});

show();
```

```tsx example
import { useState } from 'react';

import { AppFrame } from 'picoui/react';

import { modules, moduleOf } from './data.js';

function Example() {
  const [history, setHistory] = useState(['/', '/boards', '/meetings']);
  const [index, setIndex] = useState(1);

  const href = history[index]!;
  const back = history[index - 1];
  const forward = history[index + 1];

  return (
    <div className="app-window">
      <AppFrame
        heading="Board Manager"
        modules={modules}
        active={moduleOf(href)}
        back={back === undefined ? null : { page: back }}
        forward={forward === undefined ? null : { page: forward }}
        onNavigate={(next) => {
          setHistory([...history.slice(0, index + 1), next]);
          setIndex(index + 1);
        }}
        onBack={() => setIndex(index - 1)}
        onForward={() => setIndex(index + 1)}
      >
        <main className="app-page">{href}</main>
      </AppFrame>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { computed, ref } from 'vue';

import { AppFrame } from 'picoui/vue';

import { modules, moduleOf } from './data.js';

const history = ref(['/', '/boards', '/meetings']);
const index = ref(1);

const path = computed(() => history.value[index.value]!);

// The page a step leads to; `null`: there is no such step.
const stepTo = (target: number) => {
  const page = history.value[target];

  return page === undefined ? null : { page };
};

function navigate(href: string) {
  history.value = [...history.value.slice(0, index.value + 1), href];
  index.value++;
}
</script>

<template>
  <div class="app-window">
    <AppFrame
      heading="Board Manager"
      :modules="modules"
      :active="moduleOf(path)"
      :back="stepTo(index - 1)"
      :forward="stepTo(index + 1)"
      @navigate="navigate"
      @back="index--"
      @forward="index++"
    >
      <main class="app-page">{{ path }}</main>
    </AppFrame>
  </div>
</template>
```

## Closable

With `closable` the header's line ends with a close button, for an app that can be closed where it is shown, like a
task of a cockpit. The frame closes nothing itself: a click fires `close` (React: `onClose`, Vue: `@close`).

```html example
<div class="app-window">
  <ui-app-frame heading="Board Manager" closable>
    <ui-text></ui-text>
  </ui-app-frame>
</div>
```

```ts example
import 'picoui/app-frame';
import 'picoui/text';

const frame = document.querySelector('ui-app-frame')!;
const note = document.querySelector('ui-text')!;

frame.addEventListener('close', () => {
  note.textContent = 'The app would close now.';
});
```

```tsx example
import { useState } from 'react';

import { AppFrame, Text } from 'picoui/react';

function Example() {
  const [note, setNote] = useState('');

  return (
    <div className="app-window">
      <AppFrame
        heading="Board Manager"
        closable
        onClose={() => setNote('The app would close now.')}
      >
        <Text>{note}</Text>
      </AppFrame>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { AppFrame, Text } from 'picoui/vue';

const note = ref('');
</script>

<template>
  <div class="app-window">
    <AppFrame heading="Board Manager" closable @close="note = 'The app would close now.'">
      <Text>{{ note }}</Text>
    </AppFrame>
  </div>
</template>
```

## Icon, switcher and end

The slot `icon` is before the title. With a `switcher` the title is a menu of the other apps. The slot `end` is at the
end of the line, e.g. for a user menu.

```html example
<div class="app-window">
  <ui-app-frame heading="Board Manager" active-switcher-item="board-manager">
    <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M4 9h8M12 15h8M12 4v16" />
    </svg>
    <ui-button slot="end" size="small">Feedback</ui-button>
    <main class="app-page">/</main>
  </ui-app-frame>
</div>
```

```ts example
import 'picoui/app-frame';
import 'picoui/button';

const frame = document.querySelector('ui-app-frame')!;
const page = document.querySelector('main')!;

frame.switcher = [
  {
    id: 'board-manager',
    label: 'Board Manager',
    href: '/',
  },
  {
    id: 'human-resources',
    label: 'Human Resources',
    href: '/human-resources',
  },
  {
    id: 'time-tracker',
    label: 'Time Tracker',
    href: '/time-tracker',
  },
];

frame.addEventListener('navigate', (event) => {
  event.preventDefault();
  page.textContent = event.detail.href;
});
```

```tsx example
import { useState } from 'react';

import type { AppFrameLink } from 'picoui/react';
import { AppFrame, Button } from 'picoui/react';

const switcher: AppFrameLink[] = [
  {
    id: 'board-manager',
    label: 'Board Manager',
    href: '/',
  },
  {
    id: 'human-resources',
    label: 'Human Resources',
    href: '/human-resources',
  },
  {
    id: 'time-tracker',
    label: 'Time Tracker',
    href: '/time-tracker',
  },
];

function Example() {
  const [href, setHref] = useState('/');

  return (
    <div className="app-window">
      <AppFrame
        heading="Board Manager"
        switcher={switcher}
        activeSwitcherItem="board-manager"
        onNavigate={setHref}
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <path d="M4 9h8M12 15h8M12 4v16" />
          </svg>
        }
        end={<Button size="small">Feedback</Button>}
      >
        <main className="app-page">{href}</main>
      </AppFrame>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { AppFrameLink } from 'picoui/vue';
import { AppFrame, Button } from 'picoui/vue';

const path = ref('/');

const switcher: AppFrameLink[] = [
  {
    id: 'board-manager',
    label: 'Board Manager',
    href: '/',
  },
  {
    id: 'human-resources',
    label: 'Human Resources',
    href: '/human-resources',
  },
  {
    id: 'time-tracker',
    label: 'Time Tracker',
    href: '/time-tracker',
  },
];
</script>

<template>
  <div class="app-window">
    <AppFrame
      heading="Board Manager"
      :switcher="switcher"
      active-switcher-item="board-manager"
      @navigate="(href) => (path = href)"
    >
      <template #icon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M4 9h8M12 15h8M12 4v16" />
        </svg>
      </template>
      <template #end><Button size="small">Feedback</Button></template>
      <main class="app-page">{{ path }}</main>
    </AppFrame>
  </div>
</template>
```

## Navigation at the start

With `nav="tree"` the icon, the title and the modules are in a column at the frame's start, a folder opens and closes,
and the header's line starts with the breadcrumb. The button at the column's bottom makes it a rail of the modules'
icons (`collapsed`, then `toggle`): then the title is before the breadcrumb. In a frame narrower than `64em` it is
always a rail, below `45em` the tabs' narrow header takes over.

```html example
<div class="app-window">
  <ui-app-frame heading="Board Manager" nav="tree" active="members">
    <main class="app-page">/members</main>
  </ui-app-frame>
</div>
```

```ts example
import 'picoui/app-frame';

import { crumbsOf, modules, moduleOf } from './data.js';

const frame = document.querySelector('ui-app-frame')!;
const page = document.querySelector('main')!;

frame.modules = modules;
frame.crumbs = crumbsOf('/members');

frame.addEventListener('navigate', (event) => {
  const { href } = event.detail;

  event.preventDefault();
  frame.active = moduleOf(href);
  frame.crumbs = crumbsOf(href);
  page.textContent = href;
});
```

```tsx example
import { useState } from 'react';

import { AppFrame } from 'picoui/react';

import { crumbsOf, modules, moduleOf } from './data.js';

function Example() {
  const [href, setHref] = useState('/members');
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="app-window">
      <AppFrame
        heading="Board Manager"
        nav="tree"
        collapsed={collapsed}
        onToggle={setCollapsed}
        modules={modules}
        active={moduleOf(href)}
        crumbs={crumbsOf(href)}
        onNavigate={setHref}
      >
        <main className="app-page">{href}</main>
      </AppFrame>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { AppFrame } from 'picoui/vue';

import { crumbsOf, modules, moduleOf } from './data.js';

const path = ref('/members');
const collapsed = ref(false);
</script>

<template>
  <div class="app-window">
    <AppFrame
      v-model:collapsed="collapsed"
      heading="Board Manager"
      nav="tree"
      :modules="modules"
      :active="moduleOf(path)"
      :crumbs="crumbsOf(path)"
      @navigate="(href) => (path = href)"
    >
      <main class="app-page">{{ path }}</main>
    </AppFrame>
  </div>
</template>
```

## Navigation as a rail

With `nav="rail"` the modules are always a rail of their icons at the frame's start, their names as tooltips, a folder
a menu: for a few modules with clear icons, or a frame inside another one with a sidebar. The icon on top opens it
over the content, with the names, until a module is chosen.
The title is the breadcrumb's first entry, in place of "Home".
Below `45em` the tabs' narrow header takes over.

```html example
<div class="app-window">
  <ui-app-frame heading="Board Manager" nav="rail" active="members">
    <main class="app-page">/members</main>
  </ui-app-frame>
</div>
```

```ts example
import 'picoui/app-frame';

import { crumbsOf, modules, moduleOf } from './data.js';

const frame = document.querySelector('ui-app-frame')!;
const page = document.querySelector('main')!;

frame.modules = modules;
frame.crumbs = crumbsOf('/members');

frame.addEventListener('navigate', (event) => {
  const { href } = event.detail;

  event.preventDefault();
  frame.active = moduleOf(href);
  frame.crumbs = crumbsOf(href);
  page.textContent = href;
});
```

```tsx example
import { useState } from 'react';

import { AppFrame } from 'picoui/react';

import { crumbsOf, modules, moduleOf } from './data.js';

function Example() {
  const [href, setHref] = useState('/members');

  return (
    <div className="app-window">
      <AppFrame
        heading="Board Manager"
        nav="rail"
        modules={modules}
        active={moduleOf(href)}
        crumbs={crumbsOf(href)}
        onNavigate={setHref}
      >
        <main className="app-page">{href}</main>
      </AppFrame>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { AppFrame } from 'picoui/vue';

import { crumbsOf, modules, moduleOf } from './data.js';

const path = ref('/members');
</script>

<template>
  <div class="app-window">
    <AppFrame
      heading="Board Manager"
      nav="rail"
      :modules="modules"
      :active="moduleOf(path)"
      :crumbs="crumbsOf(path)"
      @navigate="(href) => (path = href)"
    >
      <main class="app-page">{{ path }}</main>
    </AppFrame>
  </div>
</template>
```

## Navigation as a minimal rail

With `nav="rail-minimal"` the rail has only the modules: the app's icon and title are an entry of the breadcrumb like
any other, the first one.

```html example
<div class="app-window">
  <ui-app-frame heading="Board Manager" nav="rail-minimal" active="members">
    <main class="app-page">/members</main>
  </ui-app-frame>
</div>
```

```ts example
import 'picoui/app-frame';

import { crumbsOf, modules, moduleOf } from './data.js';

const frame = document.querySelector('ui-app-frame')!;
const page = document.querySelector('main')!;

frame.modules = modules;
frame.crumbs = crumbsOf('/members');

frame.addEventListener('navigate', (event) => {
  const { href } = event.detail;

  event.preventDefault();
  frame.active = moduleOf(href);
  frame.crumbs = crumbsOf(href);
  page.textContent = href;
});
```

```tsx example
import { useState } from 'react';

import { AppFrame } from 'picoui/react';

import { crumbsOf, modules, moduleOf } from './data.js';

function Example() {
  const [href, setHref] = useState('/members');

  return (
    <div className="app-window">
      <AppFrame
        heading="Board Manager"
        nav="rail-minimal"
        modules={modules}
        active={moduleOf(href)}
        crumbs={crumbsOf(href)}
        onNavigate={setHref}
      >
        <main className="app-page">{href}</main>
      </AppFrame>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { AppFrame } from 'picoui/vue';

import { crumbsOf, modules, moduleOf } from './data.js';

const path = ref('/members');
</script>

<template>
  <div class="app-window">
    <AppFrame
      heading="Board Manager"
      nav="rail-minimal"
      :modules="modules"
      :active="moduleOf(path)"
      :crumbs="crumbsOf(path)"
      @navigate="(href) => (path = href)"
    >
      <main class="app-page">{{ path }}</main>
    </AppFrame>
  </div>
</template>
```

## Navigation by the width

With `nav="auto"` the frame shows the column where it fits open (from `64em` of its own width), else the tabs. Make
the window narrower to see it switch.

```html example
<div class="app-window">
  <ui-app-frame heading="Board Manager" nav="auto" active="members">
    <main class="app-page">/members</main>
  </ui-app-frame>
</div>
```

```ts example
import 'picoui/app-frame';

import { crumbsOf, modules, moduleOf } from './data.js';

const frame = document.querySelector('ui-app-frame')!;
const page = document.querySelector('main')!;

frame.modules = modules;
frame.crumbs = crumbsOf('/members');

frame.addEventListener('navigate', (event) => {
  const { href } = event.detail;

  event.preventDefault();
  frame.active = moduleOf(href);
  frame.crumbs = crumbsOf(href);
  page.textContent = href;
});
```

```tsx example
import { useState } from 'react';

import { AppFrame } from 'picoui/react';

import { crumbsOf, modules, moduleOf } from './data.js';

function Example() {
  const [href, setHref] = useState('/members');
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="app-window">
      <AppFrame
        heading="Board Manager"
        nav="auto"
        collapsed={collapsed}
        onToggle={setCollapsed}
        modules={modules}
        active={moduleOf(href)}
        crumbs={crumbsOf(href)}
        onNavigate={setHref}
      >
        <main className="app-page">{href}</main>
      </AppFrame>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { AppFrame } from 'picoui/vue';

import { crumbsOf, modules, moduleOf } from './data.js';

const path = ref('/members');
const collapsed = ref(false);
</script>

<template>
  <div class="app-window">
    <AppFrame
      v-model:collapsed="collapsed"
      heading="Board Manager"
      nav="auto"
      :modules="modules"
      :active="moduleOf(path)"
      :crumbs="crumbsOf(path)"
      @navigate="(href) => (path = href)"
    >
      <main class="app-page">{{ path }}</main>
    </AppFrame>
  </div>
</template>
```

## Narrow

In a narrow frame the modules are one menu. On a phone the header is one row, and the page before the current one takes
the place of the breadcrumb.

```html example
<div class="app-window" style="width: 24rem">
  <ui-app-frame heading="Board Manager" active="boards">
    <main class="app-page">/boards/supervisory</main>
  </ui-app-frame>
</div>
```

```ts example
import 'picoui/app-frame';

import { crumbsOf, modules, moduleOf } from './data.js';

const frame = document.querySelector('ui-app-frame')!;
const page = document.querySelector('main')!;

frame.modules = modules;
frame.crumbs = crumbsOf('/boards/supervisory');

frame.addEventListener('navigate', (event) => {
  const { href } = event.detail;

  event.preventDefault();
  frame.active = moduleOf(href);
  frame.crumbs = crumbsOf(href);
  page.textContent = href;
});
```

```tsx example
import { useState } from 'react';

import { AppFrame } from 'picoui/react';

import { crumbsOf, modules, moduleOf } from './data.js';

function Example() {
  const [href, setHref] = useState('/boards/supervisory');

  return (
    <div className="app-window" style={{ width: '24rem' }}>
      <AppFrame
        heading="Board Manager"
        modules={modules}
        active={moduleOf(href)}
        crumbs={crumbsOf(href)}
        onNavigate={setHref}
      >
        <main className="app-page">{href}</main>
      </AppFrame>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { AppFrame } from 'picoui/vue';

import { crumbsOf, modules, moduleOf } from './data.js';

const path = ref('/boards/supervisory');
</script>

<template>
  <div class="app-window" style="width: 24rem">
    <AppFrame
      heading="Board Manager"
      :modules="modules"
      :active="moduleOf(path)"
      :crumbs="crumbsOf(path)"
      @navigate="(href) => (path = href)"
    >
      <main class="app-page">{{ path }}</main>
    </AppFrame>
  </div>
</template>
```

## In another language

Its own texts, e.g. the first crumb and the names of the buttons Back and Forward, are in the language of the app root;
the labels are the app's. `germanI18n` is the app's `I18nAdapter`, here with the messages of `picoui/locales/de.json`.

```html example
<ui-app-root>
  <div class="app-window">
    <ui-app-frame heading="Gremienverwaltung" active="boards">
      <main class="app-page">Aufsichtsrat</main>
    </ui-app-frame>
  </div>
</ui-app-root>
```

```ts example
import 'picoui/app-frame';
import 'picoui/app-root';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

const frame = document.querySelector('ui-app-frame')!;

frame.modules = [
  {
    id: 'overview',
    label: 'Übersicht',
    href: '/',
  },
  {
    id: 'boards',
    label: 'Gremien',
    href: '/boards',
  },
];

frame.crumbs = [{
  label: 'Gremien',
  href: '/boards',
}, { label: 'Aufsichtsrat', href: '/boards/supervisory' }];
frame.back = { page: 'Übersicht' };
frame.addEventListener('navigate', (event) => event.preventDefault());
```

```tsx example
import type { AppFrameCrumb, AppFrameModule } from 'picoui/react';
import { AppFrame, AppRoot } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

const modules: AppFrameModule[] = [
  {
    id: 'overview',
    label: 'Übersicht',
    href: '/',
  },
  {
    id: 'boards',
    label: 'Gremien',
    href: '/boards',
  },
];

const crumbs: AppFrameCrumb[] = [{ label: 'Gremien', href: '/boards' }, {
  label: 'Aufsichtsrat',
  href: '/boards/supervisory',
}];

function Example() {
  return (
    <AppRoot i18n={germanI18n}>
      <div className="app-window">
        <AppFrame
          heading="Gremienverwaltung"
          modules={modules}
          active="boards"
          crumbs={crumbs}
          back={{ page: 'Übersicht' }}
          onNavigate={() => {}}
        >
          <main className="app-page">Aufsichtsrat</main>
        </AppFrame>
      </div>
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import type { AppFrameCrumb, AppFrameModule } from 'picoui/vue';
import { AppFrame, AppRoot } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';

const modules: AppFrameModule[] = [
  {
    id: 'overview',
    label: 'Übersicht',
    href: '/',
  },
  {
    id: 'boards',
    label: 'Gremien',
    href: '/boards',
  },
];

const crumbs: AppFrameCrumb[] = [{
  label: 'Gremien',
  href: '/boards',
}, { label: 'Aufsichtsrat', href: '/boards/supervisory' }];
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <div class="app-window">
      <AppFrame
        heading="Gremienverwaltung"
        :modules="modules"
        active="boards"
        :crumbs="crumbs"
        :back="{ page: 'Übersicht' }"
        @navigate="() => {}"
      >
        <main class="app-page">Aufsichtsrat</main>
      </AppFrame>
    </div>
  </AppRoot>
</template>
```
