// DEPRECATED: Use 'samachara-yogi-media' R2 bucket instead
// These functions always return the R2 bucket name for backward compatibility

export const DEFAULT_PAGES_BUCKET = 'samachara-yogi-media'
export const DEFAULT_CROPPED_BUCKET = 'samachara-yogi-media'

export function getSupabasePagesBucket(): string {
  return 'samachara-yogi-media' // Always use R2
}

export function getSupabaseCroppedBucket(): string {
  return 'samachara-yogi-media' // Always use R2
}

