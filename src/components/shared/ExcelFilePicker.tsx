import { useId, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'

import { Button } from '../ui/Button'
import './excel-file-picker.css'

const defaultMaxBytes = 20_000_000
const numberFormat = new Intl.NumberFormat('ro-RO', {
  maximumFractionDigits: 2,
})

type ExcelFilePickerProps = {
  maxBytes?: number
  onFileChange?: (file: File | null) => void
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1_000_000) {
    return `${numberFormat.format(bytes / 1_000_000)} MB`
  }
  if (bytes >= 1_000) {
    return `${numberFormat.format(bytes / 1_000)} KB`
  }
  return `${numberFormat.format(bytes)} B`
}

function isFileDrag(event: DragEvent): boolean {
  return event.dataTransfer.types.includes('Files')
}

export function ExcelFilePicker({
  maxBytes = defaultMaxBytes,
  onFileChange,
}: ExcelFilePickerProps = {}) {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const dragDepth = useRef(0)
  const hintId = useId()
  const errorId = useId()
  const maximumSize = formatFileSize(maxBytes)

  function selectFiles(files: ArrayLike<File> | null) {
    if (!files) return
    const candidate = files[0]
    if (!candidate) return

    if (files.length > 1) {
      setError('Alege un singur fișier Excel.')
      return
    }
    if (!candidate.name.toLowerCase().endsWith('.xlsx')) {
      setError('Alege un fișier cu extensia .xlsx.')
      return
    }
    if (candidate.size === 0) {
      setError('Fișierul este gol. Alege un alt fișier.')
      return
    }
    if (candidate.size > maxBytes) {
      setError(`Fișierul depășește limita de ${maximumSize}.`)
      return
    }

    setError('')
    setFile(candidate)
    onFileChange?.(candidate)
  }

  function selectFromInput(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const files = Array.from(input.files ?? [])
    input.value = ''
    selectFiles(files)
  }

  function removeFile() {
    setFile(null)
    setError('')
    onFileChange?.(null)
    buttonRef.current?.focus()
  }

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    if (!isFileDrag(event)) return

    event.preventDefault()
    dragDepth.current += 1
    setDragging(true)
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (!isFileDrag(event)) return

    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  }

  function handleDragLeave() {
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragging(false)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    selectFiles(event.dataTransfer.files)
  }

  return (
    <div
      className="excel-file-picker"
      data-drag-active={dragging || undefined}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        hidden
        accept=".xlsx"
        aria-label="Fișier Excel"
        onChange={selectFromInput}
      />
      <span className="excel-file-picker-icon" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          focusable="false"
        >
          <path d="M8 3h6l5 5v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
          <path d="M14 3v5h5m-9 4h5m-5 4h5" />
        </svg>
      </span>
      <div className="excel-file-picker-selection" role="status">
        {file && (
          <>
            <p className="excel-file-picker-name">{file.name}</p>
            <p className="excel-file-picker-size">
              {formatFileSize(file.size)}
            </p>
          </>
        )}
      </div>
      <p id={hintId} className="excel-file-picker-hint">
        {file ? 'Poți trage aici un alt fișier.' : 'Trage aici fișierul Excel.'}
        <span>.xlsx, maximum {maximumSize}</span>
      </p>
      <div className="excel-file-picker-actions">
        <Button
          ref={buttonRef}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          onClick={() => inputRef.current?.click()}
        >
          {file ? 'Înlocuiește fișierul' : 'Alege fișierul Excel'}
        </Button>
        {file && (
          <Button variant="outline" onClick={removeFile}>
            Elimină fișierul
          </Button>
        )}
      </div>
      <p id={errorId} className="excel-file-picker-error" role="alert">
        {error}
      </p>
    </div>
  )
}
