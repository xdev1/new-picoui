import { StrictMode } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';

import type { AccountSource } from '../domain/accounts.js';
import type { MailSource } from '../domain/mail.js';
import { createSampleAccountSource } from '../infra/sample-account-source.js';
import { createSampleMailSource } from '../infra/sample-mail-source.js';
import { OrganizerApp } from './organizer-app.js';
import { createAppRouter } from './router.js';

export { OrganizerDemo };

// The hash's start of the app's routes (`#organizer/tasks`): the explorer's id of this page.
const HASH_PREFIX = 'organizer';

// The whole organizer as a light DOM custom element, as high as its container: a React root with the app while
// the element is connected, its routes mirrored in the hash. Not registered: the page registers it under a tag of its
// choice. The look and the color scheme are the page's (its provider's theme); the app is English only. Its mail and
// its accounts are its host's (`mail`, `accounts`), else made-up ones.
class OrganizerDemo extends HTMLElement {
  #root: Root | undefined;
  #disposeRouter: (() => void) | undefined;

  /** Closes the app where it is shown (a shell's task), set before it is connected; `null`: no close button. */
  close: (() => void) | null = null;

  /** Where the mail is, set before it is connected; `null`: made-up mail, kept in the page's memory. */
  mail: MailSource | null = null;

  /** Where the accounts are kept, set before it is connected; `null`: made-up accounts, kept in the page's memory. */
  accounts: AccountSource | null = null;

  connectedCallback(): void {
    const { router, dispose } = createAppRouter(this, HASH_PREFIX);

    const sources = {
      mail: this.mail ?? createSampleMailSource(),
      accounts: this.accounts ?? createSampleAccountSource(),
    };

    this.#disposeRouter = dispose;
    this.#root = createRoot(this);
    this.#root.render(
      <StrictMode>
        <OrganizerApp router={router} sources={sources} close={this.close ?? undefined} />
      </StrictMode>,
    );
  }

  disconnectedCallback(): void {
    this.#root?.unmount();
    this.#disposeRouter?.();
    this.#root = undefined;
    this.#disposeRouter = undefined;
  }
}
