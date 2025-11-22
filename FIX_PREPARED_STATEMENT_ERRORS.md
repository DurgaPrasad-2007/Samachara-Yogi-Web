# Fix for Prepared Statement Errors (26000, 42P05)

## Problem
You're seeing errors like:
- `prepared statement "s8" does not exist` (error code 26000)
- `prepared statement "sX" already exists` (error code 42P05)

These occur because Supabase uses pgbouncer connection pooling, which doesn't support prepared statements.

## Solution Applied

### 1. Enhanced Retry Logic
- Updated `src/lib/prisma-helper.ts` with more robust retry mechanism
- Now handles both error codes (42P05 and 26000)
- Increased retries to 5 attempts
- Added exponential backoff (50ms, 100ms, 200ms, 400ms, 800ms)
- Forces connection reset after 3 failed attempts

### 2. Automatic pgbouncer=true Parameter
- Updated `src/lib/prisma.ts` to automatically add `?pgbouncer=true` to Supabase connection strings
- This tells Prisma to disable prepared statements, which is required for pgbouncer

### 3. Improved Error Handling
- All Prisma calls are now wrapped with `withPrismaRetry()`
- Auth routes now properly log errors without exposing details
- Better error recovery for authentication state

## What You Need to Do

### Option 1: Ensure Your DATABASE_URL Has pgbouncer=true

Check your `.env` file and ensure your `DATABASE_URL` includes `?pgbouncer=true`:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.PROJECT.supabase.co:5432/postgres?pgbouncer=true"
```

OR if using the pooler format:
```env
DATABASE_URL="postgresql://postgres.PROJECT:YOUR_PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres?pgbouncer=true"
```

**Note:** The code now automatically adds `?pgbouncer=true` if it's missing and you're using Supabase, but it's better to have it explicitly in your `.env` file.

### Option 2: Use Direct Connection (Not Recommended for Production)

If you want to avoid pgbouncer issues entirely, use the direct connection (port 5432, not 6543):

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.PROJECT.supabase.co:5432/postgres"
```

**Warning:** Direct connections have connection limits and are not recommended for production.

## Testing

After making changes:

1. **Restart your dev server:**
   ```bash
   npm run dev
   ```

2. **Check the console** - you should see fewer or no prepared statement errors

3. **Test authentication:**
   - Login
   - Check if you stay logged in
   - Navigate between pages
   - Check `/api/auth/me` endpoint

## If Errors Persist

1. **Check your connection string format:**
   - Make sure it includes `?pgbouncer=true`
   - Verify the password is correct
   - Ensure the project is not paused in Supabase

2. **Clear Prisma cache:**
   ```bash
   npx prisma generate
   ```

3. **Restart the dev server completely:**
   - Stop the server (Ctrl+C)
   - Wait a few seconds
   - Start again: `npm run dev`

## Technical Details

The retry logic now:
- Detects prepared statement errors by checking error code and message
- Retries up to 5 times with exponential backoff
- Forces connection reset after 3 attempts
- Handles both "already exists" and "does not exist" errors

All Prisma operations are automatically wrapped, so you don't need to change your code.

