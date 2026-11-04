/**
 * Converts PDF pages to JPEG images using pdfjs-dist
 */
let pdfjs: any = null

// Lazy-load pdfjs with worker configuration to avoid webpack bundling issues
async function getPdfjsModule() {
  if (pdfjs) return pdfjs
  
  const pdfjsModule = await import('pdfjs-dist')
  pdfjs = pdfjsModule
  
  // Set up worker in browser environment.
  // We reference a static public URL so webpack does NOT bundle the worker file
  // (which would cause Terser to fail on its ES-module import/export syntax).
  if (typeof window !== 'undefined') {
    pdfjs.GlobalWorkerOptions.workerSrc = '/worker/pdf.worker.min.mjs'
  }
  
  return pdfjs
}

export async function pdfToImages(
  file: File | Blob,
  maxPages?: number,
  onProgress?: (current: number, total: number) => void
): Promise<Blob[]> {
  // Load pdfjs dynamically to avoid webpack bundling issues on the client side
  const pdfjsModule = await getPdfjsModule()
  
  const arrayBuffer = await file.arrayBuffer()
  const loadingTask = pdfjsModule.getDocument({ data: arrayBuffer })
  const pdf = await loadingTask.promise
  try {
  const imageBlobs: Blob[] = []

  const pagesToProcess = maxPages ? Math.min(maxPages, pdf.numPages) : pdf.numPages

  for (let pageNum = 1; pageNum <= pagesToProcess; pageNum++) {
    const page = await pdf.getPage(pageNum)
    // Target ~3000px wide, clamped 2..5; cap canvas area (~16M px) for iOS Safari
    const baseWidth = page.getViewport({ scale: 1 }).width
    let scale = Math.min(5, Math.max(2, 3000 / baseWidth))
    const base = page.getViewport({ scale: 1 })
    const MAX_AREA = 16_000_000
    if (base.width * base.height * scale * scale > MAX_AREA) {
      scale = Math.sqrt(MAX_AREA / (base.width * base.height))
    }
    const viewport = page.getViewport({ scale })

    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height

    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error(`Failed to get canvas context for page ${pageNum}`)
    }

    await page.render({
      canvasContext: context,
      viewport: viewport,
    }).promise

    // Convert canvas to blob
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) return reject(new Error(`Failed to convert page ${pageNum} to blob`))
        resolve(blob)
      }, 'image/jpeg', 0.95)
    })

    canvas.width = canvas.height = 0 // release canvas memory
    page.cleanup?.()
    imageBlobs.push(blob)
    onProgress?.(pageNum, pagesToProcess)
  }

  return imageBlobs
  } finally {
    await loadingTask.destroy?.()
  }
}
