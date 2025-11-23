# Google Search Console Setup Guide

## ✅ Verification Methods

You have two options to verify your domain:

### Option 1: DNS TXT Record (Recommended)
1. Go to your domain provider (GoDaddy, Namecheap, etc.)
2. Add a TXT record:
   - **Record Type:** TXT
   - **Name/Host:** `@` or leave blank (for root domain)
   - **Value:** `google-site-verification=W2H76_doh6jcnOI-R2TuntPpS57_iy0c_g4NSPI`
3. Wait 24-48 hours for DNS propagation
4. Return to Google Search Console and click "Verify"

### Option 2: HTML Meta Tag (Environment Variable)
1. Add environment variable to your hosting platform:
   ```
   GOOGLE_SITE_VERIFICATION=W2H76_doh6jcnOI-R2TuntPpS57_iy0c_g4NSPI
   ```
2. Redeploy your site
3. The verification code will be added to your site's HTML automatically
4. Return to Google Search Console and click "Verify"

**Note:** The verification code is configured via `GOOGLE_SITE_VERIFICATION` environment variable in `src/app/layout.tsx`.

---

## 📋 Next Steps After Verification

1. **Submit Sitemaps:**
   - Go to "Sitemaps" in Google Search Console
   - Add: `sitemap.xml`
   - Add: `sitemap-news.xml`
   - Click "Submit"

2. **Request Indexing:**
   - Use "URL Inspection" tool
   - Enter your homepage URL
   - Click "Request Indexing"

3. **Monitor:**
   - Check "Coverage" report for indexing status
   - Check "Performance" report for search analytics
   - Wait 1-2 weeks for initial indexing

---

## 🔒 Security Note

The Google verification code (`W2H76_doh6jcnOI-R2TuntPpS57_iy0c_g4NSPI`) is **NOT a secret**. It's a public verification code that:
- ✅ Is safe to include in your code
- ✅ Is meant to be in DNS records
- ✅ Cannot be used to access your account
- ✅ Is only used for domain verification

No security risk from having this in your codebase.

