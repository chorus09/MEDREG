import { read, SSF, utils } from 'xlsx'
import type { CellObject, WorkSheet } from 'xlsx'

import { detectHeader, modelWorksheet } from '../../domain/models/workbook'
import type {
  ImportResult,
  ImportWarning,
  SourceCell,
  WorkbookSource,
  Worksheet,
  WorksheetSource,
} from '../../domain/models/workbook'
import {
  excelImportLimits,
  ExcelImportError,
  inspectXlsxArchive,
  verifyArchivePayload,
} from './zip-preflight'

const workbookContentType =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml'
const calendarDay = 86_400_000
const formats: { is_date(format: string): boolean } = SSF

function worksheetLimit(): never {
  throw new ExcelImportError(
    'worksheet-limit',
    'Dimensiunile foilor depășesc limita acceptată pentru import.',
  )
}

function normalizeExcelDate(
  serial: number,
  date1904: boolean,
): string | undefined {
  const day = Math.floor(serial)
  if (
    !Number.isFinite(serial) ||
    day < 0 ||
    (!date1904 && (day === 0 || day === 60))
  )
    return

  const offset = !date1904 && day > 60 ? serial - 1 : serial
  const origin = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 31)
  const date = new Date(origin + Math.round(offset * calendarDay))
  if (!Number.isFinite(date.valueOf()) || date.getUTCFullYear() > 9999) return
  const iso = date.toISOString()
  return serial === day ? iso.slice(0, 10) : iso.slice(0, -1)
}

function snapshotCell(cell: CellObject, date1904: boolean): SourceCell {
  const { v, w, f, F, l, t, z } = cell
  const raw =
    v instanceof Date
      ? Number.isFinite(v.valueOf())
        ? v.toISOString()
        : null
      : typeof v === 'number' && !Number.isFinite(v)
        ? String(v)
        : (v ?? null)
  const source: SourceCell = { raw }
  if (w !== undefined) source.display = w
  if (z !== undefined) source.format = String(z)
  if (f !== undefined) source.formula = f
  if (F !== undefined) source.formulaRange = F
  if (l?.Target) source.link = l.Target
  if (t === 'e') source.error = true

  if (t === 'd' && v instanceof Date && typeof raw === 'string') {
    source.date = raw.slice(0, -1)
  } else if (
    typeof raw === 'number' &&
    source.format &&
    formats.is_date(source.format)
  ) {
    const calendarFormat = /[yd]/i.test(
      source.format.replace(/"[^"]*"|\\.|\[[^\]]*]/g, ''),
    )
    const date = calendarFormat ? normalizeExcelDate(raw, date1904) : undefined
    if (date) source.date = date
    else source.invalidDate = true
  } else if (typeof raw === 'number' && w && /^[-+]?0\d[\d -]*$/.test(w)) {
    source.paddedIdentifier = w
  }

  return source
}

function sheetRange(sheet: WorkSheet) {
  const ref = sheet['!ref']
  if (typeof ref !== 'string') return
  if (!/^[A-Z]{1,3}[1-9]\d{0,6}(?::[A-Z]{1,3}[1-9]\d{0,6})?$/.test(ref))
    worksheetLimit()
  const range = utils.decode_range(ref)
  if (range.s.r > range.e.r || range.s.c > range.e.c) worksheetLimit()
  return range
}

