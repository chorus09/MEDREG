export const columnTypes = [
  'text',
  'number',
  'date',
  'boolean',
  'identifier',
] as const

export type ColumnType = (typeof columnTypes)[number] | 'select'
export type CellValue = string | number | boolean | null

export interface SourceCell {
  raw: CellValue
  display?: string
  format?: string
  formula?: string
  formulaRange?: string
  date?: string
  invalidDate?: boolean
  error?: boolean
  paddedIdentifier?: string
  link?: string
}

export interface WorksheetSource {
  range: string | null
  firstColumn: number
  lastColumn: number
  rows: Readonly<Record<number, Readonly<Record<number, SourceCell>>>>
  mergedRanges: readonly string[]
  visibility: 'visible' | 'hidden' | 'very-hidden'
}

export interface ColumnDefinition {
  id: string
  name: string
  originalName: string | null
  sourceColumn: number | null
  options?: readonly string[]
  type: ColumnType
  inferredType: ColumnType
}

export interface TableRecord {
  id: string
  sourceRow: number | null
  values: Readonly<Record<string, CellValue>>
}

export interface ImportWarning {
  code: string
  message: string
}

export interface Worksheet {
  id: string
  name: string
  firstRow: number
  lastRow: number
  headerRow: number | null
  detectedHeaderRow: number | null
  columns: readonly ColumnDefinition[]
  records: readonly TableRecord[]
  warnings: readonly ImportWarning[]
  sourceWarnings: readonly ImportWarning[]
  source: WorksheetSource
}

export interface WorkbookSource {
  name: string
  size: number
}

export interface Workbook {
  source: WorkbookSource & { date1904: boolean }
  worksheets: readonly Worksheet[]
  warnings: readonly ImportWarning[]
}

export type ImportResult =
  | { ok: true; workbook: Workbook }
  | { ok: false; error: { code: string; message: string } }

export interface ConfirmedImport {
  workbook: Workbook
  worksheetId: string
}

type SourceRow = Readonly<Record<number, SourceCell>>
type ColumnTypes = Readonly<Record<string, ColumnType>>

function valueIsPresent(cell: SourceCell): boolean {
  return (
    cell.formula !== undefined ||
    cell.formulaRange !== undefined ||
    (cell.raw !== null && cell.raw !== '')
  )
}

function populatedRows(source: WorksheetSource): [number, SourceRow][] {
  return Object.entries(source.rows)
    .filter(([, cells]) => Object.values(cells).some(valueIsPresent))
    .map(([row, cells]) => [Number(row), cells])
}

export function detectHeader(source: WorksheetSource): number | null {
  const rows = populatedRows(source).slice(0, 32)
  let header: number | null = null
  let best = -Infinity

  for (const [index, [row, cells]] of rows.entries()) {
    const labels = Object.values(cells).filter(
      (cell) =>
        typeof cell.raw === 'string' &&
        cell.raw.trim() !== '' &&
        !/^\d/.test(cell.raw.trim()) &&
        !cell.formula,
    )
    if (labels.length === 0) continue

    const textRatio =
      labels.length / Object.values(cells).filter(valueIsPresent).length
    if (textRatio < 0.6) continue

    const following = rows.slice(index + 1, index + 4)
    const followingWidth = Math.max(
      0,
      ...following.map(
        ([, values]) => Object.values(values).filter(valueIsPresent).length,
      ),
    )
    // A short heading above a wider table is weaker evidence than the column labels.
    if (followingWidth > labels.length + 1 && labels.length === 1) continue

    const typedFollowing = following
      .slice(0, 1)
      .some(([, values]) =>
        Object.values(values).some(
          (cell) =>
            typeof cell.raw === 'number' ||
            typeof cell.raw === 'boolean' ||
            (typeof cell.raw === 'string' && /^\d/.test(cell.raw.trim())),
        ),
      )
    const score =
      textRatio * 4 +
      Math.min(labels.length, 12) +
      (typedFollowing ? 2 : 0) -
      index * 0.4
    if (score > best) {
      best = score
      header = row
    }
  }
  return header
}

function isIdentifierName(name: string): boolean {
  const plainName = name.normalize('NFD').replace(/\p{Diacritic}/gu, '')
  return /(?:^|[^\p{L}\p{N}])(?:id|cod|cnp|identificator|identifier|serie|codul|idul|код|(?:numarul?|nr\.?)\s+(?:de\s+)?dosar)(?:$|[^\p{L}\p{N}])/iu.test(
    plainName,
  )
}

function hasLeadingZero(value: CellValue): boolean {
  return typeof value === 'string' && /^[-+]?0\d+$/.test(value.trim())
}

