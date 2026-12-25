export { LeaveGuards };

/**
 * What the shown apps would lose when the user leaves them (`AppHost.guardLeave()`). Closing or reloading the tab asks by
 * the browser; everything else asks who leads away, the shell.
 */
class LeaveGuards {
  // With the app's element: a guard is only for as long as it is shown.
  readonly #guards = new Map<() => boolean, Element>();

  /** Returns the function that ends the guard. */
  add(element: Element, hasChanges: () => boolean): () => void {
    // Of its own: an app may give the same function twice.
    const guard = () => hasChanges();

    this.#guards.set(guard, element);
    window.addEventListener('beforeunload', this.#onBeforeUnload);

    return () => {
      this.#guards.delete(guard);
      this.#endListening();
    };
  }

  hasChanges(): boolean {
    for (const [guard, element] of this.#guards) {
      if (!element.isConnected) {
        this.#guards.delete(guard);
      }
    }

    this.#endListening();

    return [...this.#guards.keys()].some((guard) => guard());
  }

  /** Nothing is asked any more: the user gave the changes up, or must leave. */
  clear(): void {
    this.#guards.clear();
    this.#endListening();
  }

  readonly #onBeforeUnload = (event: BeforeUnloadEvent): void => {
    if (this.hasChanges()) {
      event.preventDefault();
    }
  };

  #endListening(): void {
    if (this.#guards.size === 0) {
      window.removeEventListener('beforeunload', this.#onBeforeUnload);
    }
  }
}
