import type { DashboardCard } from '../../src/main/apps.js';

export { cards };

/** The cards of Notes on a workspace's start page. */
const cards: readonly DashboardCard[] = [
  {
    id: 'recent',
    title: 'Recent notes',
    priority: 60,

    async load({ supabase, tenant, locale, timeZone }) {
      const { data, error } = await supabase
        .from('notes_notes')
        .select('title, updated_at, author:profiles (name)')
        .eq('tenant_id', tenant.id)
        .is('deleted_at', null)
        .order('updated_at', { ascending: false })
        .limit(5)
        .overrideTypes<{ title: string; updated_at: string; author: { name: string } | null }[]>();

      if (error) {
        throw new Error(error.message);
      }

      const format = new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        ...(timeZone ? { timeZone } : {}),
      });

      return {
        kind: 'list',
        empty: 'No notes yet.',
        items: data.map((note) => ({
          label: note.title || 'Untitled',
          detail: note.author?.name ?? '',
          time: format.format(new Date(note.updated_at)),
        })),
      };
    },
  },
  {
    id: 'numbers',
    title: 'Notes',
    priority: 20,

    async load({ supabase, tenant }) {
      const [notes, categories] = await Promise.all([
        supabase.from('notes_notes').select('deleted_at').eq('tenant_id', tenant.id),
        supabase.from('notes_categories').select('id').eq('tenant_id', tenant.id),
      ]);

      if (notes.error || categories.error) {
        throw new Error((notes.error ?? categories.error)?.message);
      }

      const deleted = notes.data.filter((note) => note.deleted_at !== null).length;

      return {
        kind: 'numbers',
        items: [
          { value: String(notes.data.length - deleted), label: 'Notes' },
          { value: String(categories.data.length), label: 'Categories' },
          { value: String(deleted), label: 'In the trash' },
        ],
      };
    },
  },
];
