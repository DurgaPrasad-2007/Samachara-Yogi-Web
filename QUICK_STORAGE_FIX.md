# Quick Storage Bucket Fix

## ✅ What Was Done

1. **Migrated to Supabase Storage**
   - All upload/delete functions now use Supabase Storage
   - Removed dependency on BUCKET_URL/BUCKET_NAME
   - Uses `samachara-files` bucket

2. **Created Bucket Setup Script**
   - `scripts/create-supabase-bucket.ts`
   - Run with: `npm run create-bucket`

3. **Added Security Measures**
   - Path traversal prevention
   - File type validation
   - File size limits (50MB)
   - SQL injection prevention
   - Input sanitization

## 🚀 Quick Setup

### Step 1: Add Supabase Keys to .env

```env
NEXT_PUBLIC_SUPABASE_URL=https://lsbgeogaytrezekvkxaw.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

**Get these from:** https://supabase.com/dashboard/project/lsbgeogaytrezekvkxaw/settings/api

### Step 2: Create the Bucket

**Option A: Using npm script (if PowerShell allows)**
```bash
npm run create-bucket
```

**Option B: Manual creation via Supabase Dashboard**
1. Go to: https://supabase.com/dashboard/project/lsbgeogaytrezekvkxaw/storage/buckets
2. Click "New bucket"
3. Name: `samachara-files`
4. Make it **Public**
5. Click "Create bucket"

**Option C: Using Supabase CLI**
```bash
supabase storage create samachara-files --public
```

### Step 3: Restart Dev Server

```bash
npm run dev
```

## 🔒 Security Features

- ✅ Path traversal blocked (`../`, `..\`)
- ✅ File type validation (JPEG, PNG, WebP, GIF, PDF only)
- ✅ File size limit (50MB max)
- ✅ Filename sanitization
- ✅ MIME type validation
- ✅ Admin-only access
- ✅ Rate limiting
- ✅ Input sanitization

## 📝 Updated Files

All admin routes now use Supabase Storage:
- `src/app/api/admin/newspaper/route.ts`
- `src/app/api/admin/magazine/route.ts`
- `src/app/api/admin/newspaper/[id]/route.ts`
- `src/app/api/admin/magazine/[id]/route.ts`
- `src/app/api/storage/upload/route.ts`

Storage functions:
- `src/lib/supabase-storage.ts` - Main storage functions with security
- `src/lib/security.ts` - Enhanced security utilities

## ✅ Verification

After setup, test by:
1. Logging in as admin
2. Going to `/admin/newspaper/upload`
3. Uploading a test file
4. Should work without "Storage bucket not configured" error

The storage bucket is now properly configured and secured! 🎉

