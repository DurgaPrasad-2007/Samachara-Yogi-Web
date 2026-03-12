export const DEFAULT_PAGES_BUCKET = 'newspaper-pages'
export const DEFAULT_CROPPED_BUCKET = 'cropped-sections'

export function getSupabasePagesBucket(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PAGES_BUCKET ||
    process.env.SUPABASE_PAGES_BUCKET ||
    DEFAULT_PAGES_BUCKET
  )
}

export function getSupabaseCroppedBucket(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_CROPPED_BUCKET ||
    process.env.SUPABASE_CROPPED_BUCKET ||
    DEFAULT_CROPPED_BUCKET
  )
}
