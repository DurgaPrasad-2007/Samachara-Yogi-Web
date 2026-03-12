/**
 * PDF to JPEG thumbnail generator — server-side only
 *
 * Font-rendering strategy for Node.js (no browser CSS engine):
 *  pdfjs-dist passes embedded font data as CSS data-URIs to `new FontFace()`.
 *  We polyfill FontFace + document.fonts to intercept those calls, extract the
 *  raw bytes, write them to a temp file, and register them with node-canvas via
 *  registerFont().  This makes body text visible instead of blank.
 */

'use server'

import path from 'path'
import os from 'os'
import fs from 'fs'
import { pathToFileURL } from 'url'

export interface PdfThumbnailResult {
    buffer: Buffer
    width: number
    height: number
    mimeType: 'image/jpeg'
}

/**
 * Install FontFace + document.fonts shims.
 * Must run before pdfjs-dist is imported so pdfjs picks them up.
 */
function installFontFacePolyfill(
    registerFont: (src: string, options: { family: string }) => void
) {
    if (typeof (globalThis as any).FontFace !== 'undefined') return

    class NodeFontFace {
        family: string
        private src: unknown

        constructor(family: string, src: unknown) {
            this.family = family
            this.src = src
        }

        async load(): Promise<this> {
            const { src } = this
            if (!src) return this

            try {
                let buffer: Buffer | null = null
                let ext = '.ttf'

                if (typeof src === 'string') {
                    // pdfjs passes fonts as a CSS data-URI:
                    // "url(data:font/opentype;base64,AAAA...)"
                    const match = src.match(/data:([^;]+);base64,([A-Za-z0-9+/=\s]+)/)
                    if (!match) return this           // real URL — skip
                    const [, mime, b64] = match
                    buffer = Buffer.from(b64.replace(/\s/g, ''), 'base64')
                    // Pick a file extension node-canvas's FreeType can read
                    if (mime.includes('opentype') || mime.includes('otf')) ext = '.otf'
                    else if (mime.includes('woff2')) ext = '.woff2'
                    else if (mime.includes('woff'))  ext = '.woff'
                    // truetype / unknown → keep .ttf default
                } else if (src instanceof Uint8Array) {
                    buffer = Buffer.from(src)
                } else if (src instanceof ArrayBuffer) {
                    buffer = Buffer.from(src)
                }

                if (!buffer || buffer.length === 0) return this

                const tempPath = path.join(
                    os.tmpdir(),
                    `pdfjs-font-${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`
                )
                fs.writeFileSync(tempPath, buffer)

                try {
                    registerFont(tempPath, { family: this.family })
                    console.log(`[FontFace] ✓ registered "${this.family}" (${buffer.length}B ${ext})`)
                } catch (regErr: any) {
                    console.warn(`[FontFace] ✗ registerFont failed for "${this.family}":`, regErr?.message)
                } finally {
                    try { fs.unlinkSync(tempPath) } catch { }
                }
            } catch (e: any) {
                console.warn(`[FontFace] load() error for "${this.family}":`, e?.message)
            }

            return this
        }
    }

    ;(globalThis as any).FontFace = NodeFontFace

    // Minimal document.fonts shim — pdfjs calls document.fonts.add(fontFace)
    // after fontFace.load() returns, but we already registered in load().
    if (typeof (globalThis as any).document === 'undefined') {
        ;(globalThis as any).document = { fonts: { add() { } } }
    } else if (!(globalThis as any).document.fonts) {
        ;(globalThis as any).document.fonts = { add() { } }
    }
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
    // 1. Import canvas first — must be available before pdfjs initialises
    // canvas is a CJS module; dynamic import() wraps its exports under .default
    const canvasModule = await import('canvas')
    const canvasExports = (canvasModule as any).default ?? canvasModule
    const { createCanvas, registerFont } = canvasExports

    // 2. Install shims so embedded-font data-URIs get registered with node-canvas
    installFontFacePolyfill(registerFont as any)

    // 3. Import pdfjs-dist (excluded from webpack via serverComponentsExternalPackages)
    const pdfjsModule = await import('pdfjs-dist')
    const pdfjsLib = (pdfjsModule as any).default || pdfjsModule

    // Empty workerSrc → pdfjs uses its built-in fake/in-process worker
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = ''
    }

    // 4. Point pdfjs at its own CMap + standard-font directories
    const pdfjsDistDir = path.join(process.cwd(), 'node_modules', 'pdfjs-dist')
    const cMapUrl = pathToFileURL(path.join(pdfjsDistDir, 'cmaps') + '/').href
    const standardFontDataUrl = pathToFileURL(path.join(pdfjsDistDir, 'standard_fonts') + '/').href

    // 5. Load the PDF
    const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(pdfBuffer),
        disableFontFace: false,
        cMapUrl,
        cMapPacked: true,
        standardFontDataUrl,
        verbosity: 0,
    }).promise

    const page = await pdf.getPage(1)

    // 6. Set up a high-resolution canvas
    const baseViewport = page.getViewport({ scale: 1 })
    const scale       = targetWidth / baseViewport.width
    const viewport    = page.getViewport({ scale })
    const w = Math.ceil(viewport.width)
    const h = Math.ceil(viewport.height)

    const canvas = createCanvas(w, h)
    const ctx    = canvas.getContext('2d') as any

    ctx.antialias  = 'gray'
    ctx.fillStyle  = '#ffffff'
    ctx.fillRect(0, 0, w, h)

    // 7. Render the page — fonts registered above are now available to node-canvas
    try {
        await page.render({ canvasContext: ctx, viewport }).promise
    } catch (err: any) {
        console.warn('[pdf-thumbnail] render warning:', err?.message?.slice(0, 120))
    }

    // 8. Post-process: sharpen text + compress to JPEG
    const { default: sharp } = await import('sharp')
    const jpegBuffer = await sharp(canvas.toBuffer('image/png'))
        .ensureAlpha()
        .sharpen({ sigma: 0.8 })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: 92, progressive: true, force: true })
        .toBuffer()

    return { buffer: jpegBuffer, width: w, height: h, mimeType: 'image/jpeg' }
}
