import type {
  UseGlobalFiltersInstanceProps,
  UseGlobalFiltersOptions,
  UseGlobalFiltersState,
  UsePaginationInstanceProps,
  UsePaginationState,
  UseRowSelectInstanceProps,
  UseRowSelectRowProps,
  UseRowSelectState,
  UseSortByColumnOptions,
  UseSortByColumnProps,
  UseSortByOptions,
  UseSortByState,
} from 'react-table'
import type { Align } from '../components/generic/Table/table'

// @types/react-table leaves plugin props out of its types until a project merges them in. These are
// the plugins our TypeScript tables use, so a table that skips one still sees its props here.
declare module 'react-table' {
  interface TableOptions<D extends object>
    extends UseGlobalFiltersOptions<D>, UseSortByOptions<D> {}

  interface TableInstance<D extends object>
    extends
      UseGlobalFiltersInstanceProps<D>,
      UsePaginationInstanceProps<D>,
      UseRowSelectInstanceProps<D> {}

  interface TableState<D extends object>
    extends
      UseGlobalFiltersState<D>,
      UsePaginationState<D>,
      UseRowSelectState<D>,
      UseSortByState<D> {}

  interface ColumnInterface<D extends object> extends UseSortByColumnOptions<D> {
    align?: Align
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- merging needs an interface
  interface ColumnInstance<D extends object> extends UseSortByColumnProps<D> {}

  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- merging needs an interface
  interface Row<D extends object> extends UseRowSelectRowProps<D> {}
}
