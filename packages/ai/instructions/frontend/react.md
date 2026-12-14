# React conventions

- Function components and hooks only. No class components.
- No return type on a component: typed props, the return type inferred, as the React docs write them. Only a
  component that a package exports keeps an explicit type (`: ReactElement`), so its public type stays stable and
  readable.
- The props' type: always a named `<Component>Props`, also for one prop, one prop per line, declared right above the
  component; the component destructures it. Never inline: the names and their types in one long line, or the type's
  lines between the function's name and its body, read badly; and one form for every component, whatever its number
  of props.
  ```tsx
  type OrderRowProps = {
    order: Order;
    onOpen: (order: Order) => void;
  };

  function OrderRow({ order, onOpen }: OrderRowProps) { … }
  ```
- `react` and `react-dom` are peer dependencies of a package, never dependencies: the app has one React.
