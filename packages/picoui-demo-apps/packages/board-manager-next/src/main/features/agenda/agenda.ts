import type { RecordOf } from 'app-kit';

import type { agendaItem, agendaSection } from '../../domain/entities.js';

export type { AgendaPart, NumberedItem };
export { agendaOf, numbered };

type Item = RecordOf<typeof agendaItem>;

type Section = Pick<RecordOf<typeof agendaSection>, 'id' | 'title'>;

/** An item with its number: `2`, or `2.1` in an agenda with sections. */
type NumberedItem = { readonly number: string; readonly item: Item };

/** A section with its items; `title` is `undefined` for the items without a section, whose `key` is `''`. */
type AgendaPart = {
  readonly key: string;
  readonly number: string;
  readonly title: string | undefined;
  readonly items: readonly NumberedItem[];
};

/**
 * The agenda in its order: the sections (also empty ones) with their items, then, if there are any, the items without
 * a section. An agenda without sections is one part without a number (`''`), its items numbered `1`, `2`, ….
 */
function agendaOf(sections: readonly Section[], items: readonly Item[]): readonly AgendaPart[] {
  const known = new Set(sections.map((section) => section.id));
  const keyOf = (item: Item) => (item.section !== undefined && known.has(item.section) ? item.section : '');
  const parts = [...sections.map(({ id, title }) => ({ key: id, title })), { key: '', title: undefined }];
  const flat = sections.length === 0;

  return parts
    .map((part) => ({ ...part, items: items.filter((item) => keyOf(item) === part.key) }))
    .filter((part) => part.key !== '' || part.items.length > 0)
    .map((part, index) => ({
      ...part,
      number: flat ? '' : String(index + 1),
      items: part.items.map((item, position) => ({
        item,
        number: flat ? String(position + 1) : `${index + 1}.${position + 1}`,
      })),
    }));
}

/** A number with its title: `2. Finance`, `2.1 Annual accounts`. */
function numbered(number: string, title: string): string {
  return number.includes('.') ? `${number} ${title}` : `${number}. ${title}`;
}
