interface ImportMetaEnv {
  /** The adapter behind the shell's ports: `in-memory` (made-up data in the page), else Supabase. */
  readonly VITE_BACKEND?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_KEY?: string;
  /** Where App Desk's demo is, for its entry in picoui's explorer (`demo-apps.ts`). */
  readonly VITE_APP_DESK_URL?: string;
}
