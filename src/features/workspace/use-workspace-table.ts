import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table'
import type { ColumnDef, Table } from '@tanstack/react-table'
import { useMemo } from 'react'

import type {
  CellValue,
  ColumnType,
  TableRecord,
} from '../../domain/models/workbook'
import { getActiveWorksheet, useWorkspaceStore } from './workspace-store'
import type { WorkspaceSession } from './workspace-store'

const numberFormat = new Intl.NumberFormat('ro-RO', {
  maximumSignificantDigits: 21,
})

export function formatWorkspaceCell(
  value: CellValue | undefined,
  columnType: ColumnType,
): string {
  if (value == null || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Da' : 'Nu'
  if (typeof value === 'number') {
    return columnType === 'number' ? numberFormat.format(value) : String(value)
  }
  if (columnType !== 'date') return value

  const iso =
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}:\d{2}(?:\.\d+)?))?$/.exec(value)
  if (!iso) return value

  const [, year, month, day, time] = iso
  const parsed = new Date(`${value}${time ? 'Z' : 'T00:00:00.000Z'}`)
  if (
    !Number.isFinite(parsed.valueOf()) ||
    !parsed.toISOString().startsWith(`${year}-${month}-${day}T`)
  )
    return value

  return `${day}.${month}.${year}${time ? ` ${time}` : ''}`
}

export function useWorkspaceTable(
  session: WorkspaceSession,
): Table<TableRecord> {
  const worksheet = getActiveWorksheet(session)
  const setPagination = useWorkspaceStore((state) => state.setPagination)
  const data = useMemo(() => Array.from(worksheet?.records ?? []), [worksheet])
  const columns = useMemo<ColumnDef<TableRecord>[]>(
    () =>
      worksheet?.columns.map((column) => ({
        id: column.id,
        header: column.name,
        accessorFn: (record) => record.values[column.id] ?? null,
        cell: ({ row }) =>
          formatWorkspaceCell(row.original.values[column.id], column.type),
      })) ?? [],
    [worksheet],
  )

  // TanStack manages this table instance. Keep it out of React memoization.
  // eslint-disable-next-line react-hooks/incompatible-library
  return useReactTable({
    data,
    columns,
    state: { pagination: session.pagination },
    onPaginationChange: setPagination,
    getRowId: (record) => record.id,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
  })
}
