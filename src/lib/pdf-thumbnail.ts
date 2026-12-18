/**
 * PDF to JPEG thumbnail generator — server-side only.
 * PDF.js's Node renderer draws embedded font glyph paths directly; keep
 * `disableFontFace` enabled rather than routing through browser font APIs.
 */

'use server'

import path from 'path'
import { pathToFileURL } from 'url'

export interface PdfThumbnailResult {
    buffer: Buffer
    width: number
    height: number
    mimeType: 'image/jpeg'
}


export interface PdfRenderedPage {
    pageNumber: number
    totalPages: number
    imageBuffer: Buffer
    thumbBuffer: Buffer
    width: number
    height: number
    renderDurationMs: number
    encodeDurationMs: number
    mimeType: 'image/jpeg'
}

async function loadPdfDocument(pdfBuffer: Buffer) {
    // 1. Import canvas first so pdfjs can use its Node.js canvas support.
    const canvasModule = await import('canvas')
    const canvasExports = (canvasModule as any).default ?? canvasModule
    const { createCanvas } = canvasExports

    // 2. Import pdfjs-dist (excluded from webpack via serverComponentsExternalPackages)
    const pdfjsModule = await import('pdfjs-dist')
    const pdfjsLib = (pdfjsModule as any).default || pdfjsModule

    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = ''
    }

    // 4. Point pdfjs at its own CMap + standard-font directories
    const pdfjsDistDir = path.join(process.cwd(), 'node_modules', 'pdfjs-dist')
    const cMapUrl = pathToFileURL(path.join(pdfjsDistDir, 'cmaps') + '/').href
    const standardFontDataUrl = pathToFileURL(path.join(pdfjsDistDir, 'standard_fonts') + '/').href

    class NodeCanvasFactory {
        create(width: number, height: number) {
            const canvas = createCanvas(Math.max(1, Math.ceil(width)), Math.max(1, Math.ceil(height)))
            const context = canvas.getContext('2d')
            return { canvas, context }
        }
        reset(canvasAndContext: { canvas: any; context: any }, width: number, height: number) {
            canvasAndContext.canvas.width = Math.max(1, Math.ceil(width))
            canvasAndContext.canvas.height = Math.max(1, Math.ceil(height))
        }
        destroy(canvasAndContext: { canvas: any; context: any }) {
            canvasAndContext.canvas.width = 0
            canvasAndContext.canvas.height = 0
        }
    }

    const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(pdfBuffer),
        // PDF.js defaults this to true in Node. Keep its glyph-path renderer;
        // node-canvas's browser Font Loading API path does not render Telugu reliably.
        disableFontFace: true,
        cMapUrl,
        cMapPacked: true,
        standardFontDataUrl,
        CanvasFactory: NodeCanvasFactory,
        verbosity: 0,
    }).promise

    return { pdf, createCanvas }
}

async function renderSinglePage(
    pdf: any,
    createCanvas: any,
    pageNumber: number,
    targetWidth: number
): Promise<{ pngBuffer: Buffer; width: number; height: number }> {
    const page = await pdf.getPage(pageNumber)
    const baseViewport = page.getViewport({ scale: 1 })
    const scale = targetWidth / baseViewport.width
    const viewport = page.getViewport({ scale })
    const w = Math.ceil(viewport.width)
    const h = Math.ceil(viewport.height)

    const canvas = createCanvas(w, h)
    const ctx = canvas.getContext('2d') as any

    ctx.antialias = 'gray'
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)

    try {
        await page.render({ canvasContext: ctx, viewport }).promise
    } catch (err: any) {
        console.warn(`[pdf-thumbnail] render warning page ${pageNumber}:`, err?.message?.slice(0, 120))
    }

    return { pngBuffer: canvas.toBuffer('image/png'), width: w, height: h }
}

/**
 * Render page 1 of a PDF to a high-quality JPEG.
 *
 * @param pdfBuffer   Raw bytes of the PDF file
 * @param targetWidth Desired output width in pixels (default 1800)
 */
export async function generatePdfThumbnail(
    pdfBuffer: Buffer,
    targetWidth = 1800
): Promise<PdfThumbnailResult> {
    const { pdf, createCanvas } = await loadPdfDocument(pdfBuffer)
    const { pngBuffer, width, height } = await renderSinglePage(pdf, createCanvas, 1, targetWidth)

    const { default: sharp } = await import('sharp')
    const jpegBuffer = await sharp(pngBuffer)
        .ensureAlpha()
        .sharpen({ sigma: 0.8 })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: 92, progressive: true, force: true })
        .toBuffer()

    return { buffer: jpegBuffer, width, height, mimeType: 'image/jpeg' }
}

/**
 * Render every page into full-res JPEG + thumbnail JPEG, one page at a time.
 * Sequential rendering bounds memory usage for large newspaper/magazine PDFs.
 */
export async function processPdfPagesSequentially(
    pdfBuffer: Buffer,
    onPage: (rendered: PdfRenderedPage) => Promise<void>,
    options: { targetWidth?: number; thumbWidth?: number } = {}
): Promise<number> {
    const targetWidth = options.targetWidth ?? 2000
    const thumbWidth = options.thumbWidth ?? 480
    const { pdf, createCanvas } = await loadPdfDocument(pdfBuffer)
    const { default: sharp } = await import('sharp')
    const totalPages: number = pdf.numPages

    if (process.env.NODE_ENV !== 'production') {
        console.info(`[pdf-worker] Rendering ${totalPages} pages at ${targetWidth}px sequentially`)
    }

    for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
        const renderStartedAt = Date.now()
        const { pngBuffer, width, height } = await renderSinglePage(pdf, createCanvas, pageNumber, targetWidth)
        const renderDurationMs = Date.now() - renderStartedAt
        const encodeStartedAt = Date.now()
        const [imageBuffer, thumbBuffer] = await Promise.all([
            sharp(pngBuffer)
                .ensureAlpha()
                .sharpen({ sigma: 0.6 })
                .flatten({ background: '#ffffff' })
                .jpeg({ quality: 90, progressive: true, force: true })
                .toBuffer(),
            sharp(pngBuffer)
                .resize(thumbWidth, null, { withoutEnlargement: true })
                .flatten({ background: '#ffffff' })
                .jpeg({ quality: 82, progressive: true, force: true })
                .toBuffer(),
        ])

        await onPage({
            pageNumber,
            totalPages,
            imageBuffer,
            thumbBuffer,
            width,
            height,
            renderDurationMs,
            encodeDurationMs: Date.now() - encodeStartedAt,
            mimeType: 'image/jpeg',
        })
    }

    return totalPages
}
