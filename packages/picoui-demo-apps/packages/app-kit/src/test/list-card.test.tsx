import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppRoot } from 'picoui/react';

import { domain, MeetingId } from '../../../../../domain-spec/src/test/board-manager.js';
import { admin, backendOf } from '../../../../../domain-spec/src/test/engine/board-manager-engine.js';
import { DataRoot, ListCard, useData } from '../main/index.js';
import { click, renderView } from './view.js';

const { meeting } = domain.entities;

afterEach(cleanup);

const entriesOf = (container: HTMLElement) =>
  [...container.querySelectorAll('.app-kit__card-entry')].map((each) => each.textContent);

describe('ListCard', () => {
  it('shows the first records and how many more there are', async () => {
    const { container, data } = renderView(
      <ListCard
        entity={meeting}
        heading="Meetings"
        help="All of them"
        sort="title"
        limit={2}
        include={{ board: ['name'] }}
        title={({ title }) => title}
        subtitle={({ related }) => ` (${related.board?.name})`}
      />,
    );
    const { records, total } = await data.find(meeting, { sort: 'title', include: { board: ['name'] } });

    await waitFor(() =>
      expect(entriesOf(container)).toEqual(
        records.slice(0, 2).map(({ title, related }) => `${title} (${related.board?.name})`),
      )
    );
    expect(container.textContent).toContain('All of them');
    expect(container.textContent).toContain(`and ${total - 2} more`);
  });

  it('follows the changes, and says it when nothing is left', async () => {
    const RemoveButton = () => {
      const data = useData();

      return <button type="button" onClick={() => void data.remove(meeting, [MeetingId.of('m1')])}>Remove</button>;
    };

    const { container } = renderView(
      <>
        <ListCard
          entity={meeting}
          heading="Meetings"
          empty="Nothing to do"
          where={{ title: 'Budget' }}
          title={({ title }) => title}
        />
        <RemoveButton />
      </>,
    );

    await waitFor(() => expect(entriesOf(container)).toEqual(['Budget']));
    await click(container.querySelector('button') ?? undefined);
    await waitFor(() => expect(container.textContent).toContain('Nothing to do'));
  });

  it('says that loading failed, and loads again when asked', async () => {
    // The load is tried again some times first, a while later each.
    vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 200 });

    const data = backendOf().dataFor(admin);
    const find = vi.spyOn(data, 'find').mockRejectedValue(new Error('offline'));

    try {
      const { container } = render(
        <DataRoot data={data}>
          <AppRoot>
            <ListCard entity={meeting} heading="Meetings" title={({ title }) => title} />
          </AppRoot>
        </DataRoot>,
      );

      await vi.advanceTimersByTimeAsync(20_000);
      await waitFor(() => expect(container.textContent).toContain('could not be loaded'));

      find.mockImplementation(backendOf().dataFor(admin).find);
      await click(container.querySelector<HTMLElement>('[role="alert"] > *') ?? undefined);
      await vi.advanceTimersByTimeAsync(5_000);
      await waitFor(() => expect(entriesOf(container)).toHaveLength(5));
    } finally {
      vi.useRealTimers();
    }
  });
});