function readWorksheet(
  sheet: WorkSheet,
  name: string,
  index: number,
  hidden: number,
  date1904: boolean,
  usedCells: number,
): { worksheet: Worksheet; totalCells: number } {
  const range = sheetRange(sheet)
  let firstRow = range ? range.s.r + 1 : Infinity
  let lastRow = range ? range.e.r + 1 : 0
  let firstColumn = range ? range.s.c + 1 : Infinity
  let lastColumn = range ? range.e.c + 1 : 0
  let formulaCount = 0
  let uncachedCount = 0
  let errorCount = 0
  let linkCount = 0
  let observedCells = 0
  const sourceRows: Record<number, Record<number, SourceCell>> = {}
  for (const [address, cell] of Object.entries(sheet)) {
    if (address.startsWith('!')) continue
    if (!/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(address)) worksheetLimit()
    const { r, c } = utils.decode_cell(address)
    const row = r + 1
    const column = c + 1
    if (
      row > 1_048_576 ||
      column > 16_384 ||
      usedCells + ++observedCells > excelImportLimits.cellsPerWorkbook
    )
      worksheetLimit()
    firstRow = Math.min(firstRow, row)
    lastRow = Math.max(lastRow, row)
    firstColumn = Math.min(firstColumn, column)
    lastColumn = Math.max(lastColumn, column)
    const source = snapshotCell(cell, date1904)
    ;(sourceRows[row] ??= {})[column] = source
    if (source.formula !== undefined || source.formulaRange !== undefined) {
      formulaCount++
      if (source.raw === null) uncachedCount++
    }
    if (source.error) errorCount++
    if (source.link) linkCount++
  }

  const rowCount = lastRow ? lastRow - firstRow + 1 : 0
  const columnCount = lastColumn ? lastColumn - firstColumn + 1 : 0
  const totalCells = usedCells + rowCount * columnCount
  if (
    lastRow > 1_048_576 ||
    lastColumn > 16_384 ||
    rowCount > excelImportLimits.rowsPerSheet ||
    columnCount > excelImportLimits.columnsPerSheet ||
    totalCells > excelImportLimits.cellsPerWorkbook
  )
    worksheetLimit()

  const mergeRanges = (sheet['!merges'] ?? []).map((merge) =>
    utils.encode_range(merge),
  )
  const warnings: ImportWarning[] = []
  if (formulaCount)
    warnings.push({
      code: 'formulas',
      message: `${formulaCount} celule conțin formule sau fac parte dintr-un interval cu formulă. Sunt afișate doar valorile memorate de Excel.`,
    })
  if (uncachedCount)
    warnings.push({
      code: 'uncached-formulas',
      message: `${uncachedCount} celule cu formule nu au o valoare memorată și apar goale în previzualizare.`,
    })
  if (errorCount)
    warnings.push({
      code: 'cell-errors',
      message: `${errorCount} celule conțin erori Excel păstrate în datele sursă.`,
    })
  if (linkCount)
    warnings.push({
      code: 'links',
      message: `${linkCount} celule conțin legături păstrate ca metadate, fără a fi deschise.`,
    })
  if (mergeRanges.length)
    warnings.push({
      code: 'merged-cells',
      message:
        'Celulele îmbinate sunt prezentate ca poziții individuale. Intervalele de îmbinare rămân în sursă.',
    })
  if (hidden)
    warnings.push({
      code: 'hidden-sheet',
      message: 'Această foaie este ascunsă în fișierul sursă.',
    })
  if (sheet['!type'])
    warnings.push({
      code: 'unsupported-sheet',
      message:
        'Această foaie are o structură Excel specială. Sunt disponibile numai celulele tabelare extrase.',
    })
  if (!lastRow)
    warnings.push({
      code: 'empty-sheet',
      message: 'Această foaie nu conține celule cu date tabelare.',
    })
  if (sheet['!protect'] || sheet['!autofilter'])
    warnings.push({
      code: 'unsupported-sheet-settings',
      message:
        'Setările de protecție sau filtrare ale foii nu sunt aplicate la import.',
    })

  const source: WorksheetSource = {
    range: lastRow
      ? utils.encode_range({
          s: { r: firstRow - 1, c: firstColumn - 1 },
          e: { r: lastRow - 1, c: lastColumn - 1 },
        })
      : null,
    firstColumn: lastColumn ? firstColumn : 1,
    lastColumn,
    rows: sourceRows,
    mergedRanges: mergeRanges,
    visibility: hidden === 2 ? 'very-hidden' : hidden ? 'hidden' : 'visible',
  }
  const detectedHeaderRow = detectHeader(source)
  return {
    worksheet: modelWorksheet(
      {
        id: `s${index + 1}`,
        name,
        firstRow: lastRow ? firstRow : 0,
        lastRow,
        detectedHeaderRow,
        source,
        sourceWarnings: warnings,
      },
      detectedHeaderRow,
    ),
    totalCells,
  }
}

