export type { SavedFocus };
export { restoreFocus, saveFocus };

// The focused element across a render (its `data-focus`; any cell `cell`, the grid's tab stop after the render), and a
// digit box's selection and its text not yet taken (`null` for none).
type SavedFocus = {
  key: string;
  value: string | null;
  selectionStart: number | null;
  selectionEnd: number | null;
};

// `draft`: the `data-focus` of the digit box with typed text not yet taken; its text is kept.
function saveFocus(target: HTMLElement, draft: string | null): SavedFocus | null {
  const root = target.getRootNode() as Document | ShadowRoot;
  const active = root.activeElement;

  if (!(active instanceof HTMLElement) || !target.contains(active)) {
    return null;
  }

  const key = active.getAttribute('role') === 'gridcell' ? 'cell' : active.dataset['focus'];
  const input = active instanceof HTMLInputElement ? active : null;

  return key === undefined ? null : {
    key,
    value: input !== null && draft === key ? input.value : null,
    selectionStart: input?.selectionStart ?? null,
    selectionEnd: input?.selectionEnd ?? null,
  };
}

function restoreFocus(target: HTMLElement, saved: SavedFocus | null): void {
  const element = saved === null ? null : target.querySelector<HTMLElement>(`[data-focus="${saved.key}"]`);

  if (saved === null || element === null) {
    return;
  }

  if (element instanceof HTMLInputElement && saved.value !== null) {
    element.value = saved.value;
  }

  element.focus();

  if (element instanceof HTMLInputElement) {
    element.setSelectionRange(saved.selectionStart, saved.selectionEnd);
  }
}
