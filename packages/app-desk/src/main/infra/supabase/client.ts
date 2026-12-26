import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';

export { createSupabaseClient, rowsOf, voidOf };

/** The page's one Supabase client; `null` while `.env.local` does not name the instance. */
function createSupabaseClient(): SupabaseClient | null {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_KEY;

  return url && key ? createClient(url, key) : null;
}

/** The rows of a query's answer; its error thrown. */
function rowsOf<Row>(answer: { data: Row | null; error: { message: string } | null }): Row {
  if (answer.error || answer.data === null) {
    throw new Error(answer.error?.message ?? 'No answer.');
  }

  return answer.data;
}

/** The error of an answer without rows, thrown. `messages`: the texts for Postgres' error codes that have one. */
function voidOf(
  answer: { error: { message: string; code?: string } | null },
  messages: Readonly<Record<string, string>> = {},
): void {
  if (answer.error) {
    throw new Error(messages[answer.error.code ?? ''] ?? answer.error.message);
  }
}
