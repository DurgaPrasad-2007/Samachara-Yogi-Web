# Upload Sync Fix - Database Sync & Visibility

## ✅ Issues Fixed

### 1. **Content Not Showing After Upload**
- ✅ Added fallback logic to show most recent PUBLISHED issue if no exact date/month match
- ✅ Queries now handle cases where date doesn't match exactly
- ✅ All pages use dynamic rendering (no caching)

### 2. **Database Sync**
- ✅ All pages fetch fresh data from database on every request
- ✅ No static caching - always in sync
- ✅ Proper error handling ensures pages still render

### 3. **Query Improvements**
- ✅ "Today's Newspaper" falls back to most recent PUBLISHED if no exact match
- ✅ "This Month's Magazine" falls back to most recent PUBLISHED if no exact match
- ✅ Increased limits on listing pages (50 → 100 issues)

## 🔧 Changes Made

### Query Functions (`src/lib/queries.ts`)

**`getTodaysNewspaper()`:**
- First tries to find exact match for today's date
- Falls back to most recent PUBLISHED issue if no match
- Ensures something always shows if PUBLISHED content exists

**`getThisMonthsMagazine()`:**
- First tries to find exact match for current month/year
- Falls back to most recent PUBLISHED magazine if no match
- Ensures something always shows if PUBLISHED content exists

### Page Updates

**All pages now use:**
```typescript
export const dynamic = 'force-dynamic'
export const revalidate = 0
```

This ensures:
- ✅ Fresh data on every request
- ✅ No static caching
- ✅ Always in sync with database

### New Diagnostic Script

**`scripts/check-upload-status.ts`:**
- Shows all recent uploads
- Displays status (DRAFT vs PUBLISHED)
- Checks date/month matches
- Provides recommendations

Run with: `npm run check-uploads`

## 📋 Common Issues & Solutions

### Issue: Uploaded but not visible

**Possible Causes:**
1. **Status is DRAFT** (most common)
   - Solution: Change status to PUBLISHED in admin panel
   - Go to `/admin/newspaper/[id]` or `/admin/magazine/[id]`
   - Change status dropdown to "PUBLISHED"
   - Save

2. **Date doesn't match today**
   - Solution: Landing page will show most recent PUBLISHED issue instead
   - Or change the date to match today

3. **Language mismatch**
   - Solution: Make sure language matches your current language setting
   - Check language toggle in header

4. **No pages uploaded**
   - Solution: Ensure pages were successfully uploaded
   - Check admin panel shows pages count > 0

### How to Check Upload Status

Run the diagnostic script:
```bash
npm run check-uploads
```

This will show:
- All recent uploads
- Their status (DRAFT/PUBLISHED)
- Date/month information
- Recommendations

## 🚀 Workflow for Publishing

1. **Upload Content:**
   - Go to `/admin/newspaper/upload` or `/admin/magazine/upload`
   - Fill in form and upload files
   - Status defaults to DRAFT

2. **Publish Content:**
   - Go to `/admin/newspaper` or `/admin/magazine`
   - Click on the issue you want to publish
   - Change status to "PUBLISHED"
   - Click "Save"

3. **Verify Visibility:**
   - Check landing page (`/`)
   - Check listing pages (`/epaper`, `/magazine`)
   - Content should appear immediately (no cache)

## 🔍 Debugging Steps

If content still doesn't show:

1. **Check Status:**
   ```bash
   npm run check-uploads
   ```

2. **Verify in Admin Panel:**
   - Go to `/admin`
   - Check "Recent Uploads" section
   - Verify status badge (should be green "PUBLISHED")

3. **Check Date/Language:**
   - Landing page shows today's date or most recent
   - Make sure language matches

4. **Clear Browser Cache:**
   - Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)

5. **Check Database:**
   - Verify issue exists in database
   - Check `status` field is 'PUBLISHED'
   - Check `pages` array has items

## 📊 Query Logic

### Landing Page Logic:

**Today's Newspaper:**
1. Try to find PUBLISHED issue with today's date
2. If not found, get most recent PUBLISHED issue
3. Filter by current language

**This Month's Magazine:**
1. Try to find PUBLISHED magazine for current month/year
2. If not found, get most recent PUBLISHED magazine
3. Filter by current language

**Recent Issues:**
- Shows last 5 PUBLISHED issues
- Filtered by language
- Ordered by date (newest first)

## ✅ Verification Checklist

After uploading:
- [ ] Content appears in admin panel
- [ ] Status is set to PUBLISHED
- [ ] Pages are uploaded (count > 0)
- [ ] Date/month matches (or fallback will work)
- [ ] Language matches current setting
- [ ] Content appears on landing page
- [ ] Content appears on listing pages

Everything is now DB-based and in sync! 🎉

