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
  const pdf = await pdfjsModule.getDocument({ data: arrayBuffer }).promise
  const imageBlobs: Blob[] = []

  const pagesToProcess = maxPages ? Math.min(maxPages, pdf.numPages) : pdf.numPages

  for (let pageNum = 1; pageNum <= pagesToProcess; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const viewport = page.getViewport({ scale: 2 }) // 2x resolution for quality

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
    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((blob) => {
        if (!blob) throw new Error(`Failed to convert page ${pageNum} to blob`)
        resolve(blob)
      }, 'image/jpeg', 0.92)
    })

    imageBlobs.push(blob)
    onProgress?.(pageNum, pagesToProcess)
  }

  return imageBlobs
}
