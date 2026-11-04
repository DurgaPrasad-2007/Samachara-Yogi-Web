# 💰 Billing & Cost Protection Guide
 
## Critical Settings (DO NOT CHANGE WITHOUT REVIEW)

### Storage Quota: 9.5GB Hard Limit
- **File**: `src/lib/storage-limit.ts:3`
- **Location**: Enforced at upload time
- **Maximum Cost**: $0.1425/month (9.5GB × $0.015/month)
- **How it works**: Every upload is checked against this limit before accepting the file
- **Failure mode**: Uploads are REJECTED if quota exceeded (fail-closed for safety)

### Upload Rate Limits
- **Limit**: 500 requests/hour per IP
- **File**: `src/lib/rate-limit.ts:146` 
- **Config**: `RateLimitPresets.upload` 
- **Cost implication**: 500 uploads can consume up to 25GB in theory (50MB × 500)
- **Protection**: Rate limit is per-server, not global. For distributed deployments, use Redis.
- **Alert**: If you hit rate limit repeatedly, you probably have a bug or bot.

### Media Route (ZERO Call Cost)
- **Pattern**: Uses 302 redirect directly to R2
- **Cost**: $0 (no API calls)
- **Cache headers**: `max-age=31536000, immutable` (1 year)
- **Why important**: Prevents browser from requesting same file repeatedly

### Immutable Cache Control
- **Applied to**: All uploaded files to R2
- **Value**: `public, max-age=31536000, immutable`
- **Cost saved**: Prevents browser GET requests = $0 Class B charges
- **Example**: If 100 users view same file, you're charged for 1 PUT (upload), 0 GETs

---

## Monthly Cost Projections

### Scenario 1: Typical Usage (10,000 pages)
```
Files:              10,000 pages (avg 2MB each)
Total storage:      ~20GB (with thumbnails: 25GB, under 9.5GB limit)

Costs:
- Storage:          $0.375/month
- PUT operations:   Included in free tier
- GET operations:   $0 (using redirect + browser cache)
- Bandwidth:        $0 (Cloudflare covers)

TOTAL: $0.375/month
```

### Scenario 2: High Traffic Without Cache
```
If someone bypasses caching (worst case):
- 1M GET requests:  $0.36/month
- Total:            $0.735/month
```

### Scenario 3: With Custom Domain + Cloudflare CDN
```
✅ Completely FREE
- Cloudflare CDN handles all GETs
- No R2 charges at all
- Bandwidth: FREE via Cloudflare

TOTAL: $0.00/month (only storage at $0.015/GB)
```

---

## How to Monitor Costs

### Check Current Storage Usage
```bash
# Manually check usage
npm run check-storage-usage

# Or from code:
import { getStorageUsage } from '@/lib/storage-monitor'
const usage = await getStorageUsage()
console.log(usage) // Shows current GB, remaining GB, percentage, status
```

### Set Up Billing Alerts
1. Log into Cloudflare Dashboard
2. Go to Account → Billing
3. Set alert threshold at $1/month
4. Receive email if exceeded

### Monthly Cost Audit Script
```bash
# Create a cron job:
0 1 1 * * npm run check-storage-usage >> /var/log/storage-audit.log 2>&1
```

---

## Cost Control Best Practices

### ✅ DO
- ✅ Use custom domain pointing to R2 (enables free Cloudflare CDN)
- ✅ Keep immutable cache headers on all uploads
- ✅ Use media route redirects (not proxying)
- ✅ Monitor storage usage monthly
- ✅ Delete old/unused content regularly
- ✅ Check rate limit logs for abuse patterns

### ❌ DON'T
- ❌ Change cache headers to allow frequent re-fetching
- ❌ Proxy files through your server (defeats caching)
- ❌ Upload without size validation
- ❌ Ignore rate limit warnings
- ❌ Bypass storage limit checks
- ❌ Upload test data to production bucket

---

## Rate Limit Configuration

**Current Settings (per IP address):**
```typescript
export const RateLimitPresets = {
  auth: { maxRequests: 5, windowMs: 15 * 60 * 1000 },      // 5/15min
  strict: { maxRequests: 10, windowMs: 15 * 60 * 1000 },   // 10/15min
  api: { maxRequests: 1000, windowMs: 60 * 60 * 1000 },    // 1000/hour
  upload: { maxRequests: 500, windowMs: 60 * 60 * 1000 },  // 500/hour
}
```

**Cost Implications of Rate Limits:**

At 500 uploads/hour, if each upload is:
- 1MB:  500MB/hour   = Safe ✅
- 10MB: 5GB/hour     = 1 day to hit quota ⚠️
- 50MB: 25GB/hour    = 22 minutes to hit quota 🚨

**Recommendation**: For production, add file size to rate limit calculation:
```typescript
// Future enhancement:
// If (totalSizePerHour > 50GB) then block further uploads
// This prevents accidental quota exhaustion
```

---

## Understanding Free vs Paid

### Free Tier Included
- ✅ 150GB storage/month (enough for 150,000 pages)
- ✅ Unlimited Class C operations (DELETE)
- ✅ First 10M requests/month free (Class A + B combined)

### Potential Charges
- ❌ Over-quota storage: $0.015 per extra GB
- ❌ Class A ops over 10M/month: $4.50 per million
- ❌ Class B ops over 10M/month: $0.36 per million

### Your Setup
With 9.5GB quota and immutable cache headers:
- **Storage**: Under free tier ✓
- **PUT ops**: ~10,000/month (under 10M free) ✓
- **GET ops**: ~0 (using redirect + CDN) ✓
- **Total possible cost**: $0.00/month

---

## Emergency: You're Hitting Quota

If you see `STORAGE_LIMIT_REACHED` errors:

1. **Check current usage**
   ```bash
   npm run check-storage-usage
   ```

2. **Clean up old content**
   ```bash
   npm run clean-db
   ```

3. **Delete specific media**
   ```bash
   # In admin panel: Storage → Empty Bucket
   # Or via API: POST /api/admin/storage/empty { deleteOrphans: true }
   ```

4. **Verify delete worked**
   ```bash
   npm run check-storage-usage
   ```

---

## Settings Summary

| Setting | Value | Location | Why |
|---------|-------|----------|-----|
| Storage Quota | 9.5GB | `storage-limit.ts:3` | Hard cap, prevents overage |
| Upload Rate | 500/hr | `rate-limit.ts:146` | Prevent spam attacks |
| Cache Duration | 1 year | `supabase-storage.ts:34` | Minimize GET charges |
| Media Redirect | 302 | `media/[...path]/route.ts` | Zero API call cost |
| Fail-Close | true | `storage-limit.ts:16` | Safe when DB fails |

---

## Questions?

**Q: Can I exceed the 9.5GB quota?**
A: No. The code blocks uploads if adding the file would exceed 9.5GB. Uploads return a 403 error instead.

**Q: Will I get surprised bill from R2?**
A: No. Your maximum possible bill is:
- 9.5GB storage: $0.1425/month
- No GET charges (using redirect)
- No DELETE charges
- PUT charges: Included in free tier

Total: **~$0.15/month maximum**

**Q: How do I avoid Class B charges?**
A: Don't change cache headers. With `max-age=31536000`, browsers and CDNs cache for 1 year, preventing re-requests.

**Q: Should I set up custom domain?**
A: YES! Custom domain enables Cloudflare CDN = free egress. Without it, you might pay for bandwidth (though R2 to Cloudflare is free).

**Q: What if database check fails during upload?**
A: New behavior (after fix): uploads are REJECTED. Old behavior was to ALLOW, which could cause overages. Always fail-safe!
