export { iconImages, PencilIcon, SettingsIcon, TrashIcon };

// Tabler's icons (MIT), each as the paths of its SVG (24 by 24).
const iconPaths = {
  open: ['M5 12l14 0', 'M13 18l6 -6', 'M13 6l6 6'],
  add: ['M12 5l0 14', 'M5 12l14 0'],
  edit: ['M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4', 'M13.5 6.5l4 4'],
  upload: ['M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2', 'M7 9l5 -5l5 5', 'M12 4l0 12'],
  download: ['M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2', 'M7 11l5 5l5 -5', 'M12 4l0 12'],
  settings: [
    'M12 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
    'M4 6l8 0',
    'M16 6l4 0',
    'M6 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
    'M4 12l2 0',
    'M10 12l10 0',
    'M15 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
    'M4 18l11 0',
    'M19 18l1 0',
  ],
  remove: [
    'M4 7l16 0',
    'M10 11l0 6',
    'M14 11l0 6',
    'M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12',
    'M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3',
  ],
} as const;

type IconName = keyof typeof iconPaths;

// An icon as a CSS image (`url(…)` of its SVG): what the data table draws an action's icon from, as a mask.
const imageOf = (paths: readonly string[]) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${
        paths.map((path) => `<path d='${path}'/>`).join('')
      }</svg>`,
    )
  }")`;

/** The icons of the tables' standard actions as CSS images, also for a table of the app's own. */
const iconImages = {
  open: imageOf(iconPaths.open),
  add: imageOf(iconPaths.add),
  edit: imageOf(iconPaths.edit),
  remove: imageOf(iconPaths.remove),
  upload: imageOf(iconPaths.upload),
  download: imageOf(iconPaths.download),
} as const;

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
      {iconPaths[name].map((path) => <path key={path} d={path} />)}
    </svg>
  );
}

const PencilIcon = () => <Icon name="edit" />;

const TrashIcon = () => <Icon name="remove" />;

const SettingsIcon = () => <Icon name="settings" />;
