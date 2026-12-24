import { render } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import type { FormActionsElement } from '../../main/index.js';
import { FormActions } from '../../main/react/index.js';

describe('FormActions', () => {
  it('wraps its children in an element of an internal tag', () => {
    const ref = createRef<FormActionsElement>();

    const { container } = render(
      <FormActions ref={ref}>
        <button type="button">Save</button>
      </FormActions>,
    );

    const actions = container.firstElementChild as FormActionsElement;

    expect(ref.current).toBe(actions);
    expect(actions.localName).toMatch(/^internal-form-actions-\d+$/);
    expect(actions.innerHTML).toBe('<button type="button">Save</button>');
  });
});
