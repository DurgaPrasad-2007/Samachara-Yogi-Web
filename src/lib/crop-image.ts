export interface CropOptions {
  logoUrl?: string
  websiteStr?: string
  dateStr?: string
  pageStr?: string
  sourceUrl?: string
  quality?: number
}

/**
 * Loads an image with CORS anonymous attribute and handles caching/fallbacks
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    
    img.onload = () => resolve(img)
    img.onerror = (e) => {
      // If direct cross-origin fails, try via local media proxy
      if (src.startsWith('http') && typeof window !== 'undefined' && !src.includes(window.location.host) && !src.includes('/api/media-proxy')) {
        const proxied = `/api/media-proxy?url=${encodeURIComponent(src)}`
        const retryImg = new Image()
        retryImg.crossOrigin = 'anonymous'
        retryImg.onload = () => resolve(retryImg)
        retryImg.onerror = (err) => reject(err)
        retryImg.src = proxied
      } else {
        reject(e)
      }
    }
    
    img.src = src
  })
}

/**
 * Crops a section from a high-resolution image using canvas with High-DPI supersampling
 * for crystal-clear sharpness and quality.
 */
export async function cropImageSection(
  imageUrl: string,
  x: number,
  y: number,
  width: number,
  height: number,
  options?: CropOptions
): Promise<string> {
  try {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    
    // Normalize target image URL
    let targetImageUrl = imageUrl
    if (imageUrl.startsWith('/')) {
      targetImageUrl = `${origin}${imageUrl}`
    } else if (imageUrl.startsWith('http') && !imageUrl.includes(window.location.host)) {
      targetImageUrl = `${origin}/api/media-proxy?url=${encodeURIComponent(imageUrl)}`
    }

    // Load main page image
    const mainImg = await loadImage(targetImageUrl)
    
    // Clamp crop boundaries to actual natural image dimensions to prevent out-of-bounds stretch
    const naturalWidth = mainImg.naturalWidth || width
    const naturalHeight = mainImg.naturalHeight || height
    
    const cropX = Math.max(0, Math.min(x, naturalWidth - 10))
    const cropY = Math.max(0, Math.min(y, naturalHeight - 10))
    const cropW = Math.max(10, Math.min(width, naturalWidth - cropX))
    const cropH = Math.max(10, Math.min(height, naturalHeight - cropY))

    // High-DPI scale multiplier: ensure output is at least 1200px wide for ultra-sharp text
    const dprScale = Math.max(1, Math.min(3, 2000 / cropW))
    const finalW = Math.round(cropW * dprScale)
    const finalH = Math.round(cropH * dprScale)

    // Optional Logo Loading
    let logoImg: HTMLImageElement | null = null
    const logoUrl = options?.logoUrl || '/Samachara%20Yogi%20Logo%20copy.png'
    try {
      logoImg = await loadImage(logoUrl.startsWith('/') ? `${origin}${logoUrl}` : logoUrl)
    } catch (logoErr) {
      console.warn('cropImageSection: Logo loading failed, proceeding without header logo:', logoErr)
    }

    // 1. Calculate top panel height (for brand logo)
    let topPanelHeight = 0
    let logoDrawWidth = 0
    let logoDrawHeight = 0

    if (logoImg && logoImg.naturalWidth > 0) {
      // Wide banner logo: cap by height (~old header height, 550px * 556/1024) so width scales with aspect
      const logoRatio = logoImg.naturalHeight / logoImg.naturalWidth
      logoDrawWidth = Math.max(160, Math.min(299 / logoRatio, finalW * 0.6))
      logoDrawHeight = logoDrawWidth * logoRatio
      
      const verticalPadding = Math.max(20, Math.round(finalW * 0.035))
      topPanelHeight = Math.round(logoDrawHeight + verticalPadding * 2)
    }

    // 2. Calculate bottom panel height (with generous dedicated spacing)
    const hasMetadata = options?.websiteStr || options?.dateStr || options?.pageStr || options?.sourceUrl
    let bottomPanelHeight = 0
    let fontSize1 = Math.round(18 * dprScale)
    let fontSize2 = Math.round(14 * dprScale)
    let footerPaddingTop = Math.max(22, Math.round(finalW * 0.035))
    let footerPaddingBottom = Math.max(20, Math.round(finalW * 0.03))
    let lineGap = Math.max(8, Math.round(finalW * 0.015))

    if (hasMetadata) {
      fontSize1 = Math.max(14, Math.min(32, Math.round(finalW * 0.032)))
      fontSize2 = Math.max(12, Math.min(24, Math.round(finalW * 0.024)))
      bottomPanelHeight = Math.round(footerPaddingTop + fontSize1 + lineGap + fontSize2 + footerPaddingBottom)
    }

    // 3. Setup Canvas with full high-resolution supersampled dimensions
    const canvas = document.createElement('canvas')
    canvas.width = finalW
    canvas.height = Math.round(topPanelHeight + finalH + bottomPanelHeight)

    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) {
      throw new Error('Failed to get canvas 2D rendering context')
    }

    // Ultra high quality smoothing
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    // Solid White Canvas Background
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // A. Draw Top Header with Logo
    if (logoImg && topPanelHeight > 0) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, topPanelHeight)

      const logoX = (canvas.width - logoDrawWidth) / 2
      const logoY = (topPanelHeight - logoDrawHeight) / 2
      ctx.drawImage(logoImg, logoX, logoY, logoDrawWidth, logoDrawHeight)
      
      // Subtle bottom divider line under header logo
      ctx.strokeStyle = '#e5e7eb'
      ctx.lineWidth = Math.max(1, Math.round(dprScale))
      ctx.beginPath()
      ctx.moveTo(0, topPanelHeight)
      ctx.lineTo(canvas.width, topPanelHeight)
      ctx.stroke()
    }

    // B. Draw High-Res Cropped Section in the middle
    ctx.drawImage(
      mainImg,
      cropX,
      cropY,
      cropW,
      cropH,
      0,
      topPanelHeight,
      finalW,
      finalH
    )

    // C. Draw Footer Metadata with dedicated white background & top baseline
    if (bottomPanelHeight > 0) {
      const footerStartY = topPanelHeight + finalH

      // Solid White background for footer
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, footerStartY, canvas.width, bottomPanelHeight)

      // Subtle top divider line above footer
      ctx.strokeStyle = '#e5e7eb'
      ctx.lineWidth = Math.max(1, Math.round(dprScale))
      ctx.beginPath()
      ctx.moveTo(0, footerStartY)
      ctx.lineTo(canvas.width, footerStartY)
      ctx.stroke()

      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'

      // Clip URL / domain line
      const websiteText = options?.websiteStr || (options?.sourceUrl ? options.sourceUrl.replace(/^https?:\/\//, '') : 'samacharayogi.in')
      ctx.font = `bold ${fontSize1}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
      ctx.fillStyle = '#1e293b' // slate-800
      ctx.fillText(websiteText, canvas.width / 2, footerStartY + footerPaddingTop)

      // Date, Page Number, and Section details line
      const dateText = options?.dateStr || ''
      const pageText = options?.pageStr || ''
      let metaText = ''
      if (dateText && pageText) {
        metaText = `${dateText} • ${pageText}`
      } else {
        metaText = dateText || pageText
      }

      if (metaText) {
        ctx.font = `500 ${fontSize2}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
        ctx.fillStyle = '#64748b' // slate-500
        ctx.fillText(metaText, canvas.width / 2, footerStartY + footerPaddingTop + fontSize1 + lineGap)
      }
    }

    const quality = options?.quality || 0.95
    return canvas.toDataURL('image/jpeg', quality)
  } catch (err) {
    console.error('cropImageSection failed:', err)
    throw err
  }
}
