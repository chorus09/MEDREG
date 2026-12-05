// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { utils, write } from 'xlsx'
import type { WorkSheet } from 'xlsx'

import { configureWorksheet } from '../../src/domain/models/workbook'
import { importWorkbook } from '../../src/infrastructure/excel/import-workbook'

function encode(
  sheets: ReadonlyArray<readonly [string, WorkSheet]>,
  compression = true,
) {
  const book = utils.book_new()
  for (const [name, sheet] of sheets) utils.book_append_sheet(book, sheet, name)
  return new Uint8Array(
    write(book, { bookType: 'xlsx', type: 'array', compression }),
  ).buffer
}

function inspect(bytes: ArrayBuffer) {
  return importWorkbook(bytes, {
    name: 'Registru sintetic.xlsx',
    size: bytes.byteLength,
  })
}

function makeWorkbook() {
  const data = utils.aoa_to_sheet([
    ['Inventar demonstrativ'],
    [],
    ['Cod', 'Denumire', 'Denumire', null, 'Activ', 'Dată', 'Total'],
    ['0001', 'Șurub', 'Тест', null, true, 46_545, 12],
    [],
    [23, 'Piuliță', 'Деталь', 'lot', false, 46_546, 7],
  ])
  data.E4 = { t: 'b', v: true }
  data.F4 = { t: 'n', v: 46_545, z: 'yyyy-mm-dd' }
  data.F6 = { t: 'n', v: 46_546, z: 'yyyy-mm-dd' }
  data.G4 = { t: 'n', v: 12, f: 'SUM(5,7)' }
  data.A6 = { t: 'n', v: 23, z: '0000' }
  data['!merges'] = [utils.decode_range('A1:B1')]
  const extras = utils.aoa_to_sheet([
    ['Data textuală', 'Notă'],
    ['03/04/2026', 'Exemplu'],
  ])
  return encode([
    ['Date de test', data],
    ['Note', extras],
    ['Gol', utils.aoa_to_sheet([])],
  ])
}

describe('XLSX import', () => {
  it('retains multiple sheets, physical gaps, original cell data and typed values', async () => {
    const result = await inspect(makeWorkbook())
    expect(result.ok).toBe(true)
    if (!result.ok) return

    const [sheet, notes, empty] = result.workbook.worksheets
    expect(result.workbook.worksheets.map(({ name }) => name)).toEqual([
      'Date de test',
      'Note',
      'Gol',
    ])
    expect(sheet?.headerRow).toBe(3)
    expect(sheet?.columns.map(({ name, type }) => [name, type])).toEqual([
      ['Cod', 'identifier'],
      ['Denumire', 'text'],
      ['Denumire (2)', 'text'],
      ['Coloana 4', 'text'],
      ['Activ', 'boolean'],
      ['Dată', 'date'],
      ['Total', 'number'],
    ])
    expect(sheet?.records.map(({ sourceRow }) => sourceRow)).toEqual([4, 6])
    expect(Object.values(sheet?.records[0]?.values ?? {})).toEqual([
      '0001',
      'Șurub',
      'Тест',
      null,
      true,
      '2027-06-07',
      12,
    ])
    expect(Object.values(sheet?.records[1]?.values ?? {}).slice(0, 5)).toEqual([
      '0023',
      'Piuliță',
      'Деталь',
      'lot',
      false,
    ])
    expect(sheet?.source.rows[1]?.[1]?.raw).toBe('Inventar demonstrativ')
    expect(sheet?.source.rows[6]?.[1]).toMatchObject({
      raw: 23,
      display: '0023',
      format: '0000',
    })
    expect(sheet?.source.rows[4]?.[7]).toMatchObject({
      raw: 12,
      formula: 'SUM(5,7)',
    })
    expect(sheet?.source.mergedRanges).toEqual(['A1:B1'])
    expect(sheet?.warnings.map(({ code }) => code)).toEqual(
      expect.arrayContaining([
        'formulas',
        'merged-cells',
        'pre-header-rows',
        'empty-rows',
        'duplicate-headers',
        'unnamed-headers',
      ]),
    )
    expect(notes?.columns).toHaveLength(2)
    expect(notes?.warnings.map(({ code }) => code)).toContain('ambiguous-dates')
    expect(Object.values(notes?.records[0]?.values ?? {})[0]).toBe('03/04/2026')
    expect(empty?.records).toHaveLength(0)
  })

  it('preserves IDs and source cells through manual header and type corrections', async () => {
    const imported = await inspect(makeWorkbook())
    expect(imported.ok).toBe(true)
    if (!imported.ok) return
    const [sheet, other] = imported.workbook.worksheets
    const firstColumn = sheet?.columns[0]
    const total = sheet?.columns[6]
    if (!sheet || !firstColumn || !total)
      throw new Error('Fixture missing columns')

    const corrected = configureWorksheet(imported.workbook, sheet.id, {
      headerRow: null,
      columnTypes: { [firstColumn.id]: 'number', [total.id]: 'text' },
    })
    expect(corrected.ok).toBe(true)
    if (!corrected.ok) return
    const result = corrected.workbook.worksheets[0]
    const record = result?.records.find(({ sourceRow }) => sourceRow === 4)
    expect(result?.records.map(({ sourceRow }) => sourceRow)).toEqual([
      1, 3, 4, 6,
    ])
    expect(result?.columns.map(({ id }) => id)).toEqual(
      sheet.columns.map(({ id }) => id),
    )
    expect(record?.id).toBe(sheet.records[0]?.id)
    expect(record?.values[firstColumn.id]).toBe('0001')
    expect(record?.values[total.id]).toBe('12')
    expect(result?.source).toBe(sheet.source)
    expect(corrected.workbook.worksheets[1]).toBe(other)
    expect(
      configureWorksheet(imported.workbook, sheet.id, { headerRow: 999 }),
    ).toMatchObject({ ok: false, error: { code: 'invalid-header' } })
  })

  it('rejects a truncated synthetic workbook and accepts the original', async () => {
    const complete = encode(
      [['Test', utils.aoa_to_sheet([['Cod'], ['0001']])]],
      false,
    )
    await expect(inspect(complete)).resolves.toMatchObject({ ok: true })
    await expect(inspect(complete.slice(0, -12))).resolves.toMatchObject({
      ok: false,
      error: { code: 'invalid-workbook' },
    })
  })

  it('rejects excessive declared worksheet dimensions rather than truncating records', async () => {
    const large = utils.aoa_to_sheet([['Cod'], ['0001']])
    large['!ref'] = 'A1:A50001'
    await expect(inspect(encode([['Test', large]]))).resolves.toMatchObject({
      ok: false,
      error: { code: 'worksheet-limit' },
    })
  })
})
