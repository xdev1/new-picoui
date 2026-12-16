import { render } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import type { FormSectionElement } from '../../main/index.js';
import { FormSection } from '../../main/react/index.js';

describe('FormSection', () => {
  it('wraps its children in an element of an internal tag, its actions in the slot actions', () => {
    const ref = createRef<FormSectionElement>();
    const { container, rerender } = render(
      <FormSection ref={ref} heading="Address" actions={<button type="button">Copy</button>}>
        <p>Fields</p>
      </FormSection>,
    );
    const section = container.firstElementChild as FormSectionElement;

    expect(ref.current).toBe(section);
    expect(section.localName).toMatch(/^internal-form-section-\d+$/);
    expect(section.heading).toBe('Address');
    expect(section.innerHTML).toBe(
      '<span slot="actions" style="display: contents;"><button type="button">Copy</button></span><p>Fields</p>',
    );

    rerender(
      <FormSection>
        <p>Fields</p>
      </FormSection>,
    );

    expect(section.heading).toBe('');
    expect(section.innerHTML).toBe('<p>Fields</p>');
  });
});
