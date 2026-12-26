interface ImportMetaEnv {
  /** The adapter behind the shell's ports: `in-memory` (made-up data in the page), else Supabase. */
  readonly VITE_BACKEND?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_KEY?: string;
}
