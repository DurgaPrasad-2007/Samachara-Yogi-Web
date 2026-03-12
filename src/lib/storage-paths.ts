const SAFE_SEGMENT = /[^a-z0-9-]/gi

export function sanitizePathSegment(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, '-')
    .replace(SAFE_SEGMENT, '')
    .toLowerCase()
    .slice(0, 80) || 'unknown'
}

export function buildEditionFolder(editionKey: string, publishDate: string): string {
  const safeEdition = sanitizePathSegment(editionKey)
  const safeDate = publishDate.replace(/[^0-9-]/g, '')
  return `${safeEdition}/${safeDate}`
}

export function buildEditionPdfPath(editionKey: string, publishDate: string): string {
  return `${buildEditionFolder(editionKey, publishDate)}/edition.pdf`
}

export function buildPageImagePath(
  editionKey: string,
  publishDate: string,
  pageNumber: number,
  extension: string
): string {
  const safeExt = extension.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'jpg'
  return `${buildEditionFolder(editionKey, publishDate)}/page-${pageNumber}.${safeExt}`
}
