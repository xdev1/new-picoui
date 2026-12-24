export { CalendarDot };

type CalendarDotProps = {
  color: string;
};

// The color of a calendar beside its name, or beside what is in it.
function CalendarDot({ color }: CalendarDotProps) {
  return <span className="organizer__dot" style={{ backgroundColor: color }} aria-hidden />;
}
