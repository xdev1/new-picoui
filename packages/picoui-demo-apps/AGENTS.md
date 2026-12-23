# picoui-demo-apps

Whole React apps on picoui, which picoui's explorer shows as its group "Demo apps": the board manager and the file center,
and the board manager again on `app-kit` (`packages/board-manager-next/`, see its `AGENTS.md`).
Optional: without this package the explorer has no such group, and everything else in it is the same.

- picoui's conventions apply (`../picoui/CONVENTIONS.md`). Except: a route file exports its route on the declaration, as
  TanStack Router documents it (`export const Route = createFileRoute(…)({ … })`), and the board manager's own texts have
  dots in their keys (`home.attention.allGood`).
- `demo-apps.ts`: what picoui's explorer looks for in every folder beside its own (`demoApps`, the type `DemoApp` in picoui's
  `src/explorer/demo-apps.ts`): per app its id, title, description, icon and `load()`, which imports the app when its page is
  opened.
  - picoui's explorer names this package nowhere; this one depends on `picoui` and uses its public entries only.
- The package has no explorer and no server of its own: `npm run dev` in the root shows the apps.
- An app is a custom element around a React root, as high as its container. Its look (the provider's theme, its values as
  the page's custom properties, `--ui-text-color` and so on, the color scheme) is the page's, its language `<html lang>`, its routes are mirrored in the hash after
  its id.
- The router's types (`Register`, in each app's `app/router-types.ts`) are the app's own: the package's check leaves those
  files out (`tsconfig.json`: the routes untyped there), and each app has a `tsconfig.json` that checks it with its own
  router (a step each of `npm run typecheck`). So two apps with routers live in one package.
- `tsconfig.json` has the condition `source`, like picoui's: picoui is read from its source, not from `dist/`.
- `typescript` is the stable one, not picoui's pinned release candidate: `react-i18next` accepts no pre-release.
- No tests.

## The kit

The package `app-kit` (`packages/app-kit/`, a workspace of the root) is what the apps will be built on: its decisions are
in its `AGENTS.md`. The board manager and the file center stay on the kit below; board-manager-next is built on it.

What an app needs on top of picoui (`src/main/kit/`, shared by the apps), their own code and no part of picoui:
`AppRoot` (picoui's root with the adapter of the app's i18next, the saved filters' store, the tables' defaults), `AppFrame`
(picoui's app frame on the router: the modules' hrefs, the active module, the crumbs of the routes'
`staticData.crumb`, Back and Forward), `useFrameNav` (where the frame shows the modules, its `nav`: `rail` at first, then
the user's choice, kept per browser and app), the routes mirrored in the hash (`mirrorInHash`), `RecordPage` (the page
header, tabs, a record's fields with "Edit" and "Delete"), `StatusView` (the `<ui-status-view>` element in React),
`useForm` (a form engine with Zod, whose `field` has the fields' bindings and whose `DialogForm` is picoui's),
`useFlows` (a form dialog then a toast; a confirmation that runs a change then a toast), `DataTable` (the
controller's options and the component's settings as props of one component, with the app's defaults;
`useDataTableController()` a remote control without options), `useTableActions` (New, Open, Edit, Delete),
`useQuerySource` and `useFindSource` (a table's source through TanStack Query), `useSavedTableFilters`, `FileUpload`
(the file upload with the app's texts).

## The board manager

A whole React app on picoui (`src/main/board-manager/`): boards and committees, their meetings, agendas,
minutes and documents, on a fake server in memory. It shows picoui's parts working together, and what an app
adds itself.

- Its architecture is an app's, not a demo page's: `domain/` (types and rules, no UI), `infra/in-memory/` (the fake
  server: repositories on a Zustand store, seeded), `features/<feature>/` (its data hooks on TanStack Query, its
  flows, its tables), `routes/` (TanStack Router's file routes; a route file exports `Route`), `shared/` (the forms,
  the i18n, the layout parts), `app/` (the services, the router, the app's element).
- Its texts: the app's own i18next instance with MessageFormat 2 (`shared/lib/i18n/`, English and German, following
  `<html lang>`), with picoui's translations as it ships them (`locales/`: `ui`) and
  the form engine's (the kit's `locales/`, `formValidation`).
- Its layout: plain elements with the app's
  CSS on the theme's values (the page's `--ui-…` properties; `shared/ui/layout.tsx`: `Stack`, `Group`, `Grid`, `Text`, `Title`, `Badge`,
  `Paper`, `Avatar`, `Anchor`; `app/board-manager.css`, the block `board-manager`; the kit's `kit.css`, the block
  `app-kit`). An icon is given once as its paths (`shared/shared.tsx`): as content (`appIcons`) and as a CSS image
  (`iconImages`: the app frame's modules, the tables' actions).
- The sliders at the end of the app frame's header: a menu of where the modules are (the kit's `useFrameNav`).
- The minutes of an agenda item are a plain text (a textarea field), shown with their line breaks.
- It has no theme of its own: the page's provider's reaches it, so it follows the explorer's settings.
- The route tree is generated from `routes/` into `app/route-tree.ts` (`tsr.config.json` beside the routes) by
  `npm run routes`, the first step of `npm run typecheck`: to be run after a change of the route files, the running explorer
  does not do it.
  - It is checked in, unlike other generated files: picoui's explorer imports the app without a tool of this package. The
    formatters leave it alone.

## The file center

A second whole React app (`src/main/file-center/`): storages, folders and files like a file manager, with
favorites, the recent files and a trash, on a fake server in memory. Built like the board manager, on the same kit.

- Its architecture: `domain/` (folders, files, queries, the repository interfaces), `infra/in-memory/` (the fake
  server, seeded), `features/browser/` (the folders and files: the service, the flows, the tables' parts; its
  `index.ts` is the only import path for the other features), `features/home|recent|favorites|trash/`, `shared/`
  (the icons, the formatting, the i18n), `app/` (the wiring, the routes, the app's element).
- Its routes are made in code (`app/router.tsx`), not from files: no generated tree.
- The sliders at the end of the app frame's header: the board manager's menu of where the modules are.
- The module "Files": the folder tree beside the open folder's table (gone in a narrow app); the breadcrumb is the
  folder's path (the app frame's `crumbs`).
- The folder trees (the side tree, the Move dialog's) are picoui's tree view (`TreeView`), their nodes made
  from the folders (`toTreeNodes`). The side tree's expanded nodes are the app's state: what the user expanded, and
  always the path to the open folder. In the Move dialog the folders that cannot be chosen are disabled nodes.
- Its dialogs' forms are picoui's `DialogForm` with their own state (a name, a target folder), without the
  kit's form engine: one field each.
- English only: its texts are in its code, its i18next instance (the building blocks' texts) stays English.
- Its layout: plain elements with the app's CSS on the theme's values (the page's `--ui-…` properties; `app/file-center.css`, the block
  `file-center`); a share is a `<progress>`. Its icons like the board manager's (`shared/ui/icons.tsx`: `appIcons`,
  `iconImages`), with filled ones (a table's folder, a favorite's star) as content only.
