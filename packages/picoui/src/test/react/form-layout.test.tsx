import { render } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import type { FormLayoutElement } from '../../main/index.js';
import { FormLayout } from '../../main/react/index.js';

describe('FormLayout', () => {
  it('wraps its children in an element of an internal tag, labels as its property', () => {
    const ref = createRef<FormLayoutElement>();
    const { container, rerender } = render(
      <FormLayout ref={ref} labels="aside-start">
        <p>Fields</p>
      </FormLayout>,
    );
    const layout = container.firstElementChild as FormLayoutElement;

    expect(ref.current).toBe(layout);
    expect(layout.localName).toMatch(/^internal-form-layout-\d+$/);
    expect(layout.innerHTML).toBe('<p>Fields</p>');
    expect(layout.labels).toBe('aside-start');

    rerender(
      <FormLayout>
        <p>Fields</p>
      </FormLayout>,
    );

    expect(layout.labels).toBe('above');
  });
});
