import type { IconName } from '../../shared/icon-images.js';
import { iconPaths } from '../../shared/icon-images.js';

export { Icon, SettingsIcon };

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

const SettingsIcon = () => <Icon name="settings" />;
