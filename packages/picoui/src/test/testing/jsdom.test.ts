import { isInaccessible } from '@testing-library/dom';
import { act, fireEvent, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { AppRoot, Button, SelectField, useDialogs } from '../../main/react/index.js';

// The entry `picoui/testing/jsdom` is this project's setup too (`setup.ts`), so every test here runs on it. These
// are what an app's test needs of it: what a user sees is found, and what animates comes to its end.

const options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }];

// Every element of the selector, also in the shadow roots, as a test library for shadow DOM finds them.
function deep(selector: string, root: ParentNode = document): Element[] {
  const inside = [...root.querySelectorAll('*')].flatMap((element) =>
    element.shadowRoot === null ? [] : deep(selector, element.shadowRoot)
  );

  return [...root.querySelectorAll(selector), ...inside];
}

describe('the popover stand-in', () => {
  it('shows a select\'s options while its list is open, and only then', () => {
    const onChange = vi.fn();

    render(createElement(SelectField, { label: 'Kind', options, onChange }));

    const [input] = deep('input[role="combobox"]');
    const [popup] = deep('[popover]');

    expect(isInaccessible(popup!)).toBe(true);

    fireEvent.click(input!);

    const beta = deep('[role="option"]')[1]!;

    expect(popup!.matches(':popover-open')).toBe(true);
    expect(isInaccessible(beta)).toBe(false);

    fireEvent.click(beta);

    expect(onChange).toHaveBeenLastCalledWith(['b']);
    expect(popup!.matches(':popover-open')).toBe(false);
    expect(isInaccessible(popup!)).toBe(true);
  });

  it('leaves the other selectors to the browser', () => {
    const element = document.createElement('div');

    element.className = 'a';
    expect(element.matches('.a')).toBe(true);
    expect(element.matches(':popover-open')).toBe(false);
  });
});

describe('the stand-ins of the dialogs', () => {
  it('a confirm dialog opens, answers and goes', async () => {
    const answers: { canceled: boolean }[] = [];

    function App(): ReactNode {
      const dialogs = useDialogs();

      const ask = async () =>
        answers.push(await dialogs.confirm({ content: 'Delete it?', buttons: { confirm: 'Remove' } }));

      return createElement(Button, { onClick: ask }, 'Delete');
    }

    render(createElement(AppRoot, null, createElement(App)));

    fireEvent.click(deep('button').find((button) => button.closest('dialog') === null)!);

    const dialog = await vi.waitFor(() => {
      const [open] = deep('dialog[open]');

      expect(open).toBeDefined();

      return open!;
    });

    expect(isInaccessible(dialog)).toBe(false);

    // The dialog's button: this package's, its text in its slot.
    const confirm = deep('*').find((element) =>
      element.shadowRoot !== null && element.textContent.trim() === 'Remove'
    )!;

    await act(async () => {
      fireEvent.click(confirm);
    });

    await vi.waitFor(() => expect(answers).toHaveLength(1));
    expect(answers[0]!.canceled).toBe(false);
    await vi.waitFor(() => expect(deep('dialog[open]')).toEqual([]));
  });

  it('an animation is finished at once, for a handler set after it started', async () => {
    const onFinish = vi.fn();
    const animation = document.createElement('div').animate([{ opacity: 0 }, { opacity: 1 }], 200);

    animation.onfinish = onFinish;
    await animation.finished;

    expect(onFinish).toHaveBeenCalledOnce();
    expect(animation.playState).toBe('finished');
  });

  it('no media query matches', () => {
    expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false);
  });
});
