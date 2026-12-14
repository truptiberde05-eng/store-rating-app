// Generic table with clickable column headers (ascending / descending).
//
// columns = [{ key: 'name', label: 'Name', sortable: true, render: (row) => <b>{row.name}</b> }]
// The parent owns sortBy/order and re-fetches from the API when onSort is called.
export default function SortableTable({ columns, rows, sortBy, order, onSort, emptyText = 'No data found' }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {columns.map((col) => {
              const active = col.sortable && col.key === sortBy;
              return (
                <th
                  key={col.key}
                  className={col.sortable ? 'sortable' : ''}
                  onClick={col.sortable ? () => onSort(col.key) : undefined}
                  aria-sort={active ? (order === 'asc' ? 'ascending' : 'descending') : undefined}
                >
                  {col.label}
                  {col.sortable && <span className="arrow">{active ? (order === 'asc' ? ' ▲' : ' ▼') : ' ↕'}</span>}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="empty">
                {emptyText}
              </td>
            </tr>
          )}
          {rows.map((row, i) => (
            <tr key={row.id ?? i}>
              {columns.map((col) => (
                <td key={col.key}>{col.render ? col.render(row) : row[col.key] ?? '-'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
