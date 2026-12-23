import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { CodeBlock } from '../../explorer/code-block.js';

customElements.define('test-code-block', CodeBlock);

function mount(): { button: HTMLElement; tooltip: HTMLElementTagNameMap['ui-tooltip']; code: HTMLElement } {
  document.body.innerHTML =
    '<test-code-block><pre><code><span class="line">a &lt; b</span>\n<span class="line">c</span></code></pre></test-code-block>';
  onTestFinished(() => document.body.replaceChildren());

  return {
    button: document.querySelector('ui-button')!,
    tooltip: document.querySelector('ui-tooltip')!,
    code: document.querySelector('pre')!,
  };
}

describe('CodeBlock', () => {
  it('copies its code as text, and says so for a while', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const { button, tooltip } = mount();

    onTestFinished(() => write.mockRestore());
    expect(tooltip.text).toBe('Copy');

    button.click();
    await vi.waitFor(() => expect(tooltip.text).toBe('Copied'));
    expect(write).toHaveBeenCalledExactlyOnceWith('a < b\nc');
    await vi.waitFor(() => expect(tooltip.text).toBe('Copy'), 3000);
  });

  it('selects its code without access to the clipboard', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new DOMException('', 'NotAllowedError'));
    const { button, tooltip } = mount();

    onTestFinished(() => write.mockRestore());
    button.click();
    await vi.waitFor(() => expect(String(getSelection())).toBe('a < b\nc'));
    expect(tooltip.text).toBe('Copy');
  });

  it('keeps one button when it is moved', () => {
    const { button } = mount();

    document.body.append(document.querySelector('test-code-block')!);
    expect([...document.querySelectorAll('ui-button')]).toEqual([button]);
  });
});
