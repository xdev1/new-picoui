import { describe, expect, it } from 'vitest';

import { getPopupStyleText } from '../../../../main/components/shared/combo/popup-styles.js';
import type { UiTheme } from '../../../../main/index.js';
import { createUiTheme } from '../../../../main/themes/index.js';

// The CSS of one theme, without line breaks, so a rule and its values can be matched on one line.
const css = (theme: Partial<UiTheme> = {}, number = 1) =>
  getPopupStyleText(createUiTheme(theme), number).replace(/\s+/g, ' ');

describe('the combo popup\'s stylesheet', () => {
  it('has the values of the package\'s theme, scoped to its number, with no placeholder left', () => {
    const text = css({ borderRadius: '3px', hoverBackgroundColor: 'gainsboro', mutedTextColor: 'gray' }, 7);

    expect(text).toMatch(/^\.combo-popup\[data-theme='7'\] \{/);
    expect(text).toContain('border-radius: 3px');
    expect(text).toContain('&[data-active] { background-color: gainsboro; }');
    expect(text).toContain('& .combo-popup__status { padding: 0.375em 0.5em; color: gray; }');
    expect(text).not.toMatch(/var\(--ui-[a-z0-9-]+\)/);
  });

  it('draws the mark of a picked option only, before its content, in the accent', () => {
    const text = css({ accentColor: 'teal' });

    expect(text).toContain('& .combo-popup__selection-mark { position: relative; order: -1;');
    expect(text).toMatch(
      /\[aria-selected='true'\] > \.combo-popup__selection-mark::after \{[^}]*background-color: teal;/,
    );
    expect(text).not.toContain(`[aria-selected='false']`);
  });
});
