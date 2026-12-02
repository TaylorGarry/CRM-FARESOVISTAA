import { type ReactNode } from 'react';

interface Column<T = any> {
  key: keyof T | string;
  label: string;
  render?: (value: any, record: T) => ReactNode;
  className?: string;
}

interface MasterTableProps<T = any> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  emptyMessage?: string;
  actions?: (record: T) => ReactNode;
}

export const MasterTable = <T extends Record<string, any>>({
  columns, data, loading = false, emptyMessage = 'No records found', actions,
}: MasterTableProps<T>) => {
  /* ---------- Loading state ---------- */
  if (loading) {
    return (
      <div className="relative overflow-hidden bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />
        <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-slate-500">
          <svg className="w-8 h-8 animate-spin text-sky-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          Loading...
        </div>
      </div>
    );
  }

  /* ---------- Empty state ---------- */
  if (data.length === 0) {
    return (
      <div className="relative overflow-hidden bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />
        <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-sky-50 text-sky-500 mb-3">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </span>
          <p className="text-[13px] font-medium text-slate-600">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* ---------- Desktop / tablet table (md+) ---------- */}
      <div className="hidden md:block overflow-x-auto bg-white rounded-xl border border-slate-200 shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gradient-to-r from-slate-800 to-slate-700 text-white">
            <tr>
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide"
                >
                  {col.label}
                </th>
              ))}
              {actions && (
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {data.map((record, index) => (
              <tr key={index} className="hover:bg-sky-50/50 transition-colors">
                {columns.map((col) => (
                  <td key={String(col.key)} className="px-4 py-3 text-slate-700">
                    {col.render
                      ? col.render(record[col.key as keyof T], record)
                      : record[col.key as keyof T] ?? '-'}
                  </td>
                ))}
                {actions && (
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">{actions(record)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ---------- Mobile stacked cards (< md) ---------- */}
      <div className="md:hidden space-y-3">
        {data.map((record, index) => (
          <div key={index} className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            {/* Card header — first column as title, last column (status) if rendered */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200">
              <div className="min-w-0 text-[13px] font-bold text-slate-800 truncate">
                {columns[0]
                  ? (columns[0].render
                      ? columns[0].render(record[columns[0].key as keyof T], record)
                      : record[columns[0].key as keyof T] ?? '-')
                  : '-'}
              </div>
              {columns.length > 1 && (
                <div className="shrink-0">
                  {(() => {
                    const lastCol = columns[columns.length - 1];
                    return lastCol.render
                      ? lastCol.render(record[lastCol.key as keyof T], record)
                      : record[lastCol.key as keyof T] ?? '-';
                  })()}
                </div>
              )}
            </div>

            {/* Card body — remaining columns as labeled fields */}
            {columns.length > 2 && (
              <div className="grid grid-cols-2 gap-x-3 gap-y-2 p-3">
                {columns.slice(1, -1).map((col) => (
                  <div key={String(col.key)} className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-0.5">
                      {col.label}
                    </p>
                    <p className="text-[13px] text-slate-800 break-words">
                      {col.render
                        ? col.render(record[col.key as keyof T], record)
                        : record[col.key as keyof T] ?? '-'}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Card actions */}
            {actions && (
              <div className="flex items-center justify-end gap-2 px-3 py-2 border-t border-slate-200 bg-slate-50/60">
                {actions(record)}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
};