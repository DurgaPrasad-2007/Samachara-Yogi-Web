/**
 * Converts PDF pages to JPEG images using pdfjs-dist
 */
import * as pdfjs from 'pdfjs-dist'

// Set up worker in browser environment (local bundle, no CDN)
if (typeof window !== 'undefined') {
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString()
}

export async function pdfToImages(
  file: File | Blob,
  maxPages?: number
): Promise<Blob[]> {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise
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
  }

  return imageBlobs
}
