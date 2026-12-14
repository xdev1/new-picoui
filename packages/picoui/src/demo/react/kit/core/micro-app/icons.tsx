import { constant } from '../utils.js';

export { ICON_IMAGES, PencilIcon, TrashIcon };

// Tabler's icons (MIT), each as the paths of its SVG (24 by 24).
const ICON_PATHS = constant({
  open: ['M5 12l14 0', 'M13 18l6 -6', 'M13 6l6 6'],
  add: ['M12 5l0 14', 'M5 12l14 0'],
  edit: ['M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4', 'M13.5 6.5l4 4'],
  remove: [
    'M4 7l16 0',
    'M10 11l0 6',
    'M14 11l0 6',
    'M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12',
    'M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3',
  ],
});

type IconName = keyof typeof ICON_PATHS;

// An icon as a CSS image (`url(…)` of its SVG): what the data table draws an action's icon from, as a mask.
const imageOf = (paths: readonly string[]) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${
        paths.map((path) => `<path d='${path}'/>`).join('')
      }</svg>`,
    )
  }")`;

// The icons of the tables' standard actions.
const ICON_IMAGES = constant({
  open: imageOf(ICON_PATHS.open),
  add: imageOf(ICON_PATHS.add),
  edit: imageOf(ICON_PATHS.edit),
  remove: imageOf(ICON_PATHS.remove),
});

type IconProps = {
  name: IconName;
};

// An icon as content (a button's), drawn in `currentColor`.
function Icon({ name }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {ICON_PATHS[name].map((path) => <path key={path} d={path} />)}
    </svg>
  );
}

const PencilIcon = () => <Icon name="edit" />;

const TrashIcon = () => <Icon name="remove" />;
