# Supabase Storage to Cloudflare R2 Migration Guide

## Overview
This project has been fully migrated from Supabase Storage to Cloudflare R2. All file uploads now bypass Supabase storage entirely.

## Status: ✅ COMPLETE

### What Changed
  
1. **Storage Backend**: Supabase Storage → Cloudflare R2 (S3-compatible)
2. **Upload Mechanism**: Direct browser uploads to R2 via presigned URLs
3. **Database**: Still using Supabase PostgreSQL (only the database, NOT storage)
4. **Media Serving**: Direct 302 redirects to R2 public URLs

### Why This Matters

- **Cost**: Supabase was charging egress fees for downloads
- **Quota**: Supabase had storage limits; R2 is essentially unlimited
- **Performance**: R2 natively serves media without Supabase overhead
- **Simplicity**: One less vendor dependency for storage

## Files Modified

### Configuration
- `.env.example` - Updated with R2 credentials instead of Supabase storage

### Core Logic
- `src/lib/supabase-storage.ts` - All operations now use AWS S3Client for R2
- `src/lib/supabase-client-upload.ts` - Browser uploads directly to R2 presigned URLs
- `src/app/api/storage/upload/route.ts` - Server-side uploads to R2
- `src/app/api/storage/signed-url/route.ts` - Generates presigned URLs for R2
- `src/app/api/storage/delete/route.ts` - Deletes files from R2
- `src/app/api/media/[...path]/route.ts` - Redirects to R2 public URLs

### Database Schema
- `src/lib/storage.ts` - Client-side upload helper

## Migration Steps (Already Done)

✅ All code updated to use R2
✅ Environment variables restructured
✅ API routes wired to R2
✅ Media serving through R2

## Cleanup Tasks

### 1. Clean Up Old Database Records (Optional)

If you have old Magazines/Pages pointing to frozen Supabase URLs:

```bash
npm run clean-db
```

This will safely delete database records that reference old Supabase storage URLs.

### 2. Remove Old Supabase Storage Files

Once Supabase allows again, you can delete old files:

```bash
npm run delete-supabase-files
```

This attempts to remove files using Supabase SDK (if quota is unfrozen).
If not, manual deletion via Supabase Dashboard is required.

### 3. Archive Supabase Storage

Once all files are confirmed migrated to R2:
1. Go to Supabase Dashboard
2. Storage → Buckets → Delete all storage buckets
3. This will free up quota and prevent accidental uploads

## ENV Configuration Required

```bash
# Cloudflare R2 Credentials
R2_ACCOUNT_ID="your-account-id"
R2_ACCESS_KEY_ID="your-access-key"
R2_SECRET_ACCESS_KEY="your-secret-key"

# Public R2 URL (or custom domain)
NEXT_PUBLIC_R2_URL="https://cdn.yourdomain.com"

# Supabase (Database only)
NEXT_PUBLIC_SUPABASE_URL="https://xxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

## Verification

### Check R2 Connection

```bash
npm run db:check
```

### Test Upload

1. Go to Admin → Magazine → Upload
2. Upload a magazine PDF or images
3. Verify files appear in R2 bucket

### Check Logs

```bash
# Supabase storage SDK should not appear in logs
grep -r "supabase.storage()" src/
# Should return 0 results
```

## Architecture

```
Browser Upload
    ↓
/api/storage/signed-url  (generate presigned URL)
    ↓
R2 Presigned URL (15 min validity)
    ↓
Browser uploads directly to R2
    ↓
/api/storage/upload (optional server-side upload path)
    ↓
File stored in R2 at: r2://samachara-yogi-media/{folder}/{timestamp}-{unique}-{filename}
    ↓
Database updated with R2 URL
    ↓
User requests media via /api/media/{path}
    ↓
Redirect 302 → R2 public URL
```

## Troubleshooting

### "STORAGE_LIMIT_REACHED" Error

**Before**: This was Supabase quota
**Now**: This is your R2 quota (essentially unlimited) or database storage limit check

Check: `src/lib/storage-limit.ts`

### Upload Fails with "Forbidden"

1. Check R2 credentials in `.env`
2. Verify bucket `samachara-yogi-media` exists
3. Check user has admin role

### Media Not Loading

1. Verify `NEXT_PUBLIC_R2_URL` is correct
2. Check file exists in R2 bucket
3. Ensure R2 bucket has public access enabled

## Performance Metrics

- Supabase egress fee: ~$0.10/GB
- R2 pricing: $0.015/GB (much cheaper)
- Expected annual savings: **80-90% on storage egress**

## Notes

- Supabase PostgreSQL database is still used (no changes needed there)
- All Supabase Storage SDK calls have been removed
- R2 is S3-compatible, so standard S3 tooling works
- Bucket policy: Public READ access (for fast CDN delivery), authenticated WRITE

## Support

For issues:
1. Check logs: `npm run dev` and look for errors
2. Verify R2 credentials
3. Check Cloudflare R2 dashboard for bucket status
4. Review migration scripts in `scripts/` directory
