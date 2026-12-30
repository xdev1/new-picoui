import { afterEach, describe, expect, it, vi } from 'vitest';

import { organization } from '../../../../domain-spec/src/test/model.js';
import type { EntityFormOptions } from '../../main/record/entity-form.js';
import { createEntityForm, isInput } from '../../main/record/entity-form.js';
import type { HashRouter } from '../../main/router/hash-router.js';
import { viewKitOf } from '../view-kit.js';

type Guard = Parameters<HashRouter['guard']>[0];

function setUp(options: Partial<EntityFormOptions>) {
  const guards = new Set<Guard>();
  const router = {
    guard: (guard: Guard) => {
      guards.add(guard);

      return () => guards.delete(guard);
    },
  } as unknown as HashRouter;
  const kit = viewKitOf(router);
  const model = createEntityForm(kit, { entity: organization, ...options });
  const listener = vi.fn();
  const end = model.subscribe(listener);

  const formOf = () => {
    const state = model.state();

    if (state.mode !== 'edit' && state.mode !== 'create') {
      throw new Error(`There is no form, but "${state.mode}".`);
    }

    return state.form;
  };

  return { kit, model, listener, end, guards, formOf };
}

const loaded = async (options: Partial<EntityFormOptions> = {}) => {
  const parts = setUp({ id: 'o1', ...options });

  await vi.waitFor(() => expect(parts.model.state().mode).toBe('view'));

  return parts;
};

afterEach(() => vi.restoreAllMocks());

describe('the form of an entity', () => {
  it('shows its record, and takes the form in its place', async () => {
    const { model, formOf } = await loaded();

    expect(model.state()).toMatchObject({ mode: 'view', editable: true, record: { name: 'Acme' } });

    model.edit();

    expect(model.state()).toMatchObject({ mode: 'edit', record: { name: 'Acme' } });
    expect(formOf().state().bindings['name']?.value).toBe('Acme');
    expect(model.state()).toBe(model.state());
  });

  it('is not edited where the app only shows it', async () => {
    const { model } = await loaded({ viewOnly: true });

    expect(model.state()).toMatchObject({ editable: false });

    model.edit();

    expect(model.state().mode).toBe('view');
  });

  it('says that a record is missing', async () => {
    const { model } = setUp({ id: 'lost' });

    await vi.waitFor(() => expect(model.state().mode).toBe('missing'));
  });

  it('asks before changes go, and keeps the form when they stay', async () => {
    const { kit, model, formOf, guards } = await loaded();

    model.edit();
    formOf().state().bindings['name']?.onChange('Other');
    expect([...guards][0]?.isNeeded()).toBe(true);

    vi.mocked(kit.flows.askDiscard).mockResolvedValueOnce(false);
    await model.cancel();
    expect(model.state().mode).toBe('edit');

    await model.cancel();
    expect(model.state().mode).toBe('view');
    expect(guards.size).toBe(0);
  });

  it('is edited only once the forms in its content are given up', async () => {
    const { model } = await loaded();
    const inner = await loaded();
    const end = model.nest(inner.model);

    inner.model.edit();
    inner.formOf().state().bindings['name']?.onChange('Other');

    vi.mocked(inner.kit.flows.askDiscard).mockResolvedValueOnce(false);
    model.edit();
    await vi.waitFor(() => expect(inner.kit.flows.askDiscard).toHaveBeenCalledOnce());
    expect([model.state().mode, inner.model.state().mode]).toEqual(['view', 'edit']);

    model.edit();
    await vi.waitFor(() => expect(model.state().mode).toBe('edit'));
    expect(inner.kit.flows.askDiscard).toHaveBeenCalledTimes(2);
    expect(inner.model.state().mode).toBe('view');

    await model.cancel();
    end();
    model.edit();
    expect(model.state().mode).toBe('edit');
  });

  it('starts with a form without an id, and says when it is given up', async () => {
    const onCancel = vi.fn();
    const { model, guards } = setUp({ onCancel });

    expect(model.state()).toMatchObject({ mode: 'create', record: undefined });
    expect(guards.size).toBe(1);

    await model.cancel();

    expect(onCancel).toHaveBeenCalledOnce();
    // Before the app goes on: else its own way out would be asked.
    expect(guards.size).toBe(0);
  });

  it('starts anew without a place to go to', async () => {
    const { model, formOf } = setUp({});
    const first = formOf();

    await model.cancel();

    expect(formOf()).not.toBe(first);
  });

  it('reports a message no field on the page shows', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { model } = setUp({});
    const end = model.place('name');

    await model.save();
    expect(error).not.toHaveBeenCalled();

    end();
    await model.save();
    expect(error.mock.calls[0]?.[0]).toContain('does not show: name');
  });

  it('knows what is typed: no computed field, also by a group\'s path', () => {
    expect(isInput(organization, 'edit', 'address.city')).toBe(true);
    expect(isInput(organization, 'create', 'people')).toBe(false);
  });
});
