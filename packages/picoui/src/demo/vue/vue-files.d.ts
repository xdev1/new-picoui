// A `.vue` file as `tsc` sees it: some component (Vite compiles it, `tsc` does not read it).
declare module '*.vue' {
  import type { Component } from 'vue';

  const component: Component;

  export default component;
}
