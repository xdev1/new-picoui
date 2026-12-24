export { Avatar };

type AvatarProps = {
  /** The person's name, whose initials show. */
  name: string;
  size?: 'medium' | 'large';
};

// A person as a circle with the initials of the name beside it, so assistive tech needs none of it.
function Avatar({ name, size = 'medium' }: AvatarProps) {
  const words = name.split(' ');
  const initials = [words[0], words.length > 1 ? words.at(-1) : ''].map((word) => word?.charAt(0) ?? '').join('');

  return <span className="organizer__avatar" data-size={size} aria-hidden>{initials}</span>;
}
