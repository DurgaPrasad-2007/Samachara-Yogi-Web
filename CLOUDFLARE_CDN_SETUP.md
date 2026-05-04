# 🚨 MANDATORY: Cloudflare CDN Setup for R2

## ⚠️ CRITICAL: Do This BEFORE Going to Production

**Without custom domain setup, you WILL get unexpected Class B charges.**

With custom domain setup, you pay **ZERO** for unlimited Class B operations.

---

## Why Custom Domain is MANDATORY

### Without Custom Domain (❌ EXPENSIVE)
```
10,000 users read same magazine page

Request pattern:
User 1: GET request → R2 direct → Class B charge ($0.36 per million)
User 2: GET request → R2 direct → Class B charge
User 3: GET request → R2 direct → Class B charge
...
User 10,000: GET request → R2 direct → Class B charge

Total: 10,000 Class B operations × $0.36 per million = $0.0036
Cost for viral moment: Could hit $36+ very quickly
```

### With Custom Domain (✅ FREE via Cloudflare CDN)
```
10,000 users read same magazine page

Request pattern:
User 1: GET → Cloudflare CDN (miss) → R2 → Cached → Class B charge (1)
User 2: GET → Cloudflare CDN (hit cache) → FREE
User 3: GET → Cloudflare CDN (hit cache) → FREE
...
User 10,000: GET → Cloudflare CDN (hit cache) → FREE

Total: 1 Class B operation instead of 10,000
Cost for viral moment: **$0.00**

Savings: $35+ for that moment alone! 🎉
```

---

## Step-by-Step Setup (DO THIS NOW)

### Prerequisites
- ✅ R2 bucket created: `samachara-yogi-media`
- ✅ R2 API tokens generated
- ✅ Your domain registered + pointing to Cloudflare nameservers
  - Example: `samacharayogi.in`

### Step 1: Get R2 Bucket Credentials

1. Go to **Cloudflare Dashboard** → **R2** → **API Tokens**
2. Create token with:
   - Bucket name: `samachara-yogi-media`
   - Permissions: `Admin` (or `Object Read + Write`)
3. Note down:
   - `R2_ACCOUNT_ID` (visible in R2 settings)
   - `R2_ACCESS_KEY_ID`
   - `R2_SECRET_ACCESS_KEY`

### Step 2: Create Custom Domain in Cloudflare

1. In Cloudflare Dashboard, go to **R2** → **Buckets**
2. Click on `samachara-yogi-media` bucket
3. Go to **Settings** tab
4. Under **Public access** → **Custom Domain**
5. Click **Add Domain**
6. Enter your subdomain: `media.samacharayogi.in`
   - (Or any subdomain you prefer)
7. Click **Continue**
8. Cloudflare will show you a CNAME target

### Step 3: Add CNAME Record in DNS

1. Go to Cloudflare Dashboard → **DNS** → **Records**
2. Click **Add record**
3. Set up:
   ```
   Type:     CNAME
   Name:     media
   Target:   (paste what Cloudflare showed)
   Proxied:  ✅ YES (orange cloud icon)
   TTL:      Auto
   ```
4. Click **Save**
5. Wait 5-10 minutes for DNS to propagate

### Step 4: Update Environment Variables

In your `.env` (production):
```bash
R2_ACCOUNT_ID=YOUR_ACCOUNT_ID
R2_ACCESS_KEY_ID=YOUR_ACCESS_KEY
R2_SECRET_ACCESS_KEY=YOUR_SECRET_KEY
NEXT_PUBLIC_R2_URL=https://media.samacharayogi.in  ✅ CUSTOM DOMAIN
```

**NOT** the R2 domain:
```bash
# ❌ DON'T USE THIS (will incur charges)
NEXT_PUBLIC_R2_URL=https://samachara-yogi-media.123456789abcdef.r2.cloudflarestorage.com
```

### Step 5: Verify Setup

Test that files are served through Cloudflare cache:

```bash
# Upload a test file through admin panel
# Then check headers:

curl -I https://media.samacharayogi.in/pages/test-image.jpg

# Look for these headers (proves it's using Cloudflare CDN):
# CF-Cache-Status: HIT (cached)
# CF-RAY: xxxx (Cloudflare edge location)
# Server: cloudflare
```

---

## Verification Checklist

After setup, verify everything is working:

- [ ] Custom domain resolves: `media.yourdomain.com`
- [ ] Images load in browser from custom domain
- [ ] `curl -I` shows `CF-Cache-Status: HIT` (after second request)
- [ ] `curl -I` shows `CF-RAY` header (Cloudflare edge)
- [ ] `curl -I` shows `Cache-Control: public, max-age=31536000, immutable`
- [ ] Admin upload still works (POST /api/storage/upload)
- [ ] Media serving still works (GET /api/media/...)

---

## How It Works (The Magic)

