import { useId, useState } from 'react'

import { Input } from '../../components/ui/Input'
import { Surface } from '../../components/ui/Surface'
import type { ColumnDefinition, TableRecord, Worksheet } from '../../domain/models/workbook'
import { isFormulaCell } from '../../domain/models/worksheet-editing'

type FieldProps = {
  column: ColumnDefinition
  value: string
  disabled: boolean
  onCommit: (value: string) => void
}

function ActiveField({ column, value, disabled, onCommit }: FieldProps) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState('')
  const displayed = draft ?? value
  const choices = column.type === 'boolean' ? ['true', 'false'] : column.options ?? []

  function commit(next: string) {
    try {
      if (next !== value) onCommit(next)
      setDraft(null)
      setError('')
    } catch (failure) {
      setDraft(null)
      setError(failure instanceof Error ? failure.message : 'Valoarea nu a fost aplicată.')
    }
  }

  if (column.type === 'select' || column.type === 'boolean') {
    return (
      <div className="medreg-field">
        <label htmlFor={id}>{column.name}</label>
        <select id={id} value={value} disabled={disabled}
          onChange={(event) => commit(event.currentTarget.value)}>
          <option value="">Necompletat</option>
          {value && !choices.includes(value) && <option value={value}>{value}</option>}
          {choices.map((choice) => (
            <option key={choice} value={choice}>
              {column.type === 'boolean' ? (choice === 'true' ? 'Da' : 'Nu') : choice}
            </option>
          ))}
        </select>
        {error && <p role="alert">{error}</p>}
      </div>
    )
  }

  return (
    <Input id={id} label={column.name} value={displayed} disabled={disabled}
      error={error || undefined}
      placeholder={column.type === 'date' ? 'AAAA-LL-ZZ' : ''}
      onChange={(event) => { setDraft(event.currentTarget.value); setError('') }}
      onBlur={() => { if (draft !== null) commit(draft) }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur() }
        if (event.key === 'Escape') { setDraft(null); setError('') }
      }}
    />
  )
}

type Props = {
  worksheet: Worksheet
  record: TableRecord | undefined
  onCommit: (columnId: string, value: string) => void
}

export function ActiveRecordEditor({ worksheet, record, onCommit }: Props) {
  return (
    <Surface variant="solid" className="medreg-workspace-editor medreg-active-editor">
      <h2>Datele înregistrării</h2>
      <p>{record
        ? 'Modificările valide se aplică la ieșirea din câmp sau la Enter. Listele se aplică imediat.'
        : 'Selectează un rând din tabel pentru a completa automat câmpurile.'}</p>
      <div className="medreg-workspace-form-grid">
        {worksheet.columns.map((column) => (
          <ActiveField
            key={column.id + ':' + String(record?.values[column.id] ?? '')}
            column={column}
            value={String(record?.values[column.id] ?? '')}
            disabled={!record || isFormulaCell(worksheet, record, column)}
            onCommit={(value) => onCommit(column.id, value)}
          />
        ))}
      </div>
    </Surface>
  )
}
