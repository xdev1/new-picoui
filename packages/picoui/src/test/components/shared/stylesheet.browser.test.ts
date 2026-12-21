import { describe, expect, it } from 'vitest';

import { themedStyleSheet } from '../../../main/components/shared/stylesheet.js';
import { createUiTheme } from '../../../main/themes/index.js';

describe('themedStyleSheet', () => {
  it('puts the theme values into the placeholders, one sheet per theme', () => {
    const theme = createUiTheme({ accentColor: 'red' });
    const sheet = themedStyleSheet('.a { color: var(--ui-accent-color); }', theme);
    const rule = sheet.cssRules[0] as CSSStyleRule;

    expect(rule.style.color).toBe('red');
    expect(themedStyleSheet('.a { color: var(--ui-accent-color); }', theme)).toBe(sheet);
    expect(themedStyleSheet('.a { color: var(--ui-accent-color); }', createUiTheme())).not.toBe(sheet);
  });

  it('keeps a block of a choice only for the theme with that value', () => {
    const css = '@supports (--ui-error-placement: overlay) { .a { color: red; } }';
    const ruleOf = (sheet: CSSStyleSheet) => sheet.cssRules[0] as CSSMediaRule;

    expect(ruleOf(themedStyleSheet(css, createUiTheme())).conditionText).toBe('all');
    expect(ruleOf(themedStyleSheet(css, createUiTheme({ errorPlacement: 'inline' }))).conditionText).toBe('not all');
    expect(() => themedStyleSheet('@supports (--ui-eror-placement: overlay) {}', createUiTheme())).toThrow(
      'Unknown theme value: --ui-eror-placement',
    );
  });

  it('throws on an unknown placeholder', () => {
    expect(() => themedStyleSheet('.a { color: var(--ui-acent-color); }', createUiTheme())).toThrow(
      'Unknown theme value: --ui-acent-color',
    );
  });
});
