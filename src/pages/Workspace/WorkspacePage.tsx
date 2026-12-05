import { useEffect, useId, useRef, useState } from 'react'

import { BrandMark } from '../../components/shared/BrandMark'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Surface } from '../../components/ui/Surface'
import { Input } from '../../components/ui/Input'
import {
  removeColumn,
  removeRecords,
  saveRecord,
} from '../../domain/models/worksheet-editing'
import type { Worksheet } from '../../domain/models/workbook'
import { WorkspaceEditor } from './WorkspaceEditor'
import type { EditorMode } from './WorkspaceEditor'
import { useWorkspaceTable } from '../../features/workspace/use-workspace-table'
import {
  getActiveWorksheet,
  useWorkspaceStore,
} from '../../features/workspace/workspace-store'
import type { WorkspaceSession } from '../../features/workspace/workspace-store'
import { WorkspaceTable } from './WorkspaceTable'
import { WorkspaceExport } from './WorkspaceExport'
import { ActiveRecordEditor } from './ActiveRecordEditor'

import './workspace-page.css'

const countFormat = new Intl.NumberFormat('ro-RO')

type WorkspacePageProps = {
  session: WorkspaceSession
  onReturnHome: () => void
  onCloseFile: () => void
}

export function WorkspacePage({
  session,
  onReturnHome,
  onCloseFile,
}: WorkspacePageProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const worksheetId = useId()
  const tableHeadingId = useId()
  const selectWorksheet = useWorkspaceStore((state) => state.selectWorksheet)
  const worksheet = getActiveWorksheet(session)
  const [query, setQuery] = useState('')
  const [filterColumn, setFilterColumn] = useState('')
  const [filterValue, setFilterValue] = useState('')
  const [mode, setMode] = useState<EditorMode | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const activeRecord = worksheet?.records.find((record) => record.id === activeId)
  const [columnId, setColumnId] = useState('')
  const [error, setError] = useState('')
  const applyEdit = useWorkspaceStore((state) => state.applyWorksheetEdit)
  const undo = useWorkspaceStore((state) => state.undo)
  const redo = useWorkspaceStore((state) => state.redo)
  const table = useWorkspaceTable(session, query, filterColumn, filterValue)
  const selectedColumn = worksheet?.columns.find(
    (column) => column.id === columnId,
  )

  function apply(operation: (sheet: Worksheet) => Worksheet) {
    applyEdit(operation)
    setMode(null)
    setError('')
  }

  function restoreHistory(action: () => void) {
    action()
    setMode(null)
    setSelected([])
    setFilterColumn('')
    setFilterValue('')
    setColumnId('')
    setError('')
    table.resetSorting()
  }

  function deleteRows(ids: string[]) {
    if (!window.confirm(`Ștergi ${ids.length} înregistrări?`)) return
    try {
      apply((sheet) => removeRecords(sheet, ids))
      setSelected((current) => current.filter((id) => !ids.includes(id)))
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : 'Ștergerea a eșuat.',
      )
    }
  }

  function changeSheet(id: string) {
    setActiveId(null)
    selectWorksheet(id)
    setMode(null)
    setSelected([])
    setQuery('')
    setFilterColumn('')
    setFilterValue('')
    setColumnId('')
    setError('')
    table.resetSorting()
  }
  const { source, worksheets } = session.workbook

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const stats = [
    { label: 'Înregistrări', value: worksheet?.records.length ?? 0 },
    { label: 'Coloane', value: worksheet?.columns.length ?? 0 },
    { label: 'Foi de calcul', value: worksheets.length },
  ]

  return (
    <div className="medreg-workspace">
      <header className="medreg-workspace-header">
        <BrandMark />
        <div className="medreg-workspace-actions">
          <Button variant="ghost" onClick={onReturnHome}>
            Pagina principală
          </Button>
          <Button variant="outline" onClick={onCloseFile}>
            Închide fișierul
          </Button>
        </div>
      </header>

      <main className="medreg-workspace-main">
        <div className="medreg-workspace-title">
          <div>
            <h1 ref={headingRef} tabIndex={-1}>
              Spațiu de lucru
            </h1>
            <p className="medreg-workspace-filename">{source.name}</p>
          </div>
          <Badge variant="success">Sesiune locală</Badge>
          {session.dirty && (
            <Badge variant="warning">Modificări neexportate</Badge>
          )}
        </div>

        <dl className="medreg-workspace-summary">
          {stats.map(({ label, value }) => (
            <Surface
              key={label}
              variant="glass"
              className="medreg-workspace-stat"
            >
              <dt>{label}</dt>
              <dd>{countFormat.format(value)}</dd>
            </Surface>
          ))}
        </dl>

        <Surface variant="glass" className="medreg-workspace-panel">
          <section aria-labelledby={tableHeadingId}>
            <div className="medreg-workspace-toolbar">
              <h2 id={tableHeadingId}>Înregistrări</h2>
              {worksheet && (
                <div className="medreg-workspace-field">
                  <label htmlFor={worksheetId}>Foaie de calcul</label>
                  <select
                    id={worksheetId}
                    value={worksheet.id}
                    onChange={(event) => changeSheet(event.currentTarget.value)}
                  >
                    {worksheets.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                        {item.source.visibility !== 'visible' &&
                          ' (ascunsă în Excel)'}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {worksheet && (
              <div className="medreg-workspace-edit-tools">
                <div className="medreg-workspace-actions">
                  <Button
                    disabled={!worksheet.columns.length}
                    onClick={() => { setActiveId(null); setMode({ kind: 'record', record: null }) }}
                  >
                    Adaugă înregistrare
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setMode({ kind: 'column', column: null })}
                  >
                    Adaugă coloană
                  </Button>
                  <Button variant="outline" disabled={!session.undoStack.length}
                    onClick={() => restoreHistory(undo)}>Anulează modificarea</Button>
                  <Button variant="outline" disabled={!session.redoStack.length}
                    onClick={() => restoreHistory(redo)}>Refă modificarea</Button>
                  {activeRecord && !selected.length && (
                    <Button variant="destructive" onClick={() => deleteRows([activeRecord.id])}>Șterge înregistrarea activă</Button>
                  )}
                  {selected.length > 0 && (
                    <Button
                      variant="destructive"
                      onClick={() => deleteRows(selected)}
                    >
                      Șterge selectate ({selected.length})
                    </Button>
                  )}
                </div>
                <div className="medreg-workspace-form-grid">
                  <Input
                    label="Caută în registru"
                    value={query}
                    onChange={(event) => {
                      setQuery(event.currentTarget.value)
                      table.setPageIndex(0)
                    }}
                  />
                  <div className="medreg-field">
                    <label htmlFor={tableHeadingId + '-filter'}>
                      Filtrează după coloană
                    </label>
                    <select
                      id={tableHeadingId + '-filter'}
                      value={filterColumn}
                      onChange={(event) => {
                        setFilterColumn(event.currentTarget.value)
                        setFilterValue('')
                        table.setPageIndex(0)
                      }}
                    >
                      <option value="">Toate coloanele</option>
                      {worksheet.columns.map((column) => (
                        <option value={column.id} key={column.id}>
                          {column.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    label="Valoarea filtrului"
                    value={filterValue}
                    disabled={!filterColumn}
                    onChange={(event) => {
                      setFilterValue(event.currentTarget.value)
                      table.setPageIndex(0)
                    }}
                  />
                </div>
                <div className="medreg-workspace-field">
                  <label htmlFor={tableHeadingId + '-column'}>
                    Gestionează coloanele
                  </label>
                  <select
                    id={tableHeadingId + '-column'}
                    value={columnId}
                    onChange={(event) => setColumnId(event.currentTarget.value)}
                  >
                    <option value="">Alege coloana</option>
                    {worksheet.columns.map((column) => (
                      <option value={column.id} key={column.id}>
                        {column.name}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="outline"
                    disabled={!selectedColumn}
                    onClick={() => {
                      if (selectedColumn)
                        setMode({ kind: 'column', column: selectedColumn })
                    }}
                  >
                    Redenumește
                  </Button>
                  <Button
                    variant="destructive"
                    disabled={!selectedColumn}
                    onClick={() => {
                      if (
                        !selectedColumn ||
                        !window.confirm(
                          'Ștergi coloana și toate valorile sale?',
                        )
                      )
                        return
                      try {
                        apply((sheet) => removeColumn(sheet, selectedColumn.id))
                        setColumnId('')
                        if (filterColumn === selectedColumn.id) {
                          setFilterColumn('')
                          setFilterValue('')
                        }
                      } catch (failure) {
                        setError(
                          failure instanceof Error
                            ? failure.message
                            : 'Ștergerea a eșuat.',
                        )
                      }
                    }}
                  >
                    Șterge coloana
                  </Button>
                </div>
                {error && <p role="alert">{error}</p>}
                {mode && (
                  <WorkspaceEditor
                    key={
                      mode.kind === 'record'
                        ? (mode.record?.id ?? 'new-record')
                        : (mode.column?.id ?? 'new-column')
                    }
                    worksheet={worksheet}
                    mode={mode}
                    onApply={apply}
                    onCancel={() => setMode(null)}
                  />
                )}
                {session.dirty && (
                  <p role="status">
                    Modificările rămân în memorie până la export și confirmarea salvării.
                  </p>
                )}
              </div>
            )}

            {worksheet && !mode && (
              <ActiveRecordEditor
                key={worksheet.id + ':' + (activeRecord?.id ?? 'none')}
                worksheet={worksheet}
                record={activeRecord}
                onCommit={(columnId, value) => {
                  if (!activeRecord) return
                  applyEdit((sheet) => saveRecord(sheet, activeRecord.id, { [columnId]: value }), true)
                }}
              />
            )}

            <WorkspaceExport session={session}
              records={table.getPrePaginationRowModel().rows.map((row) => row.original)} />

            {worksheet ? (
              <WorkspaceTable
                key={worksheet.id}
                table={table}
                worksheet={worksheet}
                activeId={activeRecord?.id ?? null}
                onActivate={(record) => { setMode(null); setActiveId(record.id) }}
                selected={selected}
                onToggle={(id) =>
                  setSelected((current) =>
                    current.includes(id)
                      ? current.filter((item) => item !== id)
                      : [...current, id],
                  )
                }
              />
            ) : (
              <p className="medreg-workspace-empty">
                Registrul nu conține foi de calcul.
              </p>
            )}
          </section>
        </Surface>
      </main>
    </div>
  )
}
