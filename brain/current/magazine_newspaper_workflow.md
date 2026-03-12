# Magazine and Newspaper Workflows

## 1. Database and Storage Architecture
The workflows manage periodicals through PostgreSQL (via Prisma ORM) and Supabase Storage.
- **Relational Models**:
  - `MagazineIssue` and `NewspaperIssue` store issue metadata such as `title`, `date/month`, `language`, and status.
  - `Page` stores individual pages linked via `magazineIssueId` or `newspaperIssueId`.
  - Key `Page` fields include `pageNumber`, `imageUrl`, `thumbnailUrl`, `pdfUrl`, `bucketKey`, and optional `width/height`.
- **Storage Buckets**: Supabase Storage uses:
  - `newspaper-pages` for PDFs and page images
  - `cropped-sections` for clipped articles
- **Storage Paths**: Files are stored with edition/date prefixes:
  - `editionKey/publishDate/edition.pdf`
  - `editionKey/publishDate/page-<n>.jpg`

## 2. Content Upload Workflow
The backend panels (`/admin/magazine/upload` and `/admin/newspaper/upload`) are designed to overcome typical serverless constraints.
1. **Direct Supabase Uploads**: Files are uploaded from the browser using the Supabase client to avoid size limits.
2. **PDF → Images (Main Repo Strategy)**: PDF uploads are converted to high-quality JPEGs using `pdfjs-dist`, then each page image is uploaded to `newspaper-pages`.
3. **Metadata Transmission**: The frontend sends the uploaded page metadata to `/api/admin/magazine` or `/api/admin/newspaper`, which creates DB records.
4. **Covers**:
   - Newspapers treat page 1 as the cover.
   - Magazines optionally upload a separate `featuredImage`.

## 3. Reader Experience Lifecycle
Users interact with endpoints `/magazine/[id]` and `/epaper/[id]` driven horizontally by a shared architecture.
1. **Standardized Viewing Container (`PaperViewer.tsx`)**:
   Provides an intelligent reader wrapper mapped separately inside `EpaperViewer.tsx` and `MagazineViewer.tsx`.
2. **Feature Matrix**:
   - **Multi-Format Output**: Accommodates raw images with internal reactive zoom/pan functions alongside dense PDF renders utilizing native browser `<iframe src="...pdf" />` encapsulation. 
   - **Intelligent Navigation**: Includes visual sidebar arrays on desktop and modal drawers on mobile presenting interactive page thumbnails (`thumbnailUrl`). Contains hotkeys for horizontal scrolling navigation limits.
   - **Rich Utilities**: Controls feature isolated page downloads, native social/clipboard sharing APIs with mapped URLs carrying URL query arguments (`?page=n`), zooming, and standard fullscreen execution logic.

## 4. Main Repo Alignment (`samacharayogi-main`)
The current workflow now mirrors the main repo strategy:
- Client-side PDF rendering to images
- `newspaper-pages` + `cropped-sections` buckets
- Image-first reader experience with optional PDF links
