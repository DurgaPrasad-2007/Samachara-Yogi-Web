# SEO Troubleshooting Guide - Getting Visible in Search Engines

## ⚠️ Important: SEO Takes Time!

**SEO features are implemented, but visibility requires:**
1. ✅ Site must be deployed and accessible
2. ✅ Sitemaps must be submitted to Google Search Console
3. ⏳ Google needs to crawl and index (can take days to weeks)
4. ✅ Content must be PUBLISHED (not DRAFT)

---  
   
## 🔍 Step 1: Verify Your Site is Deployed

1. **Check if your site is live:**
   - Visit: `https://www.samacharayogi.in` (or your domain)
   - Verify pages load correctly

2. **Check if sitemaps are accessible:**
   - Visit: `https://www.samacharayogi.in/sitemap.xml`
   - Visit: `https://www.samacharayogi.in/sitemap-news.xml`
   - Visit: `https://www.samacharayogi.in/robots.txt`

   **Expected:** You should see XML content, not 404 errors

---

## 📊 Step 2: Submit to Google Search Console (CRITICAL!)

**This is the MOST IMPORTANT step!**

1. **Go to Google Search Console:**
   - Visit: https://search.google.com/search-console

2. **Add your property:**
   - Add your domain: `www.samacharayogi.in` (or your domain)
   - Verify ownership (DNS, HTML file, or meta tag)

3. **Submit Sitemaps:**
   - Go to "Sitemaps" in the left menu
   - Add: `sitemap.xml`
   - Add: `sitemap-news.xml`
   - Click "Submit"

4. **Request Indexing:**
   - Go to "URL Inspection" tool
   - Enter your homepage URL
   - Click "Request Indexing"
   - Repeat for important pages

---

## 🔧 Step 3: Verify Environment Variables

**Make sure `NEXT_PUBLIC_SITE_URL` is set in production:**

1. **Check Vercel/Your Host:**
   - Go to your hosting platform settings
   - Verify environment variable: `NEXT_PUBLIC_SITE_URL`
   - Value should be: `https://www.samacharayogi.in` (or your domain)

2. **If not set:**
   - Add it in your hosting platform
   - Redeploy the site

---

## ✅ Step 4: Verify Content is PUBLISHED

**Only PUBLISHED content appears in sitemaps:**

1. **Check your database:**
   - Ensure newspaper issues have `status: 'PUBLISHED'`
   - Ensure magazine issues have `status: 'PUBLISHED'`
   - DRAFT content won't be indexed

2. **Verify in sitemap:**
   - Visit `/sitemap.xml`
   - Check if your content URLs are listed

---

## 🚫 Step 5: Check for Blocking Issues

1. **Verify robots.txt:**
   - Visit: `/robots.txt`
   - Should allow search engines
   - Should reference sitemaps

2. **Check for noindex tags:**
   - View page source
   - Search for `noindex`
   - Should NOT be present on public pages

3. **Check for password protection:**
   - Site should be publicly accessible
   - No login required for viewing content

---

## 📈 Step 6: Monitor Progress

1. **Google Search Console:**
   - Check "Coverage" report
   - Check "Performance" report
   - Monitor indexing status

2. **Test in Google:**
   - Search: `site:samacharayogi.in` (or your domain)
   - Should show indexed pages (may take days)

3. **Use Google's Rich Results Test:**
   - Visit: https://search.google.com/test/rich-results
   - Test your URLs
   - Verify structured data is detected

---

## 🐛 Common Issues & Fixes

### Issue 1: Sitemap Returns 404
**Fix:** 
- Ensure `src/app/sitemap.ts` exists
- Redeploy the site
- Check Next.js build logs

### Issue 2: Sitemap is Empty
**Fix:**
- Check database connection
- Verify PUBLISHED content exists
- Check sitemap generation logs

### Issue 3: Pages Not Indexing
**Fix:**
- Submit sitemaps to Google Search Console
- Request indexing manually
- Wait 1-2 weeks for initial indexing

### Issue 4: Structured Data Not Detected
**Fix:**
- Verify JSON-LD scripts are in page source
- Test with Google Rich Results Test
- Check for JavaScript errors

---

## ⚡ Quick Checklist

- [ ] Site is deployed and accessible
- [ ] `NEXT_PUBLIC_SITE_URL` environment variable is set
- [ ] Sitemaps are accessible (`/sitemap.xml`, `/sitemap-news.xml`)
- [ ] Robots.txt is accessible (`/robots.txt`)
- [ ] Content is PUBLISHED (not DRAFT)
- [ ] Google Search Console property added
- [ ] Sitemaps submitted to Google Search Console
- [ ] Requested indexing for homepage
- [ ] Waiting for Google to crawl (1-2 weeks)

---

## 📞 Need Help?

If after following these steps you're still not visible:

1. **Check Google Search Console for errors**
2. **Verify sitemaps are accessible**
3. **Test structured data with Google's tools**
4. **Ensure content is PUBLISHED**
5. **Wait at least 2-4 weeks for initial indexing**

**Remember:** SEO is a long-term process. Even with perfect implementation, it takes time for search engines to discover and index your content.

