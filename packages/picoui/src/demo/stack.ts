export type { DemoStack };
export { chooseStack, currentStack, onStackChange, stackOf };

// The stack the demo shows, for every page: the examples and the reference of the custom elements, or of the React or the
// Vue components.
type DemoStack = 'vanilla' | 'react' | 'vue';

// The URL's query parameter of the stack (`?stack=react`; none: the custom elements). In the URL, so a link opens
// with it; in the query, not the hash: the hash says what one page shows, the stack is every page's.
const STACK_PARAMETER = 'stack';

let current: DemoStack = stackOf(new URLSearchParams(location.search).get(STACK_PARAMETER));

const listeners = new Set<() => void>();

// The stack a text names; the custom elements for any other.
function stackOf(text: string | null): DemoStack {
  return text === 'react' || text === 'vue' ? text : 'vanilla';
}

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

  if (stack === 'vanilla') {
    url.searchParams.delete(STACK_PARAMETER);
  } else {
    url.searchParams.set(STACK_PARAMETER, stack);
  }

  history.replaceState(history.state, '', url);
  listeners.forEach((listener) => listener());
}

// Reports a change of the stack; returns the function that ends the subscription.
function onStackChange(listener: () => void): () => void {
  listeners.add(listener);

  return () => listeners.delete(listener);
}
