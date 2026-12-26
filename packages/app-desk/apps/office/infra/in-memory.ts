import type { OfficePort } from '../ports.js';

export { officeOf };

/** Why nothing opens in the page's memory: the editor is a server's, and a demo has none. */
const NO_SERVER = 'Office needs a document server, which this demo does not have.';

function officeOf(): OfficePort {
  return {
    async settings() {
      return { server: '', hasSecret: false, chat: false };
    },

    async saveSettings() {
      throw new Error(NO_SERVER);
    },

    async open() {
      throw new Error(NO_SERVER);
    },
  };
}
