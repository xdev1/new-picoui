import type { MenuEntry, NavTreeItem } from '../../index.js';
import { svgUrl } from '../nav-tree/styles.js';
import type { createLocalizer } from '../shared/texts.js';

export { taskMenuOf };

// The menu's icons, as CSS images. Close: Tabler's `x` (MIT). The others are the package's own, in the line icons'
// style: a task as a small upright tab, an × for what goes (the task between two ×; the task and an × on its right;
// a stack of tasks, the front one crossed out).
const closeIcon = svgUrl(`<path d='M18 6 6 18M6 6l12 12'/>`, '1.75');
const closeOthersIcon = svgUrl(
  `<rect x='9' y='6.5' width='6' height='11' rx='1.5'/><path d='m2.5 10 4 4m0-4-4 4M17.5 10l4 4m0-4-4 4'/>`,
  '1.75',
);
const closeRightIcon = svgUrl(
  `<rect x='3' y='6.5' width='6' height='11' rx='1.5'/><path d='m14 9 6 6m0-6-6 6'/>`,
  '1.75',
);
const closeAllIcon = svgUrl(
  `<path d='M8 4h10a2 2 0 0 1 2 2v10'/><rect x='4' y='8' width='12' height='12' rx='2'/><path d='m8 12 4 4m0-4-4 4'/>`,
  '1.75',
);

/**
 * The context menu of a task of the taskbar: Close, Close others, Close to the right, Close all. An entry that would
 * close nothing more than "Close" is left out. `close` gets the ids of a choice, in the taskbar's order with the
 * active one last: the app shows another item only once.
 */
function taskMenuOf(
  tasks: readonly NavTreeItem[],
  id: string,
  active: string,
  text: ReturnType<typeof createLocalizer>,
  close: (ids: readonly string[]) => void,
): MenuEntry[] {
  const ids = tasks.map((task) => task.id);
  const others = ids.filter((each) => each !== id);
  const right = ids.slice(ids.indexOf(id) + 1);
  const activeLast = (list: readonly string[]) => [...list].sort((a, b) => Number(a === active) - Number(b === active));

  const entry = (label: string, icon: string, list: readonly string[]): MenuEntry => ({
    label,
    icon,
    onSelect: () => close(activeLast(list)),
  });

  return [
    entry(text('cockpitTaskClose', null), closeIcon, [id]),
    ...(others.length === 0 ? [] : [entry(text('cockpitTaskCloseOthers', null), closeOthersIcon, others)]),
    ...(right.length === 0 ? [] : [entry(text('cockpitTaskCloseRight', null), closeRightIcon, right)]),
    ...(others.length === 0 ? [] : [entry(text('cockpitTaskCloseAll', null), closeAllIcon, ids)]),
  ];
}
