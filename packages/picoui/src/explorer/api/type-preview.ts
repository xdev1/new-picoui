import './type-preview.css';

export { addTypePreviews };

// A preview of a type: a link to a declaration of the API (`#home/specs/<file>/<name>`, the home's module "Specs": in a
// file's source, in an API side's types) shows that declaration in a card beside it, its TSDoc and its first lines
// (`npm run examples`: `api-previews.ts`, loaded with the first link the pointer or the focus comes to). So a type is
// read without leaving the page; a click still opens its file.
//
// Shown once the pointer rested on the link (the tooltip's delay), and at once with the keyboard's focus. The pointer
// may move onto the card, which stays (it scrolls, for a long declaration); it goes when the pointer or the focus
// leaves both, on a press, and on Escape.

// The start of the links' hashes; what follows is the declaration's key (`elements/badge/badge-element/BadgeTone`).
const PREFIX = '#home/specs/';

const SHOW_DELAY = 300;

// Long enough to cross the gap from the link to the card.
const HIDE_DELAY = 150;

let previews: Promise<Readonly<Record<string, string>>> | undefined;

const loadPreviews = () =>
  previews ??= import('../../../.generated/examples/api-previews.js').then(({ apiPreviews }) => apiPreviews);

// The one card of the page (only one shows at a time), made with the first preview, in the page again when it was
// taken out. The pointer on it keeps it (`keep`), leaving it hides it (`leave`): of the root that showed it.
let card: HTMLElement | undefined;
let shower: { keep: () => void; leave: () => void } | undefined;

function cardElement(): HTMLElement {
  if (card === undefined) {
    card = document.createElement('div');
    card.className = 'explorer-type-preview';
    card.popover = 'manual';
    card.innerHTML = `
      <p class="explorer-type-preview__path"></p>
      <pre class="explorer-type-preview__code"><code></code></pre>
    `;
    card.addEventListener('pointerenter', () => shower?.keep());
    card.addEventListener('pointerleave', () => shower?.leave());
  }

  if (!card.isConnected) {
    document.body.append(card);
  }

  return card;
}

// The declaration's key of a link; `undefined`: no link to a declaration.
function keyOf(link: HTMLAnchorElement): string | undefined {
  const href = link.getAttribute('href') ?? '';
  const key = href.slice(PREFIX.length);

  return href.startsWith(PREFIX) && key.includes('/') ? key : undefined;
}

function linkOf(target: EventTarget | null): HTMLAnchorElement | null {
  return target instanceof Element ? target.closest<HTMLAnchorElement>(`a[href^="${PREFIX}"]`) : null;
}

/** Shows the previews of the links to declarations in `root` (its content may change: the listeners are on it). */
function addTypePreviews(root: HTMLElement): void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let shownFor: HTMLAnchorElement | undefined;

  const hide = (): void => {
    clearTimeout(timer);

    if (shownFor !== undefined && card?.matches(':popover-open')) {
      card.hidePopover();
    }

    shownFor = undefined;
  };

  const show = async (link: HTMLAnchorElement): Promise<void> => {
    const key = keyOf(link);
    const html = key === undefined ? undefined : (await loadPreviews())[key];

    // Gone meanwhile (the pointer left, a press), or nothing to show.
    if (html === undefined || !link.isConnected || (link !== pending && link !== shownFor)) {
      return;
    }

    const element = cardElement();
    const [file, name] = [key!.slice(0, key!.lastIndexOf('/')), key!.slice(key!.lastIndexOf('/') + 1)];

    element.querySelector('.explorer-type-preview__path')!.textContent = `${file} › ${name}`;
    element.querySelector('code')!.innerHTML = html;

    if (element.matches(':popover-open')) {
      element.hidePopover();
    }

    shownFor = link;
    shower = { keep: () => clearTimeout(timer), leave: hideSoon };
    element.showPopover({ source: link });
    element.scrollTop = 0;
  };

  // The link the pointer or the focus is on, whose card is to come.
  let pending: HTMLAnchorElement | undefined;

  const showSoon = (link: HTMLAnchorElement, delay: number): void => {
    clearTimeout(timer);
    pending = link;
    void loadPreviews();
    timer = setTimeout(() => void show(link), delay);
  };

  const hideSoon = (): void => {
    clearTimeout(timer);
    pending = undefined;
    timer = setTimeout(hide, HIDE_DELAY);
  };

  root.addEventListener('pointerover', (event) => {
    const link = linkOf(event.target);

    if (link !== null && event.pointerType !== 'touch' && link !== shownFor) {
      showSoon(link, SHOW_DELAY);
    } else if (link !== null && link === shownFor) {
      clearTimeout(timer);
    }
  });

  root.addEventListener('pointerout', (event) => {
    if (linkOf(event.target) !== null && linkOf(event.relatedTarget) !== linkOf(event.target)) {
      hideSoon();
    }
  });

  root.addEventListener('focusin', (event) => {
    const link = linkOf(event.target);

    if (link !== null && link.matches(':focus-visible')) {
      showSoon(link, 0);
    }
  });

  root.addEventListener('focusout', (event) => {
    if (linkOf(event.target) !== null) {
      hideSoon();
    }
  });

  root.addEventListener('pointerdown', hide);

  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && shownFor !== undefined) {
      hide();
    }
  });
}
