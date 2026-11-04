// Client helpers for incremental issue persistence (DRAFT -> pages in batches -> finalize)
export type PageRecord = {
  pageNumber: number
  imageUrl: string
  thumbnailUrl: string | null
  pdfUrl: string | null
  fileMimeType: string
  fileName: string
  bucketKey: string
  thumbnailKey: string | null
  width?: number
  height?: number
}

async function send(url: string, method: string, body: unknown) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (HTTP ${res.status})`)
  return data
}

/** Creates (or resumes an empty leftover) DRAFT issue; returns its id. */
export async function createDraftIssue(kind: 'magazine' | 'newspaper', fields: Record<string, unknown>): Promise<string> {
  const data = await send(`/api/admin/${kind}`, 'POST', { ...fields, status: 'DRAFT', pages: [] })
  return data.issue.id
}

/** Buffers pages and POSTs them every `size` pages; call flush() at the end. */
export function createPageSaver(kind: 'magazine' | 'newspaper', id: string, size = 10) {
  let buf: PageRecord[] = []
  const flush = async () => {
    if (!buf.length) return
    const pages = buf
    buf = []
    await send(`/api/admin/${kind}/${id}/pages`, 'POST', { pages })
  }
  return {
    add: async (page: PageRecord) => {
      buf.push(page)
      if (buf.length >= size) await flush()
    },
    flush,
  }
}

export const finalizeIssue = (kind: 'magazine' | 'newspaper', id: string, body: { status: string; featuredImage?: unknown }) =>
  send(`/api/admin/${kind}/${id}/pages`, 'PUT', body)
