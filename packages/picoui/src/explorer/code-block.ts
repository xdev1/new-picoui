import '../main/ui/button.js';
import '../main/ui/tooltip.js';
import { icon, icons } from './icons.js';
import './code-block.css';

export { CodeBlock };

const checkIcon = icon(`<path d='M5 12l5 5L20 7'/>`);

// How long the button says that the code was copied, in milliseconds.
const COPIED_TIME = 1500;

// A block of code (its `<pre>`, its content) with a button that copies it, as a light DOM custom element. The code's
// text only: the lines' numbers of a file are drawn by the stylesheet. `npm run examples` writes it around the code
// blocks of the Markdown. Exported and not registered: `main.ts` registers it as `<ui-code-block>`.
class CodeBlock extends HTMLElement {
  connectedCallback(): void {
    const code = this.querySelector('pre');

    // Without its code, or with its button already (it was moved).
    if (code === null || this.querySelector('ui-button') !== null) {
      return;
    }

    const tooltip = document.createElement('ui-tooltip');
    const button = document.createElement('ui-button');
    const image = document.createElement('span');
    let timer: ReturnType<typeof setTimeout> | undefined;

    const show = (copied: boolean): void => {
      image.style.maskImage = copied ? checkIcon : icons.copy;
      tooltip.text = copied ? 'Copied' : 'Copy';
    };

    this.classList.add('explorer-code-block');
    image.className = 'explorer-code-block__icon';
    button.type = 'button';
    button.variant = 'subtle';
    button.size = 'small';
    button.append(image);
    tooltip.append(button);
    show(false);

    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
      } catch {
        // No access to the clipboard (a page without https): the code is selected, to be copied by the keyboard.
        getSelection()?.selectAllChildren(code);

        return;
      }

      show(true);
      clearTimeout(timer);
      timer = setTimeout(() => show(false), COPIED_TIME);
    });

    this.append(tooltip);
  }
}
