# Production Readiness Checklist

## ✅ Completed Tasks

### Security Hardening
- [x] Removed all temporary test/debug scripts (7 scripts deleted)
- [x] Removed debug console.log statements from production code paths
  - Cleaned up `src/lib/supabase-client-upload.ts`
  - Updated `src/app/api/storage/upload/route.ts` to use proper logger
  - Removed debug logging from `src/app/api/storage/signed-url/route.ts`
- [x] Security headers implemented in middleware
  - X-Frame-Options, X-Content-Type-Options, X-XSS-Protection
  - CSP with immutable cache-control for assets
  - HSTS enabled in production
  - Permissions-Policy configured
- [x] Input validation and sanitization on all user-facing routes
- [x] Authentication & authorization on all admin endpoints (401/403 proper responses)
- [x] Rate limiting enforced on upload and media routes
- [x] No hardcoded credentials detected
- [x] CORS policy configured for R2 CDN integration

### Code Cleanup
- [x] Removed test scripts:
  - `scripts/test-admin-functionality.ts`
  - `scripts/test-all-apis.ts`
  - `scripts/test-search-api.ts`
  - `scripts/check-upload-status.ts`
- [x] Removed old Supabase Storage scripts:
  - `scripts/create-supabase-bucket.ts`
  - `scripts/wipe-supabase-storage.ts`
- [x] Removed temporary debug files:
  - `scripts/convert-pdfs-to-images.js`
  - `scripts/_test-newspaper-insert.ts`
  - `scripts/_audit-epaper.ts`
- [x] Cleaned up npm scripts (removed references to deleted files)
- [x] Updated `.env.example` with R2 configuration

### Storage Migration
- [x] All file uploads route to Cloudflare R2
- [x] Image optimization pipeline integrated
- [x] Thumbnail generation on upload
- [x] Cache-control headers set to immutable (1 year)
- [x] Supabase database still used for data (no changes needed)

## 🚀 Pre-Deployment Checklist

### 🚨 CRITICAL: Cloudflare CDN Setup (MANDATORY)
**DO NOT GO TO PRODUCTION WITHOUT THIS**

Without custom domain setup, you WILL get Class B charges up to $36,000+/month if your site goes viral.

With custom domain setup, Class B operations are served from Cloudflare's free cache (ZERO COST).

**Required before launch:**
1. ✅ R2 bucket created: `samachara-yogi-media`
2. ✅ R2 API credentials generated
3. ✅ **Custom domain configured** (e.g., `media.yourdomain.com`)
   - Go to Cloudflare Dashboard → R2 → Buckets → samachara-yogi-media → Settings → Custom Domain
   - Add CNAME in DNS (proxied through Cloudflare)
4. ✅ **`NEXT_PUBLIC_R2_URL` set to custom domain** (not R2 direct URL)

**See**: `CLOUDFLARE_CDN_SETUP.md` for complete step-by-step guide.

### Environment Setup
- [ ] Set valid `R2_ACCOUNT_ID` in production .env
- [ ] Set valid `R2_ACCESS_KEY_ID` in production .env
- [ ] Set valid `R2_SECRET_ACCESS_KEY` in production .env
- [ ] Set valid `NEXT_PUBLIC_R2_URL` (public CDN URL)
- [ ] Ensure database credentials are correct
- [ ] Configure JWT secrets (`JWT_SECRET`, `JWT_REFRESH_SECRET`)

### Cloudflare R2 Custom Domain Setup (CRITICAL for free CDN)
To avoid Class B operation charges and enable free caching:

1. **Create R2 bucket named**: `samachara-yogi-media`
2. **Generate R2 API token** with permissions: `Admin` (or at minimum: read + write)
3. **Set up custom domain** in Cloudflare Dashboard:
   - Go to R2 > Buckets > samachara-yogi-media > Settings
   - Add custom domain: `media.your-domain.com` (or similar)
   - Enables free Cloudflare CDN caching (no Class B charges)
4. **Update `NEXT_PUBLIC_R2_URL`** to your custom domain

### API Routes Deployed
- ✅ `/api/storage/upload` - Server-side upload to R2
- ✅ `/api/storage/delete` - Admin delete from R2
- ✅ `/api/storage/signed-url` - Presigned URL generation (optional)
- ✅ `/api/media/[...path]` - Public media redirect with rate limiting

### Database/Supabase
- [ ] PostgreSQL database configured and running
- [ ] Prisma migrations applied
- [ ] Database backups configured
- [ ] Service role key stored safely (server-side only)

### Testing Before Production
```bash
# Build and test locally
npm run build

# Start production server
npm start

# Test upload (admin only)
curl -X POST http://localhost:3000/api/storage/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@test-image.jpg" \
  -F "folder=pages"

# Test media serving
curl http://localhost:3000/api/media/pages/your-file-key
```

### Production Build
```bash
# Build Next.js
npm run build

# Deploy (Vercel, Docker, etc.)
npm start
```

## 📋 Optional: Legacy Migration Scripts

If you need to migrate remaining data from old storage:
- `npm run migrate-to-r2` - Migrate files from Supabase to R2
- `npm run clean-db` - Clean up orphaned database records
- `npm run delete-supabase-files` - Delete files from Supabase

## 🔐 Security Best Practices

1. **Never commit `.env`** - Use environment variables only
2. **R2 credentials** should be read-only keys in production (rotate regularly)
3. **Rate limiting** is enabled on upload and media endpoints
4. **Admin endpoints** require valid JWT token with ADMIN/SUPER_ADMIN role
5. **Path traversal protection** on all file operations
6. **Content-Security-Policy** headers prevent XSS attacks
7. **Image optimization** removes metadata before uploading

## 📊 Storage Quota

- **Hard limit**: 9.5GB
- **Enforced at**: Upload time (prevents overage charges)
- **Error response**: `STORAGE_LIMIT_REACHED` (HTTP 403)

## 🆘 Troubleshooting

### Uploads failing with 403 "STORAGE_LIMIT_REACHED"
- Check storage quota in R2 dashboard
- Run `clean-db` to remove orphaned records
- Verify file size limits (50MB max per file)

### Images not displaying
- Verify `NEXT_PUBLIC_R2_URL` is accessible
- Check R2 bucket is public (if using signed URLs, verify token)
- Ensure custom domain CNAME is correct in Cloudflare

### Rate limit errors (429)
- Check if legitimate traffic spike or potential attack
- Review rate limit settings in `/src/lib/rate-limit.ts`
- Adjust `RateLimitPresets` if needed

### Database connection issues
- Verify `DATABASE_URL` in production environment
- Check database server is accessible from deployment platform
- Run migrations: `npm run db:push`

## 📝 Notes

- All console logging in production code is now controlled via `NODE_ENV` check
- Test scripts have been removed; use `pre-deploy` script for pre-deployment validation
- Migration scripts are archived for future reference but shouldn't be needed
- Supabase is used for authentication and database only (no storage)