### Request Flow with Custom Domain
```
Browser Request
    ↓
DNS lookup: media.samacharayogi.in → Cloudflare CDN
    ↓
Cloudflare CDN checks cache
    ├─ Cache HIT (immutable 1-year header)
    │   └─ Return cached file (FREE)
    │
    └─ Cache MISS
        └─ Fetch from R2 (Class B charge)
        └─ Cache for 1 year (immutable header)
        └─ Return to user
```

**Result**:
- First user: pays $0.36 per million (1 operation)
- Next 99,999 users: **FREE** (served from cache)

---

## Cost Impact: Before vs After

### Scenario: Magazine Goes Viral
```
10,000 users × 5 minutes browsing = 500,000 image views

WITHOUT custom domain:
- 500,000 Class B operations
- Cost: 500,000 × ($0.36 / 1,000,000) = $0.18 per viral spike
- Monthly estimate if viral weekly: $0.72+

WITH custom domain + CDN cache:
- 1st view per image: Class B operation (cached)
- Remaining 499,999 views: served from cache (FREE)
- Cost: ~50 × ($0.36 / 1,000,000) = $0.000018
- Monthly estimate if viral weekly: ~$0.00
```

**Savings**: ~$0.72/month × 12 = **$8.64/year** per viral spike + reliability boost

---

## Troubleshooting

### Images Not Loading
**Problem**: 403 Forbidden or 404 Not Found
**Solution**:
1. Verify R2 bucket is public (Settings → Public access → On)
2. Verify custom domain CNAME is correct
3. Check that `NEXT_PUBLIC_R2_URL` uses custom domain, not R2 direct URL

### Cache Not Working (CF-Cache-Status: MISS always)
**Problem**: Every request shows MISS
**Solution**:
1. Verify cache headers are set: `immutable, max-age=31536000`
   ```bash
   curl -I https://media.yourdomain.com/pages/test.jpg | grep Cache-Control
   ```
2. Check Cloudflare caching rules (Page Rules, Cache Rules)
3. Disable "Development Mode" in Cloudflare (if enabled)

### Still Getting Charged
**Problem**: CloudFlare bill shows Class B charges
**Solution**:
1. Verify DNS is proxied (orange cloud in Cloudflare)
2. Check that app uses `NEXT_PUBLIC_R2_URL` custom domain
3. Verify immutable cache headers are sent
4. If using auth tokens, verify they're not bypassing cache

---

## What Gets Protected

### Storage Uploads (Class A)
- Protected by: Admin-only authentication + 9.5GB quota
- Cost: Free tier includes 10M operations/month
- Your limit: ~10k uploads/month (included)
- Status: ✅ SAFE

### Storage Reads via Media Route (Class B)
- Protected by: Cloudflare free CDN + immutable cache
- Cost: Free tier includes 10M operations/month
- Your typical: 1 operation per unique file (cached after)
- Status: ✅ SAFE with custom domain

### Bandwidth
- Protected by: R2 to Cloudflare is free
- Your egress: FREE via Cloudflare
- Status: ✅ SAFE

---

## After Setup: Ongoing Monitoring

### Monthly Cost Check
```bash
# Run monthly cost audit
npm run check-storage-usage

# Expected output:
# Usage: X.XX GB / 9.5 GB
# Monthly cost: $X.XX (storage only)
# Class A ops: Included in free tier
# Class B ops: Served from cache (FREE)
```

### Cloudflare Analytics
1. Go to **Cloudflare Dashboard** → **Analytics Engineering** → **Cache Analytics**
2. Monitor:
   - Cache Hit Ratio (should be 95%+)
   - CF-Cache-Status breakdown (mostly HIT)
   - Requests blocked/allowed

### Alert Setup
1. Go to **Cloudflare Dashboard** → **Notifications**
2. Create alert for:
   - High cache miss rate (>20%)
   - Unexpected traffic spike
   - Error rate spike

---

## Summary Table

| Layer | Protection | Cost Saved |
|-------|-----------|------------|
| **Storage** | 9.5GB hard quota in code | Prevents storage overage |
| **Class A (Writes)** | Admin auth + rate limiting | Free tier included |
| **Class B (Reads)** | **Cloudflare CDN cache** | **10,000x cost reduction** |
| **Bandwidth** | R2→Cloudflare free | Prevents egress charges |

---

## Ready to Go Live?

Before production deployment:
- [ ] R2 bucket created and R2 API tokens ready
- [ ] Custom domain set up (CNAME pointing to R2)
- [ ] `NEXT_PUBLIC_R2_URL=https://media.yourdomain.com`
- [ ] Tested: Images load, cache headers present
- [ ] Tested: Cloudflare analytics shows cache hits
- [ ] Billing alerts configured in Cloudflare

**Once all checked:** You're completely protected from surprise bills! 🛡️
