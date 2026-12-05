import { useState } from 'react'

import { BrandMark } from '../components/shared/BrandMark'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Surface } from '../components/ui/Surface'
import '../components/shared/foundation-preview.css'

const buttonExamples = [
  { variant: 'primary', label: 'Principal' },
  { variant: 'secondary', label: 'Secundar' },
  { variant: 'outline', label: 'Contur' },
  { variant: 'ghost', label: 'Discret' },
  { variant: 'destructive', label: 'Distructiv' },
] as const

export function App() {
  const [lastButton, setLastButton] = useState('')
  const [requiredExample, setRequiredExample] = useState('')

  return (
    <main className="foundation-preview">
      <header className="foundation-preview-header">
        <h1>
          <BrandMark />
        </h1>
        <p>Previzualizare</p>
      </header>

      <Surface variant="glass" className="foundation-preview-intro">
        <div className="foundation-preview-intro-copy">
          <p className="foundation-preview-product-name" lang="en">
            Medical Registry Workspace
          </p>
          <h2 className="foundation-preview-display">Sistem de design</h2>
          <p className="foundation-preview-description">
            Spațiu de lucru pentru personalul medical care gestionează registre
            în Excel.
          </p>
        </div>

        <Surface variant="elevated" className="foundation-preview-foundation">
          <Badge variant="success">Inițializat</Badge>
          <p>Fundația tehnică a aplicației a fost inițializată.</p>
        </Surface>
      </Surface>

      <div className="foundation-preview-grid">
        <div className="foundation-preview-stack">
          <section aria-labelledby="preview-buttons">
            <Surface className="foundation-preview-panel">
              <h2 id="preview-buttons">Butoane</h2>
              <div className="foundation-preview-row">
                {buttonExamples.map(({ variant, label }) => (
                  <Button
                    key={variant}
                    variant={variant}
                    onClick={() => setLastButton(label)}
                  >
                    {label}
                  </Button>
                ))}
              </div>

              <p className="foundation-preview-feedback" role="status">
                {lastButton
                  ? `Variantă selectată: ${lastButton}.`
                  : 'Selectează o variantă pentru a testa butonul.'}
              </p>

              <div className="foundation-preview-row foundation-preview-divider">
                <Button disabled>Dezactivat</Button>
                <Button loading>În curs</Button>
              </div>
            </Surface>
          </section>

          <section aria-labelledby="preview-badges">
            <Surface className="foundation-preview-panel">
              <h2 id="preview-badges">Stări</h2>
              <div className="foundation-preview-row">
                <Badge>Neutru</Badge>
                <Badge variant="success">Succes</Badge>
                <Badge variant="warning">Atenție</Badge>
                <Badge variant="danger">Eroare</Badge>
                <Badge variant="information">Informație</Badge>
              </div>
            </Surface>
          </section>
        </div>

        <section aria-labelledby="preview-inputs">
          <Surface className="foundation-preview-panel foundation-preview-inputs">
            <h2 id="preview-inputs">Câmpuri de text</h2>
            <Input
              label="Denumire"
              defaultValue="Registru de exemplu"
              description="Exemplu pe care îl poți edita."
            />
            <Input
              label="Denumire obligatorie"
              required
              value={requiredExample}
              onChange={(event) =>
                setRequiredExample(event.currentTarget.value)
              }
              error={requiredExample.trim() ? undefined : 'Introdu o denumire.'}
            />
            <Input
              label="Câmp dezactivat"
              value="Indisponibil"
              disabled
              readOnly
            />
          </Surface>
        </section>
      </div>
    </main>
  )
}