function isoDateText(value: CellValue): string | undefined {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return
  const date = new Date(value + 'T00:00:00.000Z')
  if (
    Number.isFinite(date.valueOf()) &&
    date.toISOString().startsWith(value + 'T')
  )
    return value
}

function isAmbiguousDate(cell: SourceCell): boolean {
  return (
    cell.invalidDate === true ||
    (typeof cell.raw === 'string' &&
      !isoDateText(cell.raw) &&
      /^(?:\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4})(?:\s|$)/.test(cell.raw.trim()))
  )
}

function inferColumnType(
  name: string,
  values: readonly SourceCell[],
): ColumnType {
  if (
    isIdentifierName(name) ||
    values.some((cell) => cell.paddedIdentifier || hasLeadingZero(cell.raw))
  ) {
    return 'identifier'
  }
  const known = values.filter(
    (cell) => cell.raw !== null && cell.raw !== '' && !cell.error,
  )
  if (known.length === 0) return 'text'
  if (known.every((cell) => cell.date || isoDateText(cell.raw))) return 'date'
  if (
    known.every(
      (cell) => typeof cell.raw === 'number' && !cell.date && !cell.invalidDate,
    )
  ) {
    return 'number'
  }
  if (known.every((cell) => typeof cell.raw === 'boolean')) return 'boolean'
  return 'text'
}

function normalizeCell(
  cell: SourceCell | undefined,
  column: ColumnDefinition,
): { value: CellValue; incompatible?: boolean } {
  if (!cell || cell.raw === null) return { value: null }
  const { type, inferredType } = column
  const { raw, display, paddedIdentifier } = cell
  if (cell.error)
    return { value: display ?? String(raw), incompatible: type !== 'text' }

  if (type === 'identifier' || inferredType === 'identifier') {
    return {
      value: paddedIdentifier ?? String(raw),
      incompatible: type !== 'identifier' && type !== 'text',
    }
  }
  if (type === 'text' || type === 'select')
    return { value: typeof raw === 'string' ? raw : (display ?? String(raw)) }
  if (type === 'date') {
    const date = cell.date ?? isoDateText(raw)
    return date
      ? { value: date }
      : { value: display ?? raw, incompatible: true }
  }
  if (type === 'number') {
    if (
      typeof raw === 'number' &&
      !cell.date &&
      !cell.invalidDate &&
      !paddedIdentifier
    )
      return { value: raw }
    if (
      typeof raw === 'string' &&
      !hasLeadingZero(raw) &&
      /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(raw.trim())
    ) {
      const converted = Number(raw)
      if (
        Number.isFinite(converted) &&
        (!Number.isInteger(converted) || Number.isSafeInteger(converted))
      ) {
        return { value: converted }
      }
    }
    return { value: paddedIdentifier ?? display ?? raw, incompatible: true }
  }
  if (typeof raw === 'boolean') return { value: raw }
  if (typeof raw === 'string') {
    const value = raw.trim().toLowerCase()
    if (value === 'true' || value === 'adevărat') return { value: true }
    if (value === 'false' || value === 'fals') return { value: false }
  }
  return { value: display ?? raw, incompatible: true }
}

type UnconfiguredWorksheet = Pick<
  Worksheet,
  | 'id'
  | 'name'
  | 'firstRow'
  | 'lastRow'
  | 'detectedHeaderRow'
  | 'source'
  | 'sourceWarnings'
>

