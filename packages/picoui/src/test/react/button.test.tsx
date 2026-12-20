import { render } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ButtonElement } from '../../main/index.js';
import { Button } from '../../main/react/index.js';

const buttonIn = (container: HTMLElement) => container.firstElementChild as ButtonElement;

describe('Button', () => {
  it('renders its children in an element of an internal tag, its props as properties', () => {
    const { container, rerender } = render(
      <Button type="button" variant="primary" size="large" name="action" value="save" disabled>
        <b>Save</b>
      </Button>,
    );
    const button = buttonIn(container);

    expect(button.localName).toMatch(/^internal-button-\d+$/);
    expect(button.innerHTML).toBe('<b>Save</b>');
    expect(button.type).toBe('button');
    expect(button.variant).toBe('primary');
    expect(button.size).toBe('large');
    expect(button.disabled).toBe(true);
    expect([button.name, button.value]).toEqual(['action', 'save']);

    rerender(<Button>Save</Button>);

    expect(button.type).toBe('submit');
    expect(button.variant).toBe('secondary');
    expect(button.size).toBe('medium');
    expect(button.disabled).toBe(false);
    expect([button.name, button.value]).toEqual(['', '']);
  });

  it('calls `onClick`, not while disabled, and gives the element to its ref', () => {
    const onClick = vi.fn();
    const ref = createRef<ButtonElement>();
    const { rerender } = render(<Button ref={ref} type="button" onClick={onClick}>Save</Button>);

    ref.current!.click();
    expect(onClick).toHaveBeenCalledOnce();

    rerender(<Button ref={ref} type="button" onClick={onClick} disabled>Save</Button>);
    ref.current!.click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});
