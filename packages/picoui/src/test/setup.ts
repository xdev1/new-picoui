import { afterEach } from 'vitest';

// What jsdom lacks of the browser: the stand-ins an app's tests get too.
import '../main/testing/jsdom.js';

afterEach(() => {
  document.body.replaceChildren();
});
