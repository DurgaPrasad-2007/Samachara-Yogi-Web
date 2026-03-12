# E-paper end-to-end flow (admin upload → landing page)

## 1) Admin upload UI
- **Upload entry point:** `src/app/admin/newspaper/upload/page.tsx`
  - Admin chooses date, title, edition, language, status.
  - Upload mode: PDF or Images.
  - First page is treated as the cover thumbnail.
  - Submits a background upload job via `useUploadQueue`.

## 2) Background upload queue (UX)
- **Queue + status UI:** `src/components/AdminUploadProvider.tsx`
  - Runs jobs in the background (progress, status, messages).
  - UI icon (top-right) shows active uploads and progress list.
  - Allows admin to continue working without blocking.

## 3) File preparation & upload
- **PDF → images:** `src/lib/pdf-to-images.ts`
- **Path mapping:** `src/lib/storage-paths.ts`
  - `buildEditionPdfPath` for the PDF.
  - `buildPageImagePath` for each page image.
- **Bucket selection:** `src/lib/supabase-buckets.ts`
  - `getSupabasePagesBucket()` determines the bucket name.
- **Client upload pipeline:** `src/lib/supabase-client-upload.ts`
  - Uses signed URLs (`/api/storage/signed-url`) for direct uploads.
  - Batch uploads with controlled concurrency.

## 4) Signed URL issuance
- **API endpoint:** `src/app/api/storage/signed-url/route.ts`
  - Authenticated-only (requires user session).
  - Validates bucket name and returns signed upload URLs.
  - Handles retry/backoff for token refresh in auth failures.

## 5) DB write & audit
- **API endpoint:** `src/app/api/admin/newspaper/route.ts`
  - Creates `newspaperIssue` and `page` rows in a transaction.
  - `page.createMany` inserts all pages in one DB round-trip.
  - Creates an `uploadBatch` record + `auditLog` entry.

## 6) Homepage data fetch
- **Homepage:** `src/app/page.tsx`
  - Language picked from cookie: `src/lib/get-language.ts`
  - Data queries: `src/lib/queries.ts`
    - `getTodaysNewspaper` (now supports language fallback).
    - `getRecentNewspapers` (language fallback if empty).
  - If no “today” issue is found, falls back to latest published issue.

## 7) Landing page rendering (thumbnail + view link)
- **Thumbnail selection:** `src/app/page.tsx`
  - Uses `getImageWithFallback` from `src/lib/image-utils.ts`.
  - First page from `pages[0]` is used as the cover preview.
  - If no page thumbnail, falls back to `/api/media/thumbnail`.
- **View link:** `src/app/page.tsx`
  - `href={`/epaper/${todaysEpaper.id}`}` routes to the issue reader.

## Quick checks when thumbnail/redirect is missing
1. **Language mismatch**: The landing page reads the `lang` cookie; if the upload is TELUGU but cookie is ENGLISH, the “today” query can return null (now fixed with fallback).
2. **Status**: Issue must be `PUBLISHED` (not DRAFT).
3. **Pages**: Ensure at least one page exists for the issue.
4. **Page URLs**: Each page has `imageUrl` and `thumbnailUrl` set by the upload flow.
5. **Date**: The issue date must match today for “Today’s E-paper”, otherwise the latest published issue is shown.

