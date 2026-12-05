// @vitest-environment node
import { expect, it } from 'vitest'
import { read, utils, write } from 'xlsx'

import { addColumn, saveRecord } from '../../src/domain/models/worksheet-editing'
import { buildExport } from '../../src/infrastructure/excel/export-workbook'
import { importWorkbook } from '../../src/infrastructure/excel/import-workbook'
import { useWorkspaceStore } from '../../src/features/workspace/workspace-store'

it('exports edited synthetic data and other sheets without mutating the source', async () => {
  const book = utils.book_new()
  utils.book_append_sheet(book, utils.aoa_to_sheet([['Cod', 'Cantitate'], ['001', 5], ['002', 8]]), 'Test')
  utils.book_append_sheet(book, utils.aoa_to_sheet([['Notă'], ['Exemplu']]), 'Note')
  const bytes = new Uint8Array(write(book, { bookType: 'xlsx', type: 'array' })).buffer
  const imported = await importWorkbook(bytes, { name: 'Test.xlsx', size: bytes.byteLength })
  if (!imported.ok) throw new Error(imported.error.message)
  const original = imported.workbook
  const sheet = original.worksheets[0]
  const record = sheet?.records[0]
  const code = sheet?.columns[0]
  if (!sheet || !record || !code) throw new Error('Invalid fixture')
  const store = useWorkspaceStore.getState()
  store.openWorkspace({ workbook: original, worksheetId: sheet.id })
  try {
    store.applyWorksheetEdit((current) => addColumn(current, 'Notă', 'text', []))
    const added = useWorkspaceStore.getState().session?.workbook.worksheets[0]?.columns[2]
    if (!added) throw new Error('Missing column')
    store.applyWorksheetEdit((current) => saveRecord(current, record.id, { [code.id]: '0003', [added.id]: '=1+1' }))
    const edited = useWorkspaceStore.getState().session?.workbook
    if (!edited) throw new Error('Missing workbook')
    const exported = buildExport(edited, original)
    const result = read(exported, { type: 'array', cellFormula: true })
    expect(result.SheetNames).toEqual(['Test', 'Note'])
    expect(result.Sheets.Test?.A2).toMatchObject({ t: 's', v: '0003' })
    expect(result.Sheets.Test?.C2).toMatchObject({ t: 's', v: '=1+1' })
    expect(result.Sheets.Test?.C2?.f).toBeUndefined()
    expect(result.Sheets.Note?.A2?.v).toBe('Exemplu')
    expect(original.worksheets[0]?.records[0]?.values[code.id]).toBe('001')
    const buffer = new ArrayBuffer(exported.byteLength)
    new Uint8Array(buffer).set(exported)
    const reimported = await importWorkbook(buffer, { name: 'Export.xlsx', size: buffer.byteLength })
    expect(reimported.ok).toBe(true)
    if (reimported.ok)
      expect(reimported.workbook.worksheets[0]?.records[0]?.values['s1:c1']).toBe('0003')
    store.markExported(edited)
    expect(useWorkspaceStore.getState().session?.dirty).toBe(false)
    store.undo()
    expect(useWorkspaceStore.getState().session?.dirty).toBe(true)
    store.redo()
    expect(useWorkspaceStore.getState().session?.dirty).toBe(false)
    const records = edited.worksheets[0]?.records.slice(0, 1) ?? []
    const filtered = read(buildExport(edited, original, { worksheetId: sheet.id, records }), { type: 'array' })
    expect(filtered.SheetNames).toEqual(['Test'])
    expect(filtered.Sheets.Test?.A3).toBeUndefined()
  } finally {
    store.closeWorkspace()
  }
})
