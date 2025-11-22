# Database Connection Setup Guide

## Quick Fix for Connection Error

If you're seeing this error:
```
Can't reach database server at `db.lsbgeogaytrezekvkxaw.supabase.co:5432`
```

## Step-by-Step Solution

### 1. Get Your Database Connection String

1. Go to: **https://supabase.com/dashboard/project/lsbgeogaytrezekvkxaw**
2. Click: **Settings** (gear icon, bottom left)
3. Click: **Database** (in left sidebar)
4. Scroll to: **Connection string** section
5. Click: **Connection pooling** tab (IMPORTANT - not "Direct connection")
6. Copy the URI - it will look like:
   ```
   postgresql://postgres.[PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres
   ```
   
   OR the older format:
   ```
   postgresql://postgres:[PASSWORD]@db.lsbgeogaytrezekvkxaw.supabase.co:5432/postgres?pgbouncer=true
   ```

### 2. Get Your Database Password

**If you remember your password:**
- Use it directly in the connection string

**If you forgot your password:**
1. In Supabase Dashboard → Settings → Database
2. Click: **Reset database password**
3. Enter a new strong password
4. **SAVE IT SOMEWHERE SAFE** - you'll need it!

### 3. Create/Update Your `.env` File

Create a `.env` file in your project root (or update existing one):

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD_HERE@db.lsbgeogaytrezekvkxaw.supabase.co:5432/postgres?pgbouncer=true"
```

**Replace `YOUR_PASSWORD_HERE` with your actual password!**

### 4. Test the Connection

Run this command to test:
```bash
npm run db:check
```

This will:
- ✅ Check if DATABASE_URL is set
- ✅ Test the connection
- ✅ Show helpful error messages if something's wrong

### 5. Alternative: Use Supabase Connection Pooler URL

If the direct connection doesn't work, try the pooler URL format:

```env
DATABASE_URL="postgresql://postgres.lsbgeogaytrezekvkxaw:YOUR_PASSWORD@aws-0-ap-south-1.pooler.supabase.com:6543/postgres"
```

## Common Issues

### Issue 1: "Can't reach database server"
- **Solution**: Check if password is correct
- **Solution**: Make sure you're using Connection pooling URI (not direct)
- **Solution**: Verify project is active in Supabase Dashboard

### Issue 2: "Password authentication failed"
- **Solution**: Reset your database password in Supabase Dashboard
- **Solution**: Update DATABASE_URL with new password

### Issue 3: "Connection timeout"
- **Solution**: Check your internet connection
- **Solution**: Verify Supabase project is not paused
- **Solution**: Try the pooler URL format instead

## Quick Test

After setting up DATABASE_URL, test it:

```bash
npm run db:check
```

If successful, you'll see:
```
✅ Successfully connected to database!
✅ Database query test passed
✅ Found X tables in database
```

## Still Having Issues?

1. **Check .env file exists** in project root
2. **Check .env file has DATABASE_URL** (no typos)
3. **Check password is correct** (no extra spaces, correct case)
4. **Check connection string format** (must include `?pgbouncer=true` for pooling)
5. **Restart your dev server** after changing .env

## Your Project Details

- **Project ID**: `lsbgeogaytrezekvkxaw`
- **Region**: `ap-south-1`
- **Database Host**: `db.lsbgeogaytrezekvkxaw.supabase.co`
- **Port**: `5432` (direct) or `6543` (pooler)

## Need Help?

Run the diagnostic script:
```bash
npm run db:check
```

It will tell you exactly what's wrong and how to fix it!

