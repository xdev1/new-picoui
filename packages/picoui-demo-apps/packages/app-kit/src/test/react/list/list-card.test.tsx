import { cleanup, render, waitFor } from '@testing-library/react';
import type { DataProvider } from 'domain-spec';
import { inMemoryProvider, seed } from 'domain-spec';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { board, domain, meeting, organization, person } from '../../../../../domain-spec/src/test/model.js';
import { AppRoot, AppRouter, defineApp, entityModule, ListCard, page } from '../../../main/index.js';

const at = (day: number) => Temporal.PlainDateTime.from({ year: 2027, month: 1, day, hour: 9 });

const provider = () =>
  inMemoryProvider(domain, {
    seed: [
      seed(organization, [{ id: 'o1', name: 'Acme' }]),
      seed(person, [{ id: 'p1', name: 'Ada', email: 'ada@example.com', organization: 'o1' }, {
        id: 'p2',
        name: 'Ben',
        email: 'ben@example.com',
      }]),
      seed(board, [{ id: 'b1', name: 'Works Council' }]),
      seed(meeting, [3, 1, 2].map((day) => ({ id: `m${day}`, title: `Meeting ${day}`, board: 'b1', start: at(day) }))),
    ],
  });

function show(card: ReactElement, data: DataProvider = provider()): HTMLElement {
  window.location.hash = '#/';

  const app = defineApp({
    domain,
    title: 'Boards',
    home: page(() => card),
    texts: {
      meetingNext: 'Next meetings',
      meetingNextHelp: 'From today on.',
      meetingNextEmpty: 'No planned meetings.',
    },
    modules: { meetings: entityModule(meeting), boards: entityModule(board) },
  });

  return render(
    <AppRoot app={app} data={data}>
      <AppRouter />
    </AppRoot>,
  ).container;
}

const cardOf = (container: HTMLElement) => container.querySelector('.app-kit__card');

const entriesOf = (container: HTMLElement) =>
  [...container.querySelectorAll('.app-kit__card-entry')].map((each) => each.textContent);

const headingOf = (container: HTMLElement) =>
  (cardOf(container)?.parentElement as (HTMLElement & { heading: string }) | null)?.heading;

describe('a card of an entity\'s first records', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    window.location.hash = '';
  });

  it('shows the first ones in their order, as links, and how many there are', async () => {
    const container = show(<ListCard entity={meeting} textKey="meetingNext" sort="start" limit={2} />);

    await waitFor(() => expect(entriesOf(container)).toEqual(['Meeting 1', 'Meeting 2']));

    expect(headingOf(container)).toBe('Next meetings');
    expect(cardOf(container)?.textContent).toContain('From today on.');
    expect(cardOf(container)?.textContent).toContain('and 1 more');
    expect(cardOf(container)?.parentElement?.querySelector('[slot="actions"]')?.textContent).toBe('3');

    const link = container.querySelector('.app-kit__card-entry [href], .app-kit__card-entry .app-kit__card-line > *');

    expect((link as unknown as { href: string }).href).toContain('meetings/m1');
  });

  it('is named after the entity without a key of its own', async () => {
    const container = show(<ListCard entity={meeting} />);

    await waitFor(() => expect(entriesOf(container)).toHaveLength(3));
    expect(headingOf(container)).toBe('Meetings');
  });

  it('shows fields by their type, or what the app makes of the record, without the empty ones', async () => {
    const container = show(
      <ListCard
        entity={meeting}
        where={{ start: { max: at(1) } }}
        start={(each) => <b>{each.start.day}</b>}
        subtitle={['start', 'start']}
        end={() => ['one', undefined, '', false, 'two']}
      />,
    );

    await waitFor(() => expect(entriesOf(container)).toHaveLength(1));

    const [entry] = container.querySelectorAll('.app-kit__card-entry');

    expect(entry?.children[0]?.innerHTML).toBe('<b>1</b>');
    expect(entry?.querySelector('.app-kit__card-note')?.textContent).toMatch(/^Jan 1, 2027.* · Jan 1, 2027/);
    expect(entry?.lastElementChild?.textContent).toBe('one · two');
  });

  it('leaves out a place whose fields are empty', async () => {
    const container = show(<ListCard entity={person} sort="name" end={(each) => each.organization} />);

    await waitFor(() => expect(entriesOf(container)).toEqual(['Adao1', 'Ben']));
  });

  it('says so without records, by the app\'s text or its own', async () => {
    const none = { title: 'Nobody' };
    const own = show(<ListCard entity={meeting} textKey="meetingNext" where={none} />);

    await waitFor(() => expect(cardOf(own)?.textContent).toContain('No planned meetings.'));
    cleanup();

    const kits = show(<ListCard entity={meeting} where={none} />);

    await waitFor(() => expect(cardOf(kits)?.textContent).toBe('Nothing here.'));
  });

  it('says that loading failed, and loads again when asked', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 200 });

    const data = provider();
    const find = vi.spyOn(data, 'find').mockRejectedValue(new Error('offline'));
    const container = show(<ListCard entity={meeting} />, data);

    try {
      await vi.advanceTimersByTimeAsync(20_000);
      await waitFor(() => expect(cardOf(container)?.textContent).toContain('could not be loaded'));

      find.mockRestore();
      container.querySelector<HTMLElement>('.app-kit__card [role="alert"] > *')?.click();

      await vi.advanceTimersByTimeAsync(5_000);
      await waitFor(() => expect(entriesOf(container)).toHaveLength(3));
    } finally {
      vi.useRealTimers();
    }
  });

  it('checks its fields and conditions by the entity', () => {
    // @ts-expect-error: no field of the entity.
    const subtitle = <ListCard entity={meeting} subtitle={['bord']} />;
    // @ts-expect-error: a text has no such condition.
    const where = <ListCard entity={meeting} where={{ title: { min: 1 } }} />;

    expect([subtitle, where]).toHaveLength(2);
  });
});
