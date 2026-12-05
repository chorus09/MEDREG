import type { DragEvent } from 'react'

import { BrandMark } from '../../components/shared/BrandMark'
import { ExcelFilePicker } from '../../components/shared/ExcelFilePicker'
import { Surface } from '../../components/ui/Surface'

import './home-page.css'

function preventFileNavigation(event: DragEvent<HTMLDivElement>) {
  const { files, types } = event.dataTransfer
  if (types?.includes('Files') || files?.length) {
    event.preventDefault()
  }
}

export function HomePage() {
  return (
    <div
      className="medreg-home"
      onDragOver={preventFileNavigation}
      onDrop={preventFileNavigation}
    >
      <header className="medreg-home-header">
        <BrandMark />
      </header>

      <main className="medreg-home-main">
        <Surface variant="glass" className="medreg-home-panel">
          <h1>Deschide registrul Excel</h1>
          <ExcelFilePicker />

          <p className="medreg-home-privacy">
            <svg
              aria-hidden="true"
              focusable="false"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="5" y="10" width="14" height="10" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
            <span>Fișierele rămân pe dispozitivul tău.</span>
          </p>
        </Surface>
      </main>
    </div>
  )
}
