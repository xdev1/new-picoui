import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { screen } from 'shadow-dom-testing-library';
import { describe, expect, it, vi } from 'vitest';

import type { SelectFieldElement } from '../../main/index.js';
import { Button, SelectField, TextField } from '../../main/react/index.js';

// The recipe of `docs/testing.mdx`, as an app writes it: the setup file `picoui/testing/jsdom` (this project's
// setup), Testing Library with the queries of `shadow-dom-testing-library`, and the user's actions of `user-event`.
// A change here is a change of that page.

const options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }];

describe('the testing recipe of the docs', () => {
  it('the example: typing, choosing an option, clicking', async () => {
    const onSave = vi.fn();
    const onName = vi.fn();
    const onKind = vi.fn();

    render(
      <>
        <TextField label="Name" onChange={onName} />
        <SelectField label="Kind" options={options} onChange={onKind} />
        <Button onClick={onSave}>Save</Button>
      </>,
    );

    await userEvent.type(screen.getByShadowRole('textbox', { name: 'Name' }), 'Ada');
    await userEvent.click(screen.getByShadowRole('combobox', { name: 'Kind' }));
    await userEvent.click(screen.getByShadowRole('option', { name: 'Beta' }));
    await userEvent.click(screen.getByShadowRole('button', { name: 'Save' }));

    expect(onName).toHaveBeenLastCalledWith('Ada');
    expect(onKind).toHaveBeenLastCalledWith(['b']);
    expect(onSave).toHaveBeenCalledOnce();
  });

  it('a closed list has no options to find', async () => {
    render(<SelectField label="Kind" options={options} />);

    expect(screen.queryAllByShadowRole('option')).toEqual([]);

    await userEvent.click(screen.getByShadowRole('combobox', { name: 'Kind' }));
    expect(screen.getAllByShadowRole('option')).toHaveLength(2);

    await userEvent.click(screen.getByShadowRole('option', { name: 'Alpha' }));
    expect(screen.queryAllByShadowRole('option')).toEqual([]);
  });

  it('a field is found by its role and name, not by its label', () => {
    render(<TextField label="Name" />);

    expect(screen.queryByShadowLabelText('Name')).toBeNull();
    expect(screen.getByShadowRole('textbox', { name: 'Name' })).toBeInstanceOf(HTMLInputElement);
  });

  it('clear() does not work on a field, Backspace does', async () => {
    const onChange = vi.fn();

    render(<TextField label="Name" defaultValue="A" onChange={onChange} />);

    const input = screen.getByShadowRole('textbox', { name: 'Name' });

    await expect(userEvent.clear(input)).rejects.toThrow('could not be focused');

    await userEvent.type(input, '{Backspace}');
    expect(onChange).toHaveBeenLastCalledWith('');
  });

  it('a field\'s value and validity are the element\'s', async () => {
    const { container } = render(<SelectField label="Kind" options={options} required />);
    const field = container.firstElementChild as SelectFieldElement;

    expect(field.validity.valid).toBe(false);

    await userEvent.click(screen.getByShadowRole('combobox', { name: /Kind/ }));
    await userEvent.click(screen.getByShadowRole('option', { name: 'Beta' }));

    expect(field.value).toBe('b');
    expect(field.validity.valid).toBe(true);
  });

  it('a message shows after the user left the field', async () => {
    render(<TextField label="Name" required />);

    const input = screen.getByShadowRole('textbox', { name: /Name/ });

    await userEvent.type(input, 'a{Backspace}');
    await userEvent.tab();

    expect(screen.getByShadowText('Please fill in this field.')).toBeTruthy();
  });
});
