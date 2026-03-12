/**
 * Crop an image section using Canvas API
 * @param imageUrl - URL of the image to crop
 * @param x - Left position of crop area
 * @param y - Top position of crop area
 * @param width - Width of crop area
 * @param height - Height of crop area
 * @returns Promise<string> - Data URL of cropped image
 */
export async function cropImageSection(
    imageUrl: string,
    x: number,
    y: number,
    width: number,
    height: number
): Promise<string> {
    return new Promise((resolve) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'

        img.onload = () => {
            const canvas = document.createElement('canvas')
            canvas.width = width
            canvas.height = height

            const ctx = canvas.getContext('2d')
            if (ctx) {
                ctx.drawImage(img, x, y, width, height, 0, 0, width, height)
                const dataUrl = canvas.toDataURL('image/jpeg', 0.95)
                resolve(dataUrl)
            } else {
                // Fallback if canvas context unavailable
                resolve(imageUrl)
            }
        }

        img.onerror = () => {
            // Fallback if image fails to load
            resolve(imageUrl)
        }

        img.src = imageUrl
    })
}

/**
 * Download a cropped image section
 * @param imageDataUrl - Data URL of the image
 * @param filename - Name for the downloaded file
 */
export function downloadCroppedImage(imageDataUrl: string, filename: string): void {
    const link = document.createElement('a')
    link.href = imageDataUrl
    link.download = filename.endsWith('.jpg') ? filename : `${filename}.jpg`
    link.click()
}

/**
 * Generate a share URL for a cropped section
 * @param issueId - ID of the magazine/newspaper issue
 * @param type - Type of issue: 'magazine' or 'epaper'
 * @param sectionId - ID of the cropped section
 * @returns Share URL
 */
export function generateShareUrl(issueId: string, type: 'magazine' | 'epaper', sectionId: string): string {
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
    return `${baseUrl}/${type}/${issueId}?clip=${sectionId}`
}
