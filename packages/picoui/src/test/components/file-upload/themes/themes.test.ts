import { describe, expect, it } from 'vitest';

import { createFileUploadTheme } from '../../../../main/components/file-upload/themes/index.js';

describe('createFileUploadTheme', () => {
  it('the given keys on top, an undefined one hides nothing; a new object each call', () => {
    const theme = createFileUploadTheme({ progressColor: 'teal', borderRadius: undefined });

    expect(theme.progressColor).toBe('teal');
    expect(theme.borderRadius).toBe(createFileUploadTheme().borderRadius);
    expect(createFileUploadTheme()).not.toBe(createFileUploadTheme());
    expect(createFileUploadTheme().progressColor).not.toBe('teal');
  });
});
