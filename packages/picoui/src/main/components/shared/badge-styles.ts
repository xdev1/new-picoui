export { badgeCss, successColor, warningColor };

// The colors of the tones the theme has no key for: the design language's status colors.
const warningColor = 'light-dark(#b35c00, #ffb35c)';
const successColor = 'light-dark(#2b8a3e, #69db7c)';

// A badge's pill in its tone (`data-tone`): the badge element's, and the navigation elements' (the nav tree's rows, the
// top bar's entries). `info` is the plain pill; `neutral` is each user's own.
const badgeCss = /* css */ `
  .badge {
    border-radius: 999px;
    background: var(--param-accent-color);
    color: var(--param-accent-text-color);
    font-weight: 600;
    white-space: nowrap;
  }

  .badge[data-tone='danger'] {
    background: var(--param-danger-color);
  }

  .badge[data-tone='warning'] {
    background: ${warningColor};
    color: light-dark(#fff, #1a1a1a);
  }

  .badge[data-tone='success'] {
    background: ${successColor};
    color: light-dark(#fff, #1a1a1a);
  }
`;
