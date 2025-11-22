# Production Configuration Guide

## Required Environment Variables

Create a `.env` file in your production environment with these variables:

```env
# Database Configuration
DATABASE_URL="postgresql://username:password@hostname:5432/database_name"

# Authentication Secrets (Generate strong random strings)
JWT_SECRET="your-super-secure-jwt-secret-here-minimum-32-characters"
JWT_REFRESH_SECRET="your-super-secure-refresh-secret-here-minimum-32-characters"
NEXTAUTH_SECRET="your-nextauth-secret-here"

# Supabase Configuration (Public keys are safe to expose)
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-supabase-anon-key"

# Storage Configuration
STORAGE_PROVIDER="supabase" # or "r2", "s3", etc.
BUCKET_URL="https://your-bucket-url.com"
BUCKET_NAME="your-bucket-name"
BUCKET_ACCESS_KEY_ID="your-access-key-id"
BUCKET_SECRET_ACCESS_KEY="your-secret-access-key"

# Email Configuration (Optional - for password reset)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"

# Application Settings
NODE_ENV="production"
NEXT_PUBLIC_APP_URL="https://yourdomain.com"

# Rate Limiting (Optional - defaults provided)
RATE_LIMIT_AUTH_MAX="10"
RATE_LIMIT_AUTH_WINDOW="900000" # 15 minutes in ms
RATE_LIMIT_API_MAX="1000"
RATE_LIMIT_API_WINDOW="3600000" # 1 hour in ms

# Logging (Optional)
LOG_LEVEL="info" # debug, info, warn, error
```

## Security Checklist

- ✅ Use HTTPS in production
- ✅ Set strong JWT secrets (minimum 32 characters)
- ✅ Use connection pooling for database
- ✅ Configure proper CORS settings
- ✅ Set up proper rate limiting
- ✅ Enable security headers
- ✅ Use environment variables for all secrets
- ✅ Regular security audits

## Performance Optimizations

- ✅ Enable gzip compression
- ✅ Optimize images
- ✅ Use CDN for static assets
- ✅ Database connection pooling
- ✅ Redis for session storage (if needed)
- ✅ Proper caching headers

## Monitoring

- ✅ Application logs
- ✅ Error tracking (Sentry recommended)
- ✅ Performance monitoring
- ✅ Database monitoring
- ✅ Uptime monitoring
