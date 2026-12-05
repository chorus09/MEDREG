export const excelImportLimits = {
  fileBytes: 20_000_000,
  expandedBytes: 64_000_000,
  zipEntries: 2_048,
  sheets: 32,
  rowsPerSheet: 50_000,
  columnsPerSheet: 256,
  cellsPerWorkbook: 500_000,
} as const

export class ExcelImportError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

const zipSignatures = {
  end: 0x06054b50,
  central: 0x02014b50,
  local: 0x04034b50,
  descriptor: 0x08074b50,
}

interface ArchiveEntry {
  start: number
  end: number
  payload: number
  compressed: number
  expanded: number
  checksum: number
  method: number
}

export interface XlsxArchive {
  names: ReadonlySet<string>
  entries: readonly ArchiveEntry[]
}

function invalidArchive(): never {
  throw new ExcelImportError(
    'invalid-workbook',
    'Fișierul nu conține un registru XLSX valid sau este deteriorat.',
  )
}

function unsupportedArchive(): never {
  throw new ExcelImportError(
    'unsupported-workbook',
    'Sunt acceptate numai registre XLSX standard, fără macrocomenzi sau criptare.',
  )
}

function checkExtraFields(view: DataView, offset: number, length: number) {
  const end = offset + length
  while (offset < end) {
    if (offset + 4 > end) invalidArchive()
    const field = view.getUint16(offset, true)
    if (field === 1) unsupportedArchive() // ZIP64 can override bounded size fields.
    offset += 4 + view.getUint16(offset + 2, true)
    if (offset > end) invalidArchive()
  }
}

function checkLocalFile(
  view: DataView,
  offset: number,
  centralStart: number,
  flags: number,
  method: number,
  compressed: number,
  expanded: number,
  checksum: number,
  name: Uint8Array,
): ArchiveEntry {
  if (
    offset + 30 > centralStart ||
    view.getUint32(offset, true) !== zipSignatures.local ||
    view.getUint16(offset + 6, true) !== flags ||
    view.getUint16(offset + 8, true) !== method
  )
    invalidArchive()

  const localNameLength = view.getUint16(offset + 26, true)
  const localExtraLength = view.getUint16(offset + 28, true)
  const content = offset + 30 + localNameLength + localExtraLength
  const payloadEnd = content + compressed
  if (payloadEnd > centralStart || localNameLength !== name.length)
    invalidArchive()
  if (name.some((byte, index) => byte !== view.getUint8(offset + 30 + index)))
    invalidArchive()
  checkExtraFields(view, offset + 30 + localNameLength, localExtraLength)

  const localChecksum = view.getUint32(offset + 14, true)
  const localCompressed = view.getUint32(offset + 18, true)
  const localExpanded = view.getUint32(offset + 22, true)
  if (!(flags & 8)) {
    if (
      localChecksum !== checksum ||
      localCompressed !== compressed ||
      localExpanded !== expanded
    )
      invalidArchive()
    return {
      start: offset,
      end: payloadEnd,
      payload: content,
      compressed,
      expanded,
      checksum,
      method,
    }
  }

  if (
    (localChecksum !== 0 && localChecksum !== checksum) ||
    (localCompressed !== 0 && localCompressed !== compressed) ||
    (localExpanded !== 0 && localExpanded !== expanded) ||
    (method === 0 && localCompressed !== compressed)
  )
    invalidArchive()

  if (payloadEnd + 12 > centralStart) invalidArchive()
  const descriptor =
    view.getUint32(payloadEnd, true) === zipSignatures.descriptor
      ? payloadEnd + 4
      : payloadEnd
  if (
    descriptor + 12 > centralStart ||
    view.getUint32(descriptor, true) !== checksum ||
    view.getUint32(descriptor + 4, true) !== compressed ||
    view.getUint32(descriptor + 8, true) !== expanded
  )
    invalidArchive()
  return {
    start: offset,
    end: descriptor + 12,
    payload: content,
    compressed,
    expanded,
    checksum,
    method,
  }
}

