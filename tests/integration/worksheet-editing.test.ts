import { expect, it } from 'vitest'
import { modelWorksheet } from '../../src/domain/models/workbook'
import {
  addColumn,
  removeColumn,
  removeRecords,
  renameColumn,
  saveRecord,
} from '../../src/domain/models/worksheet-editing'

it('edits synthetic records and columns without changing the original source', () => {
  const original = modelWorksheet(
    {
      id: 's1',
      name: 'Test',
      firstRow: 1,
      lastRow: 2,
      detectedHeaderRow: 1,
      sourceWarnings: [],
      source: {
        range: 'A1:B2',
        firstColumn: 1,
        lastColumn: 2,
        rows: {
          1: { 1: { raw: 'Cod' }, 2: { raw: 'Număr' } },
          2: { 1: { raw: '001' }, 2: { raw: 5 } },
        },
        mergedRanges: [],
        visibility: 'visible',
      },
    },
    1,
  )
  const id = original.records[0]?.id
  const code = original.columns[0]?.id
  if (!id || !code) throw new Error('Invalid fixture')
  const edited = saveRecord(original, id, { [code]: '002' })
  expect(edited.records[0]?.values[code]).toBe('002')
  expect(original.records[0]?.values[code]).toBe('001')
  const created = saveRecord(edited, null, { [code]: '0003' })
  expect(created.records[1]?.sourceRow).toBeNull()
  const extended = addColumn(created, 'Sector', 'select', ['A', 'B'])
  const column = extended.columns[2]
  if (!column) throw new Error('Missing column')
  expect(column.sourceColumn).toBeNull()
  expect(() => saveRecord(extended, id, { [column.id]: 'C' })).toThrow()
  const assigned = saveRecord(extended, id, { [column.id]: 'A' })
  const renamed = renameColumn(assigned, column.id, 'Grup')
  expect(renamed.records[0]?.values[column.id]).toBe('A')
  const removed = removeColumn(renamed, column.id)
  expect(removed.records[0]?.values[column.id]).toBeUndefined()
  expect(removeRecords(removed, [id]).records).toHaveLength(1)
  expect(removed.source).toBe(original.source)
})
