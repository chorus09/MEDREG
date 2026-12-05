import type {
  CellValue,
  ColumnDefinition,
  ColumnType,
  TableRecord,
  Worksheet,
} from './workbook'

export function parseCellInput(
  input: string,
  column: ColumnDefinition,
): CellValue {
  if (input === '') return null
  switch (column.type) {
    case 'number': {
      const text = input.trim().replace(',', '.')
      const value = Number(text)
      if (
        !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text) ||
        !Number.isFinite(value) ||
        (Number.isInteger(value) && !Number.isSafeInteger(value))
      )
        throw new Error(`${column.name}: introdu un număr valid.`)
      return value
    }
    case 'boolean':
      if (input === 'true') return true
      if (input === 'false') return false
      throw new Error(`${column.name}: alege Da sau Nu.`)
    case 'date': {
      const date = new Date(input + 'T00:00:00.000Z')
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(input) ||
        !Number.isFinite(date.valueOf()) ||
        !date.toISOString().startsWith(input + 'T')
      )
        throw new Error(`${column.name}: folosește formatul AAAA-LL-ZZ.`)
      return input
    }
    case 'select':
      if (!column.options?.includes(input))
        throw new Error(`${column.name}: alege o opțiune disponibilă.`)
      return input
    default:
      return input
  }
}

export function isFormulaCell(
  sheet: Worksheet,
  record: TableRecord,
  column: ColumnDefinition,
): boolean {
  if (record.sourceRow === null || column.sourceColumn === null) return false
  const cell = sheet.source.rows[record.sourceRow]?.[column.sourceColumn]
  return cell?.formula !== undefined || cell?.formulaRange !== undefined
}

export function saveRecord(
  sheet: Worksheet,
  id: string | null,
  inputs: Readonly<Record<string, string>>,
): Worksheet {
  const previous = sheet.records.find((record) => record.id === id)
  if (id !== null && !previous) throw new Error('Înregistrarea nu mai există.')
  const values: Record<string, CellValue> = {}
  for (const column of sheet.columns) {
    const input = inputs[column.id]
    if (input !== undefined) {
      if (previous && isFormulaCell(sheet, previous, column))
        throw new Error('Celulele cu formule nu pot fi editate.')
      values[column.id] = parseCellInput(input, column)
    } else {
      values[column.id] = previous?.values[column.id] ?? null
    }
  }
  if (!Object.values(values).some((value) => value !== null && value !== ''))
    throw new Error('Completează cel puțin un câmp sau șterge înregistrarea.')
  if (
    previous &&
    sheet.columns.every(
      (column) => previous.values[column.id] === values[column.id],
    )
  )
    return sheet
  if (!previous && sheet.records.length >= 50000)
    throw new Error('A fost atinsă limita de 50.000 de înregistrări.')
  const record: TableRecord = previous
    ? { ...previous, values }
    : { id: crypto.randomUUID(), sourceRow: null, values }
  return {
    ...sheet,
    records: previous
      ? sheet.records.map((item) => (item.id === id ? record : item))
      : [...sheet.records, record],
  }
}

export function removeRecords(
  sheet: Worksheet,
  ids: readonly string[],
): Worksheet {
  const removed = new Set(ids)
  const records = sheet.records.filter((record) => !removed.has(record.id))
  return records.length === sheet.records.length ? sheet : { ...sheet, records }
}

function validateName(sheet: Worksheet, input: string, id?: string): string {
  const name = input.trim()
  if (!name) throw new Error('Introdu denumirea coloanei.')
  if (
    sheet.columns.some(
      (column) =>
        column.id !== id && column.name.toLowerCase() === name.toLowerCase(),
    )
  )
    throw new Error('Există deja o coloană cu această denumire.')
  return name
}

export function addColumn(
  sheet: Worksheet,
  input: string,
  type: ColumnType,
  options: readonly string[],
): Worksheet {
  if (sheet.columns.length >= 256)
    throw new Error('A fost atinsă limita de 256 de coloane.')
  const name = validateName(sheet, input)
  if (type === 'select' && options.length === 0)
    throw new Error('Adaugă cel puțin o opțiune.')
  const column: ColumnDefinition = {
    id: crypto.randomUUID(),
    name,
    originalName: null,
    sourceColumn: null,
    type,
    inferredType: type,
    ...(type === 'select' ? { options } : {}),
  }
  return {
    ...sheet,
    columns: [...sheet.columns, column],
    records: sheet.records.map((record) => ({
      ...record,
      values: { ...record.values, [column.id]: null },
    })),
  }
}

export function renameColumn(
  sheet: Worksheet,
  id: string,
  input: string,
): Worksheet {
  const name = validateName(sheet, input, id)
  return {
    ...sheet,
    columns: sheet.columns.map((column) =>
      column.id === id ? { ...column, name } : column,
    ),
  }
}

export function removeColumn(sheet: Worksheet, id: string): Worksheet {
  if (sheet.columns.length <= 1 && sheet.records.length > 0)
    throw new Error('Nu poți șterge ultima coloană cu înregistrări.')
  return {
    ...sheet,
    columns: sheet.columns.filter((column) => column.id !== id),
    records: sheet.records.map((record) => {
      const values = { ...record.values }
      delete values[id]
      return { ...record, values }
    }),
  }
}
