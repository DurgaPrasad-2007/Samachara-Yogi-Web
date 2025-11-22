# Storage Bucket Setup & Security Guide

## ✅ What Was Fixed

### 1. **Supabase Storage Integration**
- ✅ Migrated from R2/S3 to Supabase Storage
- ✅ Created bucket creation script
- ✅ Updated all upload/delete functions to use Supabase
- ✅ Added comprehensive security measures

### 2. **Security Hardening**
- ✅ Path traversal prevention
- ✅ SQL injection prevention
- ✅ File type validation
- ✅ File size limits (50MB max)
- ✅ Filename sanitization
- ✅ MIME type validation
- ✅ Batch operation limits

## 🚀 Setup Instructions

### Step 1: Create the Storage Bucket

Run this command to create the Supabase storage bucket:

```bash
npm run create-bucket
```

This will:
- Create a bucket named `samachara-files`
- Set it to public read (for serving files)
- Configure 50MB max file size
- Allow only safe file types (JPEG, PNG, WebP, GIF, PDF)

### Step 2: Configure Environment Variables

Add these to your `.env` file:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://lsbgeogaytrezekvkxaw.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

**Where to find these:**
1. Go to: https://supabase.com/dashboard/project/lsbgeogaytrezekvkxaw
2. Click: **Settings** → **API**
3. Copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (⚠️ Keep this secret!)

### Step 3: Verify Setup

1. **Run the bucket creation script:**
   ```bash
   npm run create-bucket
   ```

2. **Test file upload** in the admin panel

3. **Check Supabase Dashboard** → **Storage** → You should see `samachara-files` bucket

## 🔒 Security Features Implemented

### File Upload Security
- ✅ **File Type Validation**: Only JPEG, PNG, WebP, GIF, PDF allowed
- ✅ **File Size Limits**: Maximum 50MB per file
- ✅ **Filename Sanitization**: Removes dangerous characters, prevents path traversal
- ✅ **MIME Type Validation**: Validates actual file type, not just extension
- ✅ **Unique File Names**: Timestamp + random suffix prevents collisions

### Path Security
- ✅ **Path Traversal Prevention**: Blocks `../`, `..\`, absolute paths
- ✅ **Directory Traversal Protection**: Sanitizes all file paths
- ✅ **Safe Character Set**: Only allows alphanumeric, dots, hyphens, underscores

### SQL Injection Prevention
- ✅ **Input Sanitization**: Removes SQL injection patterns
- ✅ **Parameterized Queries**: All database queries use Prisma (parameterized)
- ✅ **Input Validation**: Zod schemas validate all inputs

### Access Control
- ✅ **Authentication Required**: All upload/delete operations require login
- ✅ **Admin Only**: Only ADMIN/SUPER_ADMIN can upload/delete files
- ✅ **Rate Limiting**: Prevents abuse with rate limits

### Batch Operations
- ✅ **Batch Size Limits**: Maximum 100 files per batch delete
- ✅ **Error Handling**: Individual file failures don't break entire batch
- ✅ **Validation**: All paths validated before batch operations

## 📋 Updated Files

### Storage Functions
- `src/lib/supabase-storage.ts` - Main Supabase storage functions with security
- `src/lib/security.ts` - Enhanced security utilities

### API Routes (Updated to use Supabase)
- `src/app/api/storage/upload/route.ts` - File upload endpoint
- `src/app/api/admin/newspaper/route.ts` - Newspaper upload
- `src/app/api/admin/magazine/route.ts` - Magazine upload
- `src/app/api/admin/newspaper/[id]/route.ts` - Newspaper update/delete
- `src/app/api/admin/magazine/[id]/route.ts` - Magazine update/delete

### Scripts
- `scripts/create-supabase-bucket.ts` - Bucket creation script

## 🛡️ Security Best Practices Applied

1. **Input Validation**: All user inputs validated with Zod
2. **Output Encoding**: All outputs properly encoded
3. **File Validation**: Multiple layers of file validation
4. **Path Sanitization**: All file paths sanitized
5. **Error Handling**: Errors don't expose sensitive information
6. **Rate Limiting**: Prevents abuse and DoS attacks
7. **Authentication**: All operations require valid authentication
8. **Authorization**: Role-based access control (RBAC)

## 🐛 Troubleshooting

### Issue: "Storage bucket not configured"
**Solution**: 
1. Run `npm run create-bucket`
2. Check your `.env` file has all Supabase keys
3. Restart your dev server

### Issue: "Supabase service key not configured"
**Solution**: Add `SUPABASE_SERVICE_ROLE_KEY` to your `.env` file

### Issue: "Invalid file type" error
**Solution**: Only JPEG, PNG, WebP, GIF, and PDF files are allowed

### Issue: "File size exceeds maximum limit"
**Solution**: Maximum file size is 50MB. Compress or resize your files.

## 🔐 Security Checklist

- ✅ All file uploads validated
- ✅ Path traversal prevented
- ✅ SQL injection prevented
- ✅ XSS protection in place
- ✅ File type validation
- ✅ File size limits
- ✅ Authentication required
- ✅ Admin-only access
- ✅ Rate limiting enabled
- ✅ Error messages don't leak info
- ✅ Input sanitization
- ✅ Output encoding

Your codebase is now secure against common attacks! 🛡️

