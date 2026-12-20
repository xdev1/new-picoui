import { describe, expect, it } from 'vitest';

import { createFluentTheme, createMantineTheme, createUiTheme } from '../../main/themes/index.js';

describe.each([
  {
    name: 'createFluentTheme',
    create: createFluentTheme,
    property: /var\(--(color|borderRadius|shadow|fontFamily|fontSize|fontWeight)[A-Z\d]/,
  },
  { name: 'createMantineTheme', create: createMantineTheme, property: /var\(--mantine-/ },
])('$name', ({ create, property }) => {
  it('reads the custom properties of the other library, each with a fallback', () => {
    const { fieldFocusIndicator, focusRingOffset, errorPlacement, ...values } = create();

    for (const value of Object.values(values)) {
      expect(value).toMatch(property);
      expect(value).not.toMatch(/var\([^,)]*\)/);
      expect(value).not.toContain('--ui-');
    }
  });

  it('has every key of the default theme', () => {
    expect(Object.keys(create()).sort()).toEqual(Object.keys(createUiTheme()).sort());
  });

  it('puts the given keys on top, skipping undefined ones, in a new object each call', () => {
    const theme = create({ accentColor: 'rebeccapurple', borderRadius: undefined });

    expect(theme.accentColor).toBe('rebeccapurple');
    expect(theme.borderRadius).toBe(create().borderRadius);
    expect(create({ borderColor: 'teal' }).fieldBorderBottomColor).toBe('teal');
    expect(create()).not.toBe(create());
  });
});

it('shows the focus of a field like the other library', () => {
  expect(createFluentTheme().fieldFocusIndicator).toBe('line');
  expect(createMantineTheme().fieldFocusIndicator).toBe('ring');
});
