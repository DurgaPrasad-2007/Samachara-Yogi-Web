# How to Fix Database Connection Error

## The Problem

You're getting this error:
```
Can't reach database server at `db.lsbgeogaytrezekvkxaw.supabase.co:5432`
```

Even though `DATABASE_URL` is in your `.env` file.

## Most Common Causes & Solutions

### 🔴 Issue 1: Wrong Password (Most Common)

**Symptoms:**
- Connection fails immediately
- Error: "Can't reach database server" or "Password authentication failed"

**Solution:**
1. Go to: https://supabase.com/dashboard/project/lsbgeogaytrezekvkxaw
2. Click: **Settings** → **Database**
3. Click: **Reset database password**
4. Enter a new password (save it!)
5. Update your `.env` file with the new password

### 🔴 Issue 2: Wrong Connection String Format

**Symptoms:**
- Using direct connection instead of pooler
- Missing `?pgbouncer=true` parameter

**Solution - Use Connection Pooler (Recommended):**

1. Go to: https://supabase.com/dashboard/project/lsbgeogaytrezekvkxaw
2. Click: **Settings** → **Database**
3. Scroll to: **Connection string**
4. Click: **Connection pooling** tab (NOT "Direct connection")
5. Copy the URI - it should look like one of these:

**Format 1 (Pooler):**
```
postgresql://postgres.lsbgeogaytrezekvkxaw:[PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres
```

**Format 2 (With pgbouncer):**
```
postgresql://postgres:[PASSWORD]@db.lsbgeogaytrezekvkxaw.supabase.co:5432/postgres?pgbouncer=true
```

6. Replace `[PASSWORD]` with your actual password
7. Update your `.env` file

### 🔴 Issue 3: Special Characters in Password Not URL Encoded

**Symptoms:**
- Password contains @, #, $, %, &, etc.
- Connection fails even with correct password

**Solution:**
URL encode special characters in your password:

- `@` → `%40`
- `#` → `%23`
- `$` → `%24`
- `%` → `%25`
- `&` → `%26`
- `+` → `%2B`
- `=` → `%3D`
- `/` → `%2F`
- `?` → `%3F`

**Example:**
If your password is `MyP@ss#123`, use `MyP%40ss%23123` in the connection string.

**Or better:** Reset password to one without special characters!

### 🔴 Issue 4: Project is Paused

**Symptoms:**
- Project shows as "Paused" in dashboard

**Solution:**
1. Go to Supabase Dashboard
2. If project is paused, click "Restore project"
3. Wait a few minutes for it to start

## Step-by-Step Fix

### Step 1: Get the Correct Connection String

1. **Open Supabase Dashboard:**
   https://supabase.com/dashboard/project/lsbgeogaytrezekvkxaw

2. **Go to Settings → Database**

3. **Click "Connection pooling" tab** (important!)

4. **Copy the URI** - it will look like:
   ```
   postgresql://postgres.lsbgeogaytrezekvkxaw:[YOUR-PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres
   ```

### Step 2: Reset Password (If Needed)

1. In the same Database settings page
2. Click **"Reset database password"**
3. Enter a new password (use only letters, numbers, and basic symbols)
4. **Save the password somewhere safe!**

### Step 3: Update Your .env File

Open your `.env` file and update `DATABASE_URL`:

```env
DATABASE_URL="postgresql://postgres.lsbgeogaytrezekvkxaw:YOUR_NEW_PASSWORD@aws-0-ap-south-1.pooler.supabase.com:6543/postgres"
```

**OR** (if using the other format):

```env
DATABASE_URL="postgresql://postgres:YOUR_NEW_PASSWORD@db.lsbgeogaytrezekvkxaw.supabase.co:5432/postgres?pgbouncer=true"
```

### Step 4: Test the Connection

Run:
```bash
npm run db:check
```

You should see:
```
✅ Successfully connected to database!
✅ Database query test passed
```

## Quick Test - Try Both Formats

If one format doesn't work, try the other:

**Format A (Pooler - Recommended):**
```env
DATABASE_URL="postgresql://postgres.lsbgeogaytrezekvkxaw:YOUR_PASSWORD@aws-0-ap-south-1.pooler.supabase.com:6543/postgres"
```

**Format B (With pgbouncer):**
```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.lsbgeogaytrezekvkxaw.supabase.co:5432/postgres?pgbouncer=true"
```

## Still Not Working?

1. **Check .env file location:**
   - Must be in project root (same folder as `package.json`)
   - File name is exactly `.env` (not `.env.local` or `.env.example`)

2. **Restart dev server:**
   - Stop the server (Ctrl+C)
   - Run `npm run dev` again

3. **Check for typos:**
   - No extra spaces
   - Password is correct
   - Connection string is complete

4. **Try the diagnostic:**
   ```bash
   npm run db:check
   ```
   It will show you exactly what's wrong!

## Your Project Details

- **Project ID**: `lsbgeogaytrezekvkxaw`
- **Region**: `ap-south-1`
- **Pooler URL**: `aws-0-ap-south-1.pooler.supabase.com:6543`
- **Direct URL**: `db.lsbgeogaytrezekvkxaw.supabase.co:5432`

## Need More Help?

Run the diagnostic:
```bash
npm run db:check
```

It will show you:
- If DATABASE_URL is set
- What format you're using
- Specific error messages
- Step-by-step fix instructions

