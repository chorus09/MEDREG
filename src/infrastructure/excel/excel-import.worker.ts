import type { ImportResult } from '../../domain/models/workbook'
import { importWorkbook } from './import-workbook'

self.addEventListener(
  'message',
  async (event: MessageEvent<File>) => {
    const file = event.data
    let result: ImportResult
    try {
      result = await importWorkbook(await file.arrayBuffer(), {
        name: file.name,
        size: file.size,
      })
    } catch {
      result = {
        ok: false,
        error: {
          code: 'read-error',
          message: 'Fișierul selectat nu a putut fi citit.',
        },
      }
    }
    self.postMessage(result)
  },
  { once: true },
)
