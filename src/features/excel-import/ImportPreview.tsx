import { useId, useRef, useState } from 'react'
import type { FormEvent, Ref } from 'react'

import { Button } from '../../components/ui/Button'
import { Surface } from '../../components/ui/Surface'
import { columnTypes } from '../../domain/models/workbook'
import type {
  ColumnType,
  ImportWarning,
  Workbook,
  Worksheet,
} from '../../domain/models/workbook'

import './import-preview.css'

const typeLabels: Record<ColumnType, string> = {
  text: 'Text',
  number: 'Număr',
  date: 'Dată',
  boolean: 'Da / Nu',
  identifier: 'Identificator',
  select: 'Listă de opțiuni',
}
const numberFormat = new Intl.NumberFormat('ro-RO')
const previewLimit = 10

type ImportPreviewProps = {
  workbook: Workbook
  worksheet: Worksheet
  issue: string
  headingRef: Ref<HTMLHeadingElement>
  onWorksheetChange: (worksheetId: string) => void
  onHeaderChange: (headerRow: number | null) => void
  onTypeChange: (columnId: string, type: ColumnType) => void
  onCancel: () => void
  onConfirm: () => void
}

function HeaderSelector({
  worksheet,
  onHeaderChange,
}: {
  worksheet: Worksheet
  onHeaderChange: (headerRow: number | null) => void
}) {
  const inputId = useId()
  const input = useRef<HTMLInputElement>(null)
  const [header, setHeader] = useState(worksheet.headerRow?.toString() ?? '')
  const [invalidInput, setInvalidInput] = useState(false)
  const hasRows = worksheet.lastRow > 0

  function applyHeader(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (input.current?.validity.badInput) {
      setInvalidInput(true)
      input.current.focus()
      return
    }
    onHeaderChange(header === '' ? null : Number(header))
  }

  return (
    <form className="medreg-import-field" noValidate onSubmit={applyHeader}>
      <label htmlFor={inputId}>Rând de antet</label>
      <div className="medreg-import-header-controls">
        <input
          className="medreg-import-control"
          ref={input}
          id={inputId}
          type="number"
          min={worksheet.firstRow}
          max={worksheet.lastRow}
          step={1}
          value={header}
          placeholder="Fără antet"
          disabled={!hasRows}
          aria-describedby={
            invalidInput
              ? `${inputId}-hint ${inputId}-error`
              : `${inputId}-hint`
          }
          aria-invalid={invalidInput || undefined}
          onChange={(event) => {
            setHeader(event.currentTarget.value)
            setInvalidInput(false)
          }}
        />
        <Button type="submit" variant="outline" disabled={!hasRows}>
          Aplică antetul
        </Button>
        <Button
          variant="ghost"
          disabled={!hasRows}
          onClick={() => {
            setHeader('')
            setInvalidInput(false)
            onHeaderChange(null)
          }}
        >
          Fără antet
        </Button>
      </div>
      <p className="medreg-import-muted" id={`${inputId}-hint`}>
        {worksheet.detectedHeaderRow === null
          ? 'Niciun rând de antet detectat.'
          : `Antet detectat la rândul ${worksheet.detectedHeaderRow}.`}
        {hasRows &&
          ` Interval disponibil: ${worksheet.firstRow}–${worksheet.lastRow}.`}
      </p>
      {invalidInput && (
        <p className="medreg-import-issue" id={`${inputId}-error`} role="alert">
          Introdu un număr de rând întreg.
        </p>
      )}
    </form>
  )
}

function ImportWarnings({ warnings }: { warnings: readonly ImportWarning[] }) {
  const [limit, setLimit] = useState(12)
  if (warnings.length === 0) return null

  return (
    <section className="medreg-import-warnings" aria-label="Avertismente">
      <h2>Avertismente</h2>
      <ul>
        {warnings.slice(0, limit).map((warning, index) => (
          <li key={`${warning.code}-${index}`}>{warning.message}</li>
        ))}
      </ul>
      {warnings.length > limit && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLimit((current) => current + 12)}
        >
          Afișează mai multe avertismente ({warnings.length - limit})
        </Button>
      )}
    </section>
  )
}