function containsXlsxManifest(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || !('files' in value))
    return false
  const files = value.files
  if (
    typeof files !== 'object' ||
    files === null ||
    !('[Content_Types].xml' in files)
  )
    return false
  const file = files['[Content_Types].xml']
  if (typeof file !== 'object' || file === null || !('content' in file))
    return false
  const { content } = file
  return (
    content instanceof Uint8Array &&
    new TextDecoder().decode(content).includes(workbookContentType)
  )
}

function checkWorkbookSource(bytes: ArrayBuffer, source: WorkbookSource) {
  if (!source.name.toLowerCase().endsWith('.xlsx')) {
    throw new ExcelImportError(
      'unsupported-workbook',
      'Alege un registru cu extensia .xlsx.',
    )
  }
  if (bytes.byteLength > excelImportLimits.fileBytes) {
    throw new ExcelImportError(
      'workbook-limit',
      'Fișierul depășește limita de 20 MB.',
    )
  }
}

function parseWorkbook(
  bytes: ArrayBuffer,
  source: WorkbookSource,
  entries: ReadonlySet<string>,
): ImportResult {
  const parsed = read(bytes, {
    type: 'array',
    cellFormula: true,
    cellNF: true,
    cellHTML: false,
    cellText: true,
    cellDates: false,
    sheetStubs: true,
    bookFiles: true,
    xlfn: true,
    // OOXML producers may include valid optional extensions and validation rules.
    // Archive checks and worksheet limits remain mandatory independently.
    WTF: false,
  })
  if (parsed.bookType !== 'xlsx' || !containsXlsxManifest(parsed)) {
    throw new ExcelImportError(
      'unsupported-workbook',
      'Fișierul nu este un registru XLSX standard.',
    )
  }
  if (!parsed.SheetNames.length)
    throw new ExcelImportError(
      'empty-workbook',
      'Registrul nu conține foi de lucru.',
    )
  if (parsed.SheetNames.length > excelImportLimits.sheets) worksheetLimit()

  const warnings: ImportWarning[] = []
  if (
    [...entries].some((entry) =>
      /^xl\/(?:charts\/|drawings\/|pivot|tables\/|externallinks\/|connections\.xml|embeddings\/|activex\/)/.test(
        entry,
      ),
    )
  ) {
    warnings.push({
      code: 'unsupported-structures',
      message:
        'Registrul conține structuri Excel avansate, cum ar fi grafice, tabele sau legături externe. Importul extrage celulele; aceste structuri nu sunt reproduse.',
    })
  }
  if (parsed.Workbook?.Names?.length)
    warnings.push({
      code: 'defined-names',
      message:
        'Registrul conține intervale denumite care nu sunt aplicate ca filtre sau reguli de import.',
    })
  const date1904 = parsed.Workbook?.WBProps?.date1904 === true
  let usedCells = 0
  const worksheets = parsed.SheetNames.map((name, index) => {
    const sheet = Object.hasOwn(parsed.Sheets, name)
      ? parsed.Sheets[name]
      : undefined
    if (!sheet)
      throw new ExcelImportError(
        'invalid-worksheet',
        'O foaie de lucru nu a putut fi citită. Importul a fost oprit pentru a păstra toate datele.',
      )
    const result = readWorksheet(
      sheet,
      name,
      index,
      parsed.Workbook?.Sheets?.[index]?.Hidden ?? 0,
      date1904,
      usedCells,
    )
    usedCells = result.totalCells
    return result.worksheet
  })
  return {
    ok: true,
    workbook: { source: { ...source, date1904 }, worksheets, warnings },
  }
}

function importError(failure: unknown): ImportResult {
  return {
    ok: false,
    error:
      failure instanceof ExcelImportError
        ? { code: failure.code, message: failure.message }
        : {
            code: 'invalid-workbook',
            message:
              'Registrul nu a putut fi citit. Verifică dacă fișierul XLSX este valid și neprotejat.',
          },
  }
}

export async function importWorkbook(
  bytes: ArrayBuffer,
  source: WorkbookSource,
): Promise<ImportResult> {
  try {
    checkWorkbookSource(bytes, source)
    const archive = inspectXlsxArchive(bytes)
    await verifyArchivePayload(bytes, archive)
    return parseWorkbook(bytes, source, archive.names)
  } catch (failure) {
    return importError(failure)
  }
}
