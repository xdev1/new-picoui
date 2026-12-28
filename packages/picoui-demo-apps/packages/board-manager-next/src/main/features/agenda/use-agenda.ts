import { useList } from 'app-kit/react';
import { useMemo } from 'react';

import { agendaItem, agendaSection } from '../../domain/entities.js';
import type { AgendaPart } from './agenda.js';
import { agendaOf } from './agenda.js';

export { useAgenda };

/** A meeting's agenda, loaded again after each change of it; `undefined` while it loads first. */
function useAgenda(meeting: string): readonly AgendaPart[] | undefined {
  const sections = useList(agendaSection, { where: { meeting } });
  const items = useList(agendaItem, { where: { meeting } });
  const isPending = sections.isPending || items.isPending;

  return useMemo(
    () => (isPending ? undefined : agendaOf(sections.records, items.records)),
    [isPending, sections.records, items.records],
  );
}