export function modelWorksheet(
  sheet: UnconfiguredWorksheet,
  headerRow: number | null,
  overrides: ColumnTypes = {},
): Worksheet {
  const { id, source } = sheet
  const warnings = [...sheet.sourceWarnings]
  const sourceRows = populatedRows(source)
  const dataRows =
    headerRow === null
      ? sourceRows
      : sourceRows.filter(([row]) => row > headerRow)
  const header = headerRow === null ? undefined : source.rows[headerRow]
  const names = new Set<string>()
  const candidates = new Map<number, SourceCell[]>()

  for (const [, values] of dataRows) {
    for (const [column, cell] of Object.entries(values)) {
      const index = Number(column)
      const cells = candidates.get(index)
      if (cells) cells.push(cell)
      else candidates.set(index, [cell])
    }
  }

  let unnamed = 0
  let duplicate = 0
  const columns: ColumnDefinition[] = []
  for (let index = source.firstColumn; index <= source.lastColumn; index++) {
    const raw = header?.[index]?.raw
    const originalName = raw === null || raw === undefined ? null : String(raw)
    const label = originalName?.trim() || `Coloana ${index}`
    let name = label
    for (let suffix = 2; names.has(name.toLowerCase()); suffix++) {
      name = `${label} (${suffix})`
    }
    names.add(name.toLowerCase())
    if (!originalName?.trim()) unnamed++
    if (name !== label) duplicate++
    const columnId = `${id}:c${index}`
    const inferredType = inferColumnType(label, candidates.get(index) ?? [])
    columns.push({
      id: columnId,
      name,
      originalName,
      sourceColumn: index,
      inferredType,
      type: overrides[columnId] ?? inferredType,
    })
  }

  let incompatible = 0
  let ambiguous = 0
  let impreciseIdentifiers = 0
  const records = dataRows.map(([sourceRow, cells]) => {
    const values: Record<string, CellValue> = {}
    for (const column of columns) {
      const cell =
        column.sourceColumn === null ? undefined : cells[column.sourceColumn]
      if (cell && isAmbiguousDate(cell)) ambiguous++
      if (
        (column.inferredType === 'identifier' ||
          column.type === 'identifier') &&
        typeof cell?.raw === 'number' &&
        Number.isInteger(cell.raw) &&
        !Number.isSafeInteger(cell.raw)
      )
        impreciseIdentifiers++
      const converted = normalizeCell(cell, column)
      if (converted.incompatible) incompatible++
      values[column.id] = converted.value
    }
    return { id: `${id}:r${sourceRow}`, sourceRow, values }
  })

  if (headerRow === null && columns.length)
    warnings.push({
      code: 'no-header',
      message:
        'Foaia este configurată fără antet. Sunt folosite denumiri generate.',
    })
  if (headerRow !== null && headerRow === sheet.detectedHeaderRow)
    warnings.push({
      code: 'detected-header',
      message: `Rândul ${headerRow} este propus ca antet. Verifică-l înainte de confirmare.`,
    })
  if (header && unnamed)
    warnings.push({
      code: 'unnamed-headers',
      message: `${unnamed} coloane fără nume au primit denumiri generate.`,
    })
  if (duplicate)
    warnings.push({
      code: 'duplicate-headers',
      message: `${duplicate} denumiri de coloane repetate au fost diferențiate.`,
    })
  const preHeader =
    sourceRows.length -
    dataRows.length -
    (sourceRows.some(([row]) => row === headerRow) ? 1 : 0)
  if (preHeader > 0)
    warnings.push({
      code: 'pre-header-rows',
      message: `Datele dinaintea antetului rămân în sursă. Alege alt antet sau «Fără antet» pentru a include acele rânduri (${preHeader}).`,
    })
  const emptyRows = Math.max(
    0,
    sheet.lastRow - (headerRow ?? sheet.firstRow - 1) - dataRows.length,
  )
  if (emptyRows > 0 && columns.length)
    warnings.push({
      code: 'empty-rows',
      message: `${emptyRows} rânduri goale sunt păstrate în intervalul sursă și omise din lista de înregistrări.`,
    })
  if (ambiguous)
    warnings.push({
      code: 'ambiguous-dates',
      message: `${ambiguous} valori cu date calendaristice ambigue sau nevalide au fost păstrate pentru verificare.`,
    })
  if (impreciseIdentifiers)
    warnings.push({
      code: 'identifier-precision',
      message: `${impreciseIdentifiers} identificatori au fost stocați ca numere mari în Excel. Verifică dacă Excel a păstrat toate cifrele.`,
    })
  if (incompatible)
    warnings.push({
      code: 'incompatible-type',
      message: `${incompatible} valori nu corespund tipului coloanei și au fost păstrate fără conversie.`,
    })

  return { ...sheet, headerRow, columns, records, warnings }
}

export function configureWorksheet(
  workbook: Workbook,
  worksheetId: string,
  options: { headerRow?: number | null; columnTypes?: ColumnTypes },
): ImportResult {
  const sheet = workbook.worksheets.find(({ id }) => id === worksheetId)
  if (!sheet)
    return {
      ok: false,
      error: {
        code: 'unknown-worksheet',
        message: 'Foaia selectată nu există.',
      },
    }

  const headerRow =
    options.headerRow === undefined ? sheet.headerRow : options.headerRow
  if (
    headerRow !== null &&
    (!Number.isInteger(headerRow) ||
      headerRow < sheet.firstRow ||
      headerRow > sheet.lastRow)
  ) {
    return {
      ok: false,
      error: {
        code: 'invalid-header',
        message: 'Rândul de antet trebuie să se afle în intervalul foii.',
      },
    }
  }

  const overrides: Record<string, ColumnType> = {}
  for (const column of sheet.columns) {
    if (column.type !== column.inferredType) overrides[column.id] = column.type
  }
  Object.assign(overrides, options.columnTypes)
  const configured = modelWorksheet(sheet, headerRow, overrides)
  return {
    ok: true,
    workbook: {
      ...workbook,
      worksheets: workbook.worksheets.map((current) =>
        current.id === worksheetId ? configured : current,
      ),
    },
  }
}
