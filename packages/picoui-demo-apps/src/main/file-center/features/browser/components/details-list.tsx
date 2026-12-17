export { DetailsList };

type DetailsListProps = {
  /** A label and its value each; a row without a value is left out. */
  rows: readonly (readonly [string, string | undefined])[];
};

// The properties of a folder or a file in its drawer: labels and values.
function DetailsList({ rows }: DetailsListProps) {
  return (
    <dl className="file-center__details">
      {rows.filter(([, value]) => value !== undefined).map(([label, value]) => (
        <div key={label} className="file-center__details-row">
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