export function inspectXlsxArchive(bytes: ArrayBuffer): XlsxArchive {
  const view = new DataView(bytes)
  if (bytes.byteLength < 22 || view.getUint32(0, true) !== zipSignatures.local)
    invalidArchive()

  let end = bytes.byteLength - 22
  const lowerBound = Math.max(0, end - 65_535)
  while (
    end >= lowerBound &&
    (view.getUint32(end, true) !== zipSignatures.end ||
      end + 22 + view.getUint16(end + 20, true) !== bytes.byteLength)
  )
    end--
  if (end < lowerBound) invalidArchive()

  const totalEntries = view.getUint16(end + 10, true)
  const centralStart = view.getUint32(end + 16, true)
  const centralSize = view.getUint32(end + 12, true)
  if (
    view.getUint16(end + 4, true) !== 0 ||
    view.getUint16(end + 6, true) !== 0 ||
    view.getUint16(end + 8, true) !== totalEntries
  )
    unsupportedArchive()
  if (!totalEntries || centralStart + centralSize !== end) invalidArchive()
  if (totalEntries > excelImportLimits.zipEntries) {
    throw new ExcelImportError(
      'workbook-limit',
      'Registrul conține prea multe componente pentru import.',
    )
  }

  const names = new Set<string>()
  const entries: ArchiveEntry[] = []
  const decoder = new TextDecoder()
  let expandedTotal = 0
  let entry = centralStart
  for (let index = 0; index < totalEntries; index++) {
    if (
      entry + 46 > end ||
      view.getUint32(entry, true) !== zipSignatures.central
    )
      invalidArchive()
    const flags = view.getUint16(entry + 8, true)
    const method = view.getUint16(entry + 10, true)
    const checksum = view.getUint32(entry + 16, true)
    const compressed = view.getUint32(entry + 20, true)
    const expanded = view.getUint32(entry + 24, true)
    const nameLength = view.getUint16(entry + 28, true)
    const extraLength = view.getUint16(entry + 30, true)
    const nextEntry =
      entry + 46 + nameLength + extraLength + view.getUint16(entry + 32, true)
    const localOffset = view.getUint32(entry + 42, true)

    if (
      flags & 0x2041 ||
      (method !== 0 && method !== 8) ||
      view.getUint16(entry + 34, true) !== 0
    )
      unsupportedArchive()
    if (
      nextEntry > end ||
      !nameLength ||
      (method === 0 && compressed !== expanded)
    )
      invalidArchive()
    expandedTotal += expanded
    if (expandedTotal > excelImportLimits.expandedBytes) {
      throw new ExcelImportError(
        'workbook-limit',
        'Registrul depășește limita de 64 MB după decomprimare.',
      )
    }
    const nameBytes = new Uint8Array(bytes, entry + 46, nameLength)
    const name = decoder.decode(nameBytes).toLowerCase()
    if (
      names.has(name) ||
      nameBytes.includes(0) ||
      /(?:^|\/)\.\.(?:\/|$)|\\/.test(name)
    )
      invalidArchive()
    if (name.endsWith('/vbaproject.bin') || name === 'xl/workbook.bin')
      unsupportedArchive()
    checkExtraFields(view, entry + 46 + nameLength, extraLength)
    entries.push(
      checkLocalFile(
        view,
        localOffset,
        centralStart,
        flags,
        method,
        compressed,
        expanded,
        checksum,
        nameBytes,
      ),
    )
    names.add(name)
    entry = nextEntry
  }

  if (
    entry !== end ||
    !names.has('[content_types].xml') ||
    !names.has('xl/workbook.xml')
  )
    invalidArchive()
  let previousEnd = 0
  for (const { start, end: rangeEnd } of entries.sort(
    (left, right) => left.start - right.start,
  )) {
    if (start < previousEnd) invalidArchive()
    previousEnd = rangeEnd
  }
  return { names, entries }
}

const checksumTable = Array.from({ length: 256 }, (_, index) => {
  let value = index
  for (let bit = 0; bit < 8; bit++) {
    value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0)
  }
  return value
})

function updateChecksum(previous: number, bytes: Uint8Array): number {
  let checksum = previous
  for (const byte of bytes) {
    checksum = (checksum >>> 8) ^ (checksumTable[(checksum ^ byte) & 0xff] ?? 0)
  }
  return checksum
}

export async function verifyArchivePayload(
  bytes: ArrayBuffer,
  archive: XlsxArchive,
): Promise<void> {
  for (const entry of archive.entries) {
    let checksum = 0xffffffff
    if (entry.method === 0) {
      checksum = updateChecksum(
        checksum,
        new Uint8Array(bytes, entry.payload, entry.compressed),
      )
    } else {
      if (!globalThis.DecompressionStream) {
        throw new ExcelImportError(
          'worker-unavailable',
          'Browserul nu permite verificarea arhivelor XLSX comprimate.',
        )
      }
      const compressed = new Blob([
        new Uint8Array(bytes, entry.payload, entry.compressed),
      ])
      const reader = compressed
        .stream()
        .pipeThrough(new DecompressionStream('deflate-raw'))
        .getReader()
      let count = 0
      try {
        for (;;) {
          const chunk = await reader.read()
          if (chunk.done) break
          count += chunk.value.length
          if (count > entry.expanded) {
            await reader.cancel()
            invalidArchive()
          }
          checksum = updateChecksum(checksum, chunk.value)
        }
      } finally {
        reader.releaseLock()
      }
      if (count !== entry.expanded) invalidArchive()
    }
    if (~checksum >>> 0 !== entry.checksum) invalidArchive()
  }
}
