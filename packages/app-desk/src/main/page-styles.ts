import { css } from 'lit';

export { pageStyles };

/** What the shell's own pages share: their room, and the room below their header. */
const pageStyles = css`
  :host {
    display: block;
    padding: 1.5rem;
  }

  ui-page-header {
    margin-block-end: 1rem;
  }
`;
