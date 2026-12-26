export { rowsOf };

// PostgreSQL's code of a row that another one's unique value forbids.
const UNIQUE_VIOLATION = '23505';

/** The rows of a query's answer (none for a change), or its error as the sources throw it. */
function rowsOf<Row>({ data, error }: { data: unknown; error: { message: string; code?: string } | null }): Row[] {
  if (error) {
    throw new Error(error.code === UNIQUE_VIOLATION ? 'There is one with this name already.' : error.message);
  }

  return (data ?? []) as Row[];
}
