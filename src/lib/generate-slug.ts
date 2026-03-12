/**
 * Generates a random, URL-safe slug for shareable links
 */
export function generateSlug(): string {
  const characters = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let slug = ''
  for (let i = 0; i < 12; i++) {
    slug += characters.charAt(Math.floor(Math.random() * characters.length))
  }
  return slug
}

/**
 * Generates a slug from a given string (for admin-created sections)
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .slice(0, 50) // Limit length
}
