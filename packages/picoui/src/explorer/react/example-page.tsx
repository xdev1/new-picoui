import type { ComponentType } from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { examplePages, pageOverviews } from '../../../.generated/examples/pages.js';
import { AppRoot } from '../../main/react/index.js';
import type { ExampleDocument } from '../example-block.js';
import type { ExplorerStack } from '../stack.js';
import { mountVueExample } from '../vue/mount-vue-example.js';
import './example-page.css';

export { ExamplePage, hasExamples, overviewHtml, runOverviewDemos };

// Where an overview's text has its playground: a line of its own in the Markdown.
const playgroundMark = '<!-- playground -->';

// A page written in Markdown (`src/explorer/**/*.md`, made into modules by `npm run examples`), as a light DOM custom
// element: its text, and each example running, with its source below it, which a button shows. Each `##` part
// is a view (`data-view`), which the explorer's page shows one at a time; the title and the introduction stay above them.
// Its attributes: `page` (the page's id, the name of its file) and `stack` (`react`: the React examples, a root each
// inside an `AppRoot` without props; `vue`: the Vue examples, an app each, likewise; else the
// custom elements'). Exported and not registered: the page registers it under a tag of its choice.
class ExamplePage extends HTMLElement {
  #unmounts: (() => void)[] = [];

  connectedCallback(): void {
    const stack = this.getAttribute('stack');

    this.classList.add('example-page');
    this.replaceChildren();

    // Where the blocks go: the page itself, then the view begun last.
    let target: HTMLElement = this;
    // The views with an example that this stack does not have.
    const otherStack = new Set<HTMLElement>();

    for (const block of examplePages[this.getAttribute('page') ?? ''] ?? []) {
      if (block.kind === 'view') {
        const view = document.createElement('section');

        view.dataset['view'] = block.id;
        view.dataset['label'] = block.label;
        // The first one, until the page chooses.
        view.hidden = target !== this;
        target = view;
        this.append(view);
      } else if (block.kind === 'text') {
        target.insertAdjacentHTML('beforeend', block.html);
      } else if (stack === 'react' && block.react !== undefined) {
        const { example, preview } = exampleOf(block.react.highlighted);

        target.append(example);
        this.#unmounts.push(mount(preview, block.react.component, hasOwnRoot(block.react.code)));
      } else if (stack === 'vue' && block.vue !== undefined) {
        const { example, preview } = exampleOf(block.vue.highlighted);

        target.append(example);
        this.#unmounts.push(mountVueExample(preview, block.vue.component, hasOwnRoot(block.vue.code)));
      } else if (!['react', 'vue'].includes(stack ?? '') && block.vanilla !== undefined) {
        const { html, script, highlighted } = block.vanilla;
        const { example, preview } = exampleOf(highlighted);

        target.append(example);
        preview.innerHTML = html;
        script?.setup(documentOf(preview));
      } else {
        otherStack.add(target);
      }
    }

    // A view with examples of other stacks only is none of this one's.
    for (const view of otherStack) {
      if (view !== this && view.querySelector('.example-page__example') === null) {
        view.remove();
      }
    }
  }

  disconnectedCallback(): void {
    this.#unmounts.forEach((unmount) => unmount());
    this.#unmounts = [];
  }
}

// Whether a page has examples of a stack.
function hasExamples(page: string, stack: ExplorerStack): boolean {
  return examplePages[page]?.some((block) => block.kind === 'example' && block[stack] !== undefined) === true;
}

// A page's overview (`<page>.overview.md`), `undefined` without one: its text, and where the text has the mark of the
// playground, an empty place for it (`.explorer__playground`), outside the text's width. Its live demos' places are
// empty until `runOverviewDemos()`.
function overviewHtml(page: string): string | undefined {
  return pageOverviews[page]
    ?.html
    .split(playgroundMark)
    .map((text) => `<div class="example-page">${text}</div>`)
    .join('<div class="explorer__playground"></div>');
}

// Runs the live demos of a page's overview, each in its place in the overview's text (`container` has it): the custom
// elements' markup and its script, the same for every stack, without its source.
function runOverviewDemos(page: string, container: ParentNode): void {
  for (const place of container.querySelectorAll<HTMLElement>('[data-demo]')) {
    const demo = pageOverviews[page]?.demos[Number(place.dataset['demo'])];

    if (demo !== undefined) {
      place.innerHTML = demo.html;
      demo.setup?.(documentOf(place));
    }
  }
}

// What an example's script has as its `document`.
function documentOf(preview: HTMLElement): ExampleDocument {
  return {
    createElement: document.createElement.bind(document),
    querySelector: preview.querySelector.bind(preview),
    querySelectorAll: preview.querySelectorAll.bind(preview),
  };
}

// An example's frame: the place it runs in, a bar with the button that shows and hides its source, and its sources
// below (the markup and its script; as highlighted HTML), hidden at first.
function exampleOf(sources: readonly string[]): { example: HTMLElement; preview: HTMLElement } {
  const example = document.createElement('div');
  const preview = document.createElement('div');
  const bar = document.createElement('div');
  const button = document.createElement('ui-button');
  const source = document.createElement('div');

  const showSource = (shown: boolean): void => {
    source.hidden = !shown;
    button.textContent = shown ? 'Hide code' : 'Show code';
  };

  example.className = 'example-page__example';
  preview.className = 'example-page__preview';
  bar.className = 'example-page__bar';
  button.type = 'button';
  button.variant = 'subtle';
  button.size = 'small';
  button.addEventListener('click', () => showSource(source.hidden !== false));
  source.className = 'example-page__source';
  source.append(...sources.map(codeOf));
  showSource(false);
  bar.append(button);
  example.append(preview, bar, source);

  return { example, preview };
}

function codeOf(highlighted: string): HTMLElement {
  const block = document.createElement('ui-code-block');
  const pre = document.createElement('pre');
  const code = document.createElement('code');

  pre.className = 'example-page__code';
  code.innerHTML = highlighted;
  pre.append(code);
  block.append(pre);

  return block;
}

// Whether an example has an `AppRoot` itself: then it gets none around it (its own must be the outermost one, for its
// dialogs' config).
function hasOwnRoot(code: string): boolean {
  return code.includes('<AppRoot');
}

function mount(container: HTMLElement, Example: ComponentType, ownRoot: boolean): () => void {
  const root = createRoot(container);

  root.render(
    <StrictMode>
      {ownRoot ? <Example /> : (
        <AppRoot>
          <Example />
        </AppRoot>
      )}
    </StrictMode>,
  );

  return () => root.unmount();
}
