# Environment Variables Setup Required

## ⚠️ Missing Supabase Configuration

The application requires Supabase environment variables to be set in your `.env` file.

## Required Variables

Add these to your `.env` file in the project root:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://lsbgeogaytrezekvkxaw.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

## How to Get These Values

1. **Go to Supabase Dashboard:**
   - https://supabase.com/dashboard/project/lsbgeogaytrezekvkxaw

2. **Navigate to Settings → API:**
   - Click on your project
   - Go to **Settings** (gear icon)
   - Click **API** in the left sidebar

3. **Copy the values:**
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` ⚠️ **Keep this secret!**

## After Adding Variables

1. **Restart your dev server:**
   ```bash
   # Stop the server (Ctrl+C)
   # Then restart:
   npm run dev
   ```

2. **Create the storage bucket:**
   - Go to: https://supabase.com/dashboard/project/lsbgeogaytrezekvkxaw/storage/buckets
   - Click "New bucket"
   - Name: `samachara-files`
   - Make it **Public**
   - Click "Create bucket"

## Security Note

⚠️ **Never commit `.env` file to git!** It contains sensitive keys.

The `.env` file should already be in `.gitignore`, but double-check to ensure your secrets are not exposed.

