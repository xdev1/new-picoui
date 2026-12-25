import './configuration.css';

import type { AppElement, AppHost } from 'app-api';
import { StrictMode } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';

import { SubjectFrame } from './subject-frame.js';
import type { Subject } from './subjects.js';

export { createFrameElement };

/** An app's element: the frame with its subjects, a React root while it is connected. */
function createFrameElement<Host extends AppHost>(
  heading: string,
  /** The URL of its icon, an SVG. */
  icon: string,
  subjectsOf: (host: Host) => readonly Subject[],
): new() => AppElement {
  return class extends HTMLElement implements AppElement {
    host!: Host;

    #root: Root | undefined;

    connectedCallback(): void {
      this.#root = createRoot(this);
      this.#root.render(
        <StrictMode>
          <SubjectFrame host={this.host} heading={heading} icon={icon} subjectsOf={() => subjectsOf(this.host)} />
        </StrictMode>,
      );
    }

    disconnectedCallback(): void {
      this.#root?.unmount();
      this.#root = undefined;
    }
  };
}
