import { utils, write } from 'xlsx'
import type { CellObject, WorkSheet } from 'xlsx'

import type {
  CellValue,
  ColumnType,
  SourceCell,
  TableRecord,
  Workbook,
  Worksheet,
} from '../../domain/models/workbook'

export type ExportSelection = {
  worksheetId: string
  records: readonly TableRecord[]
}

export function exportFilename(input: string): string {
  const name = input.trim().replace(/\.xlsx$/i, '')
  const safeName = Array.from(name, (char) =>
    char.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(char) ? '_' : char,
  ).join('')
  return (safeName || 'MEDREG') + '.xlsx'
}

function valueCell(
  value: CellValue,
  type: ColumnType,
  date1904: boolean,
): CellObject | undefined {
  if (value === null) return
  if (type === 'identifier' || type === 'select')
    return { t: 's', v: String(value) }
  if (type === 'date' && typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?)?$/.test(value)) {
      const date = new Date(value + (value.includes('T') ? 'Z' : 'T00:00:00Z'))
      if (Number.isFinite(date.valueOf()) && date.toISOString().startsWith(value.slice(0, 10) + 'T')) {
        const origin = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 31)
        let serial = (date.valueOf() - origin) / 86400000
        if (!date1904 && serial >= 60) serial++
        if (serial >= 0)
          return { t: 'n', v: serial, z: value.includes('T') ? 'yyyy-mm-dd hh:mm:ss.000' : 'yyyy-mm-dd' }
      }
    }
  }
  if (typeof value === 'number') return { t: 'n', v: value }
  if (typeof value === 'boolean') return { t: 'b', v: value }
  return { t: 's', v: value }
}

function sourceCell(cell: SourceCell): CellObject | undefined {
  if (cell.error) return { t: 's', v: cell.display ?? String(cell.raw ?? '') }
  const result = valueCell(cell.raw, 'text', false)
  return result && cell.format ? { ...result, z: cell.format } : result
}

function makeSheet(
  sheet: Worksheet,
  original: Worksheet | undefined,
  date1904: boolean,
  selected?: readonly TableRecord[],
): WorkSheet {
  const output: WorkSheet = {}
  let maxRow = -1
  let maxColumn = -1
  function put(row: number, column: number, cell: CellObject | undefined) {
    if (!cell) return
    output[utils.encode_cell({ r: row, c: column })] = cell
    maxRow = Math.max(maxRow, row)
    maxColumn = Math.max(maxColumn, column)
  }
  // Keep physical positions for unchanged sheets, including empty gaps and pre-header cells.
  if (!selected && original === sheet) {
    for (const [row, cells] of Object.entries(sheet.source.rows))
      for (const [column, cell] of Object.entries(cells))
        put(Number(row) - 1, Number(column) - 1, sourceCell(cell))
    if (sheet.source.range) output['!ref'] = sheet.source.range
    if (sheet.source.mergedRanges.length)
      output['!merges'] = sheet.source.mergedRanges.map((range) => utils.decode_range(range))
    return output
  }

  // Edited sheets are rebuilt in current column and record order. Preserve pre-header content.
  const header = selected ? 0 : Math.max(0, (sheet.headerRow ?? 1) - 1)
  if (!selected && sheet.headerRow !== null) {
    for (const [row, cells] of Object.entries(sheet.source.rows)) {
      if (Number(row) >= sheet.headerRow) continue
      for (const [column, cell] of Object.entries(cells))
        put(Number(row) - 1, Number(column) - 1, sourceCell(cell))
    }
  }
  // A generated header makes added or renamed columns discoverable on reimport.
  sheet.columns.forEach((column, index) =>
    put(header, index, { t: 's', v: column.name }),
  )
  const originalRecords = new Map(original?.records.map((record) => [record.id, record]) ?? [])
  const originalColumns = new Map(original?.columns.map((column) => [column.id, column]) ?? [])
  ;(selected ?? sheet.records).forEach((record, index) => {
    sheet.columns.forEach((column, col) => {
      const value = record.values[column.id] ?? null
      const oldRecord = originalRecords.get(record.id)
      const oldColumn = originalColumns.get(column.id)
      const unchanged =
        oldRecord && oldColumn &&
        oldRecord.values[column.id] === value &&
        oldColumn.type === column.type
      const cell =
        unchanged && record.sourceRow !== null && column.sourceColumn !== null
          ? sheet.source.rows[record.sourceRow]?.[column.sourceColumn]
          : undefined
      const preserveRaw = cell && column.type !== 'identifier' &&
        column.type !== 'date' && !cell.error &&
        cell.raw === value
      const result = preserveRaw ? sourceCell(cell) : valueCell(value, column.type, date1904)
      put(header + index + 1, col, result)
    })
  })
  if (maxRow >= 0 && maxColumn >= 0)
    output['!ref'] = utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxRow, c: maxColumn } })
  return output
}

export function buildExport(
  workbook: Workbook,
  original: Workbook,
  selection?: ExportSelection,
): Uint8Array {
  const book = utils.book_new()
  const sheets = selection
    ? workbook.worksheets.filter((sheet) => sheet.id === selection.worksheetId)
    : workbook.worksheets
  if (!sheets.length) throw new Error('Nu există foi pentru export.')
  if (selection && !selection.records.length)
    throw new Error('Nu există rezultate pentru export.')
  book.Workbook = {
    WBProps: { date1904: workbook.source.date1904 },
    Sheets: [],
  }
  for (const sheet of sheets) {
    const output = makeSheet(
      sheet,
      original.worksheets.find((item) => item.id === sheet.id),
      workbook.source.date1904,
      selection?.records,
    )
    utils.book_append_sheet(book, output, sheet.name)
  }
  book.Workbook.Sheets = sheets.map((sheet) => ({
    name: sheet.name,
    Hidden: selection ? 0 : sheet.source.visibility === 'very-hidden' ? 2 : sheet.source.visibility === 'hidden' ? 1 : 0,
  }))
  if (book.Workbook.Sheets.every((sheet) => sheet.Hidden !== 0))
    book.Workbook.Sheets[0] = { name: sheets[0]?.name ?? '', Hidden: 0 }
  return new Uint8Array(write(book, { type: 'array', bookType: 'xlsx', compression: true }))
}

export function downloadExport(bytes: Uint8Array, name: string): void {
  const buffer = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buffer).set(bytes)
  const url = URL.createObjectURL(new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = exportFilename(name)
  document.body.append(anchor)
  try {
    anchor.click()
  } finally {
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
