import { describe, expect, it } from 'vitest';

import { themedStyleSheet } from '../../../main/components/shared/stylesheet.js';
import { createUiTheme } from '../../../main/themes/index.js';

describe('themedStyleSheet', () => {
  it('puts the theme values into the placeholders, one sheet per theme', () => {
    const theme = createUiTheme({ accentColor: 'red' });
    const sheet = themedStyleSheet('.a { color: var(--param-accent-color); }', theme);
    const rule = sheet.cssRules[0] as CSSStyleRule;

    expect(rule.style.color).toBe('red');
    expect(themedStyleSheet('.a { color: var(--param-accent-color); }', theme)).toBe(sheet);
    expect(themedStyleSheet('.a { color: var(--param-accent-color); }', createUiTheme())).not.toBe(sheet);
  });

  it('throws on an unknown placeholder', () => {
    expect(() => themedStyleSheet('.a { color: var(--param-acent-color); }', createUiTheme())).toThrow(
      'Unknown theme value: --param-acent-color',
    );
  });
});
