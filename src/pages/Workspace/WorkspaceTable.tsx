import { flexRender } from '@tanstack/react-table'
import type { Table } from '@tanstack/react-table'
import { useEffect, useId, useRef } from 'react'

import { Button } from '../../components/ui/Button'
import type { TableRecord, Worksheet } from '../../domain/models/workbook'
import { workspacePageSizes } from '../../features/workspace/workspace-store'

const countFormat = new Intl.NumberFormat('ro-RO')

type WorkspaceTableProps = {
  table: Table<TableRecord>
  worksheet: Worksheet
  onEdit: (record: TableRecord) => void
  onDelete: (id: string) => void
  selected: readonly string[]
  onToggle: (id: string) => void
}

export function WorkspaceTable({
  table,
  worksheet,
  onEdit,
  onDelete,
  selected,
  onToggle,
}: WorkspaceTableProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const pageSizeId = useId()
  const { pageIndex, pageSize } = table.getState().pagination
  const headers = table.getHeaderGroups()
  const rows = table.getRowModel().rows
  const displayedBeforePage = pageIndex * pageSize
  const total = table.getPrePaginationRowModel().rows.length

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [pageIndex, pageSize])

  if (total === 0 || worksheet.columns.length === 0) {
    return (
      <p className="medreg-workspace-empty" role="status">
        {worksheet.columns.length === 0
          ? 'Această foaie este goală.'
          : worksheet.records.length > 0
            ? 'Nicio înregistrare nu corespunde filtrului.'
            : 'Această foaie are coloane, dar nu conține înregistrări.'}
      </p>
    )
  }

  return (
    <>
      <div
        ref={scrollRef}
        className="medreg-workspace-table-scroll"
        role="region"
        aria-label={`Datele foii ${worksheet.name}`}
        tabIndex={0}
      >
        <table aria-label={`Înregistrări din ${worksheet.name}`}>
          <thead>
            {headers.map((group, index) => (
              <tr key={group.id}>
                {index === 0 && (
                  <th
                    scope="col"
                    rowSpan={headers.length}
                    aria-label="Număr de ordine"
                    className="medreg-workspace-row-number"
                  >
                    Nr.
                  </th>
                )}
                {group.headers.map((header) => (
                  <th key={header.id} scope="col" colSpan={header.colSpan}>
                    {header.isPlaceholder ? null : (
                      <button
                        type="button"
                        className="medreg-workspace-sort"
                        onClick={() => {
                          header.column.toggleSorting()
                          table.setPageIndex(0)
                        }}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                        <span aria-hidden="true">
                          {header.column.getIsSorted() === 'asc'
                            ? ' ↑'
                            : header.column.getIsSorted() === 'desc'
                              ? ' ↓'
                              : ' ↕'}
                        </span>
                      </button>
                    )}
                  </th>
                ))}
                <th scope="col">Acțiuni</th>
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id}>
                <th scope="row" className="medreg-workspace-row-number">
                  <input
                    type="checkbox"
                    aria-label={`Selectează înregistrarea ${displayedBeforePage + index + 1}`}
                    checked={selected.includes(row.id)}
                    onChange={() => onToggle(row.id)}
                  />
                  {countFormat.format(displayedBeforePage + index + 1)}
                </th>
                {row.getVisibleCells().map((cell) => {
                  const value = cell.getValue()
                  return (
                    <td
                      key={cell.id}
                      aria-label={
                        value == null || value === ''
                          ? 'Celulă goală'
                          : undefined
                      }
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  )
                })}
                <td>
                  <div className="medreg-workspace-actions">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onEdit(row.original)}
                    >
                      Editează
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => onDelete(row.id)}
                    >
                      Șterge
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="medreg-workspace-pagination">
        <p role="status" className="medreg-workspace-range">
          Rândurile {countFormat.format(displayedBeforePage + 1)}–
          {countFormat.format(displayedBeforePage + rows.length)} din{' '}
          {countFormat.format(total)}
        </p>
        <div className="medreg-workspace-page-controls">
          <div className="medreg-workspace-page-size">
            <label htmlFor={pageSizeId}>Rânduri pe pagină</label>
            <select
              id={pageSizeId}
              value={pageSize}
              onChange={(event) =>
                table.setPageSize(Number(event.currentTarget.value))
              }
            >
              {workspacePageSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
          <nav
            aria-label="Paginarea înregistrărilor"
            className="medreg-workspace-page-nav"
          >
            <Button
              variant="outline"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              Anterioară
            </Button>
            <p className="medreg-workspace-page-count">
              Pagina {countFormat.format(pageIndex + 1)} din{' '}
              {countFormat.format(table.getPageCount())}
            </p>
            <Button
              variant="outline"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              Următoare
            </Button>
          </nav>
        </div>
      </div>
    </>
  )
}
