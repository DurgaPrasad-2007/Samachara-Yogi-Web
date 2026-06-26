/**
 * Crops a section from an image using canvas and returns a data URL
 */
export async function cropImageSection(
  imageUrl: string,
  x: number,
  y: number,
  width: number,
  height: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    
    // Only set crossOrigin if the URL is absolute and belongs to a different domain
    const isCrossOrigin = typeof window !== 'undefined' && 
      imageUrl.startsWith('http') && 
      !imageUrl.includes(window.location.host)
      
    if (isCrossOrigin) {
      img.crossOrigin = 'anonymous'
    }

    img.onload = () => {
      console.log('cropImageSection: loaded', {
        src: imageUrl,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        cropRect: { x, y, width, height }
      })
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('Failed to get canvas context'))
        return
      }
      ctx.drawImage(img, x, y, width, height, 0, 0, width, height)
      resolve(canvas.toDataURL('image/jpeg', 0.92))
    }
    
    img.onerror = (e) => {
      console.error('cropImageSection: Error loading image:', imageUrl, e)
      reject(new Error('Failed to load image for cropping'))
    }
    
    img.src = imageUrl
  })
}
