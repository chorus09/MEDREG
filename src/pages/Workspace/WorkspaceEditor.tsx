import { useId, useState } from 'react'
import type { FormEvent } from 'react'

import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Surface } from '../../components/ui/Surface'
import type {
  ColumnDefinition,
  ColumnType,
  TableRecord,
  Worksheet,
} from '../../domain/models/workbook'
import {
  addColumn,
  isFormulaCell,
  renameColumn,
  saveRecord,
} from '../../domain/models/worksheet-editing'

export type EditorMode =
  | { kind: 'record'; record: TableRecord | null }
  | { kind: 'column'; column: ColumnDefinition | null }

type EditorProps = {
  worksheet: Worksheet
  mode: EditorMode
  onApply: (operation: (sheet: Worksheet) => Worksheet) => void
  onCancel: () => void
}

const typeLabels: Record<ColumnType, string> = {
  text: 'Text',
  number: 'Număr',
  date: 'Dată',
  boolean: 'Da / Nu',
  identifier: 'Identificator',
  select: 'Listă de opțiuni',
}

export function WorkspaceEditor({
  worksheet,
  mode,
  onApply,
  onCancel,
}: EditorProps) {
  const prefix = useId()
  const [inputs, setInputs] = useState<Record<string, string>>({})
  const [name, setName] = useState(
    mode.kind === 'column' ? (mode.column?.name ?? '') : '',
  )
  const [type, setType] = useState<ColumnType>('text')
  const [options, setOptions] = useState('')
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      if (mode.kind === 'record') {
        onApply((sheet) => saveRecord(sheet, mode.record?.id ?? null, inputs))
      } else if (mode.column) {
        const id = mode.column.id
        onApply((sheet) => renameColumn(sheet, id, name))
      } else {
        const choices = [
          ...new Set(
            options
              .split(';')
              .map((v) => v.trim())
              .filter(Boolean),
          ),
        ]
        onApply((sheet) => addColumn(sheet, name, type, choices))
      }
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : 'Modificarea a eșuat.',
      )
    }
  }

  return (
    <Surface variant="solid" className="medreg-workspace-editor">
      <form onSubmit={submit} className="medreg-workspace-editor">
        <h2>
          {mode.kind === 'record'
            ? mode.record
              ? 'Editează înregistrarea'
              : 'Înregistrare nouă'
            : mode.column
              ? 'Redenumește coloana'
              : 'Coloană nouă'}
        </h2>
        {mode.kind === 'record' ? (
          <div className="medreg-workspace-form-grid">
            {worksheet.columns.map((column) => {
              const original = mode.record?.values[column.id]
              const value = inputs[column.id] ?? String(original ?? '')
              const disabled =
                mode.record !== null &&
                isFormulaCell(worksheet, mode.record, column)
              const id = prefix + column.id
              const change = (next: string) =>
                setInputs((current) => ({ ...current, [column.id]: next }))
              const choices =
                column.type === 'boolean'
                  ? ['true', 'false']
                  : (column.options ?? [])
              return column.type === 'boolean' || column.type === 'select' ? (
                <div key={column.id} className="medreg-field">
                  <label htmlFor={id}>{column.name}</label>
                  <select
                    id={id}
                    value={value}
                    disabled={disabled}
                    onChange={(event) => change(event.currentTarget.value)}
                  >
                    <option value="">Necompletat</option>
                    {value && !choices.includes(value) && (
                      <option value={value}>{value}</option>
                    )}
                    {choices.map((choice) => (
                      <option key={choice} value={choice}>
                        {column.type === 'boolean'
                          ? choice === 'true'
                            ? 'Da'
                            : 'Nu'
                          : choice}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <Input
                  key={column.id}
                  id={id}
                  label={column.name}
                  value={value}
                  disabled={disabled}
                  placeholder={column.type === 'date' ? 'AAAA-LL-ZZ' : ''}
                  onChange={(event) => change(event.currentTarget.value)}
                />
              )
            })}
          </div>
        ) : (
          <>
            <Input
              label="Denumirea coloanei"
              value={name}
              required
              onChange={(event) => setName(event.currentTarget.value)}
            />
            {!mode.column && (
              <>
                <div className="medreg-field">
                  <label htmlFor={prefix}>Tipul coloanei</label>
                  <select
                    id={prefix}
                    value={type}
                    onChange={(event) => {
                      const next = Object.keys(typeLabels).find(
                        (key) => key === event.currentTarget.value,
                      )
                      if (next) setType(next as ColumnType)
                    }}
                  >
                    {Object.entries(typeLabels).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                {type === 'select' && (
                  <Input
                    label="Opțiuni (separate prin punct și virgulă)"
                    value={options}
                    onChange={(event) => setOptions(event.currentTarget.value)}
                  />
                )}
              </>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="medreg-workspace-actions">
          <Button type="submit">Salvează modificările</Button>
          <Button variant="outline" onClick={onCancel}>
            Anulează
          </Button>
        </div>
      </form>
    </Surface>
  )
}
