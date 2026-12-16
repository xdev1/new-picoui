export type { DemoStack };
export { chooseStack, currentStack, onStackChange };

// The stack the demo shows, for every page: the custom elements' examples and reference, or the React components'.
type DemoStack = 'vanilla' | 'react';

// The URL's query parameter of the stack (`?stack=react`; none: the custom elements). In the URL, so a link opens
// with it; in the query, not the hash: the hash says what one page shows, the stack is every page's.
const STACK_PARAMETER = 'stack';

let current: DemoStack = new URLSearchParams(location.search).get(STACK_PARAMETER) === 'react' ? 'react' : 'vanilla';

const listeners = new Set<() => void>();

function currentStack(): DemoStack {
  return current;
}

// A choice of the stack: into the URL (no new entry of the history: the choice is no navigation), then to every
// listener.
function chooseStack(stack: DemoStack): void {
  if (stack === current) {
    return;
  }

  const url = new URL(location.href);

  current = stack;

  if (stack === 'react') {
    url.searchParams.set(STACK_PARAMETER, stack);
  } else {
    url.searchParams.delete(STACK_PARAMETER);
  }

  history.replaceState(history.state, '', url);
  listeners.forEach((listener) => listener());
}

// Reports a change of the stack; returns the function that ends the subscription.
function onStackChange(listener: () => void): () => void {
  listeners.add(listener);

  return () => listeners.delete(listener);
}
