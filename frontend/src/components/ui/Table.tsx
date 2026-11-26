import type { ReactNode } from 'react';

export interface Column<T> {
  key?: string;
  header: string;
  accessor?: keyof T | ((row: T) => ReactNode);
  render?: (row: T) => ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

export interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  emptyMessage?: string;
  loading?: boolean;
  onRowClick?: (row: T) => void;
  className?: string;
}

export function Table<T>({
  columns,
  data,
  keyExtractor,
  emptyMessage = 'No data available',
  loading = false,
  onRowClick,
  className = '',
}: TableProps<T>) {
  const alignClass = (align?: 'left' | 'center' | 'right') => {
    if (align === 'center') return 'text-center';
    if (align === 'right') return 'text-right';
    return 'text-left';
  };

  const renderCell = (col: Column<T>, row: T): ReactNode => {
    if (col.render) return col.render(row);
    if (typeof col.accessor === 'function') return col.accessor(row);
    if (typeof col.accessor === 'string') return (row as Record<string, any>)[col.accessor] ?? '—';
    if (col.key) return (row as Record<string, any>)[col.key] ?? '—';
    return '—';
  };

  return (
    <div className={`w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-zinc-900/50 backdrop-blur-md ${className}`}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.08] bg-zinc-950/60">
              {columns.map((col, idx) => (
                <th
                  key={col.key || (typeof col.accessor === 'string' ? col.accessor : col.header) || idx}
                  className={`py-4 px-6 text-xs font-semibold text-zinc-400 uppercase tracking-wider ${alignClass(
                    col.align
                  )} ${col.className || ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-zinc-400 text-xs">
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-4 h-4 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
                    <span>Loading data...</span>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-zinc-400 text-xs">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row) => (
                <tr
                  key={keyExtractor(row)}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={`
                    transition-colors duration-150
                    hover:bg-white/[0.03]
                    ${onRowClick ? 'cursor-pointer hover:bg-teal-500/[0.04]' : ''}
                  `}
                >
                  {columns.map((col, idx) => (
                    <td
                      key={col.key || (typeof col.accessor === 'string' ? col.accessor : col.header) || idx}
                      className={`py-4 px-6 text-zinc-200 ${alignClass(col.align)} ${
                        col.className || ''
                      }`}
                    >
                      {renderCell(col, row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Table;
