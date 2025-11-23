# Fix Supabase RLS for File Uploads

## Problem
Client-side uploads are failing with: "new row violates row-level security policy"

## Solution: Configure Supabase Bucket RLS Policies

### Step 1: Go to Supabase Dashboard
1. Open: https://supabase.com/dashboard
2. Select your project
3. Go to **Storage** → **Policies**

### Step 2: Configure Bucket Policies

For the `samachara-files` bucket, you need to allow authenticated users to upload:

#### Policy 1: Allow Authenticated Uploads
```sql
CREATE POLICY "Allow authenticated uploads"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'samachara-files' AND
  (storage.foldername(name))[1] IN ('pages', 'thumbnails', 'featured')
);
```

#### Policy 2: Allow Public Read
```sql
CREATE POLICY "Allow public read"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'samachara-files');
```

#### Policy 3: Allow Authenticated Delete (for admins)
```sql
CREATE POLICY "Allow authenticated delete"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'samachara-files');
```

### Step 3: Alternative - Make Bucket Public (Less Secure)

If you want to allow uploads without authentication:

1. Go to **Storage** → **Buckets**
2. Click on `samachara-files`
3. Toggle **Public bucket** to ON
4. This allows anyone to upload (use with caution)

### Step 4: Test Upload

After configuring policies, try uploading again.

---

## Why This Happens

Supabase Storage uses Row Level Security (RLS) by default. The anon key used in client-side uploads doesn't have permission to insert files unless you configure the bucket policies.

## Recommended Approach

**Option 1 (Recommended):** Configure RLS policies as shown above - allows authenticated users to upload while maintaining security.

**Option 2:** Use service role key on server (current implementation) - but limited by Vercel's 4.5MB body size limit.

**Option 3:** Make bucket public - less secure, but simplest.

---

**Note:** After configuring RLS policies, the client-side direct upload will work and bypass Vercel's 4.5MB limit.

