import type { ImportResult } from '../../domain/models/workbook'
import { excelImportLimits } from './zip-preflight'

const readTimeoutMs = 15_000

export function readExcelFile(
  file: File,
  signal?: AbortSignal,
): Promise<ImportResult> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve({
        ok: false,
        error: { code: 'cancelled', message: 'Importul a fost anulat.' },
      })
      return
    }
    if (file.size > excelImportLimits.fileBytes) {
      resolve({
        ok: false,
        error: {
          code: 'workbook-limit',
          message: 'Fișierul depășește limita de 20 MB.',
        },
      })
      return
    }

    let worker: Worker
    try {
      worker = new Worker(
        new URL('./excel-import.worker.ts', import.meta.url),
        { type: 'module' },
      )
    } catch {
      resolve({
        ok: false,
        error: {
          code: 'worker-unavailable',
          message: 'Citirea registrului nu este disponibilă în acest browser.',
        },
      })
      return
    }

    function finish(result: ImportResult) {
      signal?.removeEventListener('abort', cancel)
      clearTimeout(timer)
      worker.terminate()
      resolve(result)
    }

    function cancel() {
      finish({
        ok: false,
        error: { code: 'cancelled', message: 'Importul a fost anulat.' },
      })
    }

    function workerError() {
      finish({
        ok: false,
        error: {
          code: 'read-error',
          message: 'Registrul nu a putut fi citit în acest browser.',
        },
      })
    }

    const timer = setTimeout(
      () =>
        finish({
          ok: false,
          error: {
            code: 'import-timeout',
            message:
              'Citirea registrului a durat prea mult. Încearcă un fișier mai mic.',
          },
        }),
      readTimeoutMs,
    )
    signal?.addEventListener('abort', cancel, { once: true })
    worker.onmessage = (event: MessageEvent<ImportResult>) => finish(event.data)
    worker.onerror = (event) => {
      event.preventDefault()
      workerError()
    }
    worker.onmessageerror = workerError
    try {
      worker.postMessage(file)
    } catch {
      workerError()
    }
  })
}
