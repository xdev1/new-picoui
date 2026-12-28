import type { FileStore } from '../../api/index.js';
import type { Watch } from '../../data/data-cache.js';
import type { DataChanges } from '../../data/data-changes.js';
import type { OpenForm } from '../../form/open-form.js';
import type { ViewKit } from '../../shared/view-kit.js';
import type { AppSpec } from '../api/index.js';
import type { Shown } from '../shared/content.js';

export type { AppParts };
export { answerWith, appAround };

/** What the views of a running app share; another object in another language. */
type AppParts = {
  readonly app: AppSpec;
  readonly kit: ViewKit<Shown>;
  readonly changes: DataChanges;
  readonly files: FileStore | undefined;
  readonly openForm: OpenForm<Shown>;
};

const REQUEST = 'app-kit-request';

type Request = { app?: Watch<AppParts> };

/**
 * The element answers what is inside it, also in shadow roots and in the app's dialogs, until the
 * signal ends it.
 */
function answerWith(element: HTMLElement, app: Watch<AppParts>, signal: AbortSignal): void {
  element.addEventListener(REQUEST, (event) => {
    event.stopPropagation();
    (event as CustomEvent<Request>).detail.app = app;
  }, { signal });
}

/** The app an element in the document is in. */
function appAround(element: Element): Watch<AppParts> {
  const request: Request = {};

  element.dispatchEvent(new CustomEvent(REQUEST, { detail: request, bubbles: true, composed: true }));

  if (request.app === undefined) {
    throw new Error(`app-kit: <${element.localName}> is in no app (\`appElement()\`).`);
  }

  return request.app;
}
