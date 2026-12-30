export type {
  ColumnSort,
  FilterRenames,
  FilterValue,
  GroupBy,
  GroupTotal,
  RowGroup,
  RowLoader,
  RowPage,
  RowPaging,
  RowQuery,
  RowSource,
  SortDirection,
};

type SortDirection = 'asc' | 'desc';

type ColumnSort<K extends string = string> = { key: K; direction: SortDirection };

type FilterValue = string | number | boolean | null | readonly FilterValue[] | {
  readonly [key: string]: FilterValue;
};

type RowQuery = {
  page: number;
  pageSize: number;
  sort?: ColumnSort | undefined;
  search: string;
  filters: Record<string, FilterValue>;
};

type RowPage<Row> = {
  rows: readonly Row[];
  total: number;
  groups?: readonly GroupTotal[];
};

type GroupTotal = { key: string; total: number };

type GroupBy<Row> = (keyof Row & string) | ((row: Row) => string);

type RowGroup<Row> = { key: string; rows: readonly Row[]; total: number | undefined };

type RowLoader<Row> = (query: RowQuery, signal: AbortSignal) => Promise<RowPage<Row>>;

type RowSource<Row> = RowLoader<Row> | {
  load: RowLoader<Row>;
  onChange?: (listener: () => void) => () => void;
};

type RowPaging = { offset: number; limit: number };

type FilterRenames<C> = Partial<Record<string, keyof C & string>>;
