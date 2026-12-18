UI elements for any stack: custom elements, with React and Vue components on top of them. Form fields, buttons, tabs,
menus, dialogs, toasts, a data table, a tree view, a file upload and the frame of an app, all with one theme and one
set of texts. This demo is built with them: its frame is the cockpit, this page its start page.

```sh
npm install picoui
```

- **One package, three stacks**: `picoui/all` registers the elements, `picoui/react` and `picoui/vue` have the
  components. The switch in the top bar shows every example in each of them.
- **No runtime dependency**: an ES module for the latest Chrome, Edge, Firefox and Safari. React (19 or later) and Vue
  (3.5 or later) are needed only for their components.
- **One theme**: the default look, or the look of Fluent UI or Mantine beside those libraries; see the settings in the
  top bar.
- **Any i18n library**: the texts come through an adapter of the app's; without one they are English.
- **Each page** below has an overview, its examples with their source, and the reference of its API.

An early version: the API may still change with every release. License: MIT.
