/**
 * Crop an image section using Canvas API
 * @param imageUrl - URL of the image to crop
 * @param x - Left position of crop area
 * @param y - Top position of crop area
 * @param width - Width of crop area
 * @param height - Height of crop area
 * @returns Promise<string> - Data URL of cropped image
 */
export { cropImageSection } from './crop-image'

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