function cellText(value: string | number | boolean | null | undefined) {
  if (value == null) return <span aria-label="Gol">—</span>
  if (typeof value === 'boolean') return value ? 'Da' : 'Nu'
  return value
}

function WorksheetPreview({
  worksheet,
  onTypeChange,
}: {
  worksheet: Worksheet
  onTypeChange: ImportPreviewProps['onTypeChange']
}) {
  const titleId = useId()
  const records = worksheet.records.slice(0, previewLimit)

  if (worksheet.columns.length === 0) return <p>Foaia selectată este goală.</p>

  return (
    <section className="medreg-import-records" aria-labelledby={titleId}>
      <h2 id={titleId}>Previzualizarea înregistrărilor</h2>
      <p className="medreg-import-muted">
        {records.length === 0
          ? 'Foaia conține coloane, fără înregistrări.'
          : `Afișate ${records.length} din ${numberFormat.format(worksheet.records.length)}. Tipurile pot fi corectate în antetul tabelului.`}
      </p>
      <div
        className="medreg-import-table-scroll"
        tabIndex={0}
        role="region"
        aria-labelledby={titleId}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Rând</th>
              {worksheet.columns.map((column) => (
                <th key={column.id} scope="col" aria-label={column.name}>
                  <span>{column.name}</span>
                  <select
                    className="medreg-import-control"
                    aria-label={`Tip pentru ${column.name}`}
                    value={column.type}
                    onChange={(event) => {
                      const value = event.currentTarget.value
                      const type = columnTypes.find((item) => item === value)
                      if (type) onTypeChange(column.id, type)
                    }}
                  >
                    {columnTypes.map((type) => (
                      <option value={type} key={type}>
                        {typeLabels[type]}
                      </option>
                    ))}
                  </select>
                  {column.type !== column.inferredType && (
                    <span className="medreg-import-muted medreg-import-detected-type">
                      Detectat: {typeLabels[column.inferredType]}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id}>
                <th scope="row">{record.sourceRow}</th>
                {worksheet.columns.map((column) => (
                  <td key={column.id}>{cellText(record.values[column.id])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function ImportPreview({
  workbook,
  worksheet,
  issue,
  headingRef,
  onWorksheetChange,
  onHeaderChange,
  onTypeChange,
  onCancel,
  onConfirm,
}: ImportPreviewProps) {
  const worksheetId = useId()

  return (
    <Surface variant="glass" className="medreg-import-preview">
      <div className="medreg-import-heading">
        <h1 ref={headingRef} tabIndex={-1}>
          Previzualizare import
        </h1>
        <dl className="medreg-import-meta">
          <div>
            <dt>Fișier</dt>
            <dd>{workbook.source.name}</dd>
          </div>
          <div>
            <dt>Dimensiune</dt>
            <dd>{numberFormat.format(workbook.source.size)} octeți</dd>
          </div>
          <div>
            <dt>Înregistrări în foaie</dt>
            <dd>{numberFormat.format(worksheet.records.length)}</dd>
          </div>
        </dl>
      </div>

      <div className="medreg-import-configuration">
        <div className="medreg-import-field">
          <label htmlFor={worksheetId}>Foaie de calcul</label>
          <select
            className="medreg-import-control"
            id={worksheetId}
            value={worksheet.id}
            onChange={(event) => onWorksheetChange(event.currentTarget.value)}
          >
            {workbook.worksheets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
                {item.source.visibility !== 'visible' && ' (ascunsă)'}
              </option>
            ))}
          </select>
        </div>
        <HeaderSelector
          key={worksheet.id}
          worksheet={worksheet}
          onHeaderChange={onHeaderChange}
        />
      </div>

      {issue && (
        <p className="medreg-import-issue" role="alert">
          {issue}
        </p>
      )}
      <ImportWarnings
        key={worksheet.id}
        warnings={[...workbook.warnings, ...worksheet.warnings]}
      />
      <WorksheetPreview worksheet={worksheet} onTypeChange={onTypeChange} />

      <div className="medreg-import-actions">
        <Button variant="outline" onClick={onCancel}>
          Anulează importul
        </Button>
        <Button
          disabled={worksheet.columns.length === 0 || Boolean(issue)}
          onClick={onConfirm}
        >
          Confirmă importul
        </Button>
      </div>
    </Surface>
  )
}
