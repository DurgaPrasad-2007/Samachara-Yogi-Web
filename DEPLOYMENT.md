# Production Deployment Guide - Samachara Yogi

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL database
- Redis (optional, for production scaling)
- Docker & Docker Compose (optional)
- SSL certificate

### Environment Setup

1. **Clone and install dependencies:**
```bash
git clone <your-repo>
cd samachara-yogi
npm ci
```

2. **Set up environment variables:**
```bash
cp .env.example .env
# Edit .env with your production values
```

3. **Database setup:**
```bash
npm run db:generate
npm run db:push
npm run db:seed
```

## 🐳 Docker Deployment

### Using Docker Compose (Recommended for development/production)

```bash
# Production deployment
docker-compose -f docker-compose.prod.yml up -d

# Development with hot reload
docker-compose up -d
```

### Production Docker Compose

```yaml
version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
      - JWT_SECRET=${JWT_SECRET}
      # ... other env vars
    ports:
      - "3000:3000"
    depends_on:
      - db
      - redis
    restart: unless-stopped

  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=samachara_yogi_prod
      - POSTGRES_USER=${DB_USER}
      - POSTGRES_PASSWORD=${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

## 🏗️ Infrastructure Scaling

### Horizontal Scaling

1. **Application Servers:**
   - Run multiple instances behind a load balancer
   - Use Redis for session storage and rate limiting
   - Configure sticky sessions for API calls

2. **Database Scaling:**
   - Use read replicas for read-heavy operations
   - Implement connection pooling (PgBouncer)
   - Regular backups and monitoring

3. **File Storage:**
   - Use CDN for static assets
   - Implement cloud storage (Supabase, S3, Cloudflare R2)
   - Set up automatic cleanup for old files

### Load Balancer Configuration

Use the provided `nginx.conf` for production load balancing:

```bash
# Install nginx
sudo apt update && sudo apt install nginx

# Copy configuration
sudo cp nginx.conf /etc/nginx/sites-available/samachara-yogi
sudo ln -s /etc/nginx/sites-available/samachara-yogi /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Reload nginx
sudo systemctl reload nginx
```

## 🔒 Security Checklist

### Before Going Live

- ✅ **SSL/TLS Certificate** configured
- ✅ **Environment variables** set securely (no hardcoded secrets)
- ✅ **Database** connection encrypted
- ✅ **Rate limiting** configured
- ✅ **Security headers** applied
- ✅ **Input validation** implemented
- ✅ **CORS** properly configured
- ✅ **Audit logging** enabled
- ✅ **Backup strategy** in place

### Security Headers Verification

```bash
curl -I https://yourdomain.com
# Should include:
# - Strict-Transport-Security
# - X-Frame-Options: DENY
# - X-Content-Type-Options: nosniff
# - Content-Security-Policy
```

## 📊 Monitoring & Performance

### Performance Monitoring

1. **Web Vitals** - Automatically tracked
2. **Bundle Analysis** - Run `npm run analyze`
3. **Database Performance** - Monitor slow queries
4. **Memory Usage** - Track with `logMemoryUsage()`

### Health Checks

```bash
# Application health
curl https://yourdomain.com/api/health

# Database connectivity
npm run db:check

# Redis connectivity (if used)
# Check Redis health in your monitoring
```

## 🚨 Backup & Recovery

### Database Backups

```bash
# Automated daily backups
pg_dump -h your-host -U your-user -d samachara_yogi_prod > backup_$(date +%Y%m%d).sql

# Restore from backup
psql -h your-host -U your-user -d samachara_yogi_prod < backup_file.sql
```

### File Storage Backups

- Configure automatic backups for your storage provider
- Keep point-in-time recovery options
- Test backup restoration regularly

## 🔄 CI/CD Pipeline

The GitHub Actions pipeline includes:

- **Code Quality:** Linting, TypeScript checking, security scanning
- **API Testing:** Comprehensive endpoint testing
- **Performance:** Bundle analysis and build optimization
- **Security:** Vulnerability scanning and secrets detection
- **Deployment:** Automated deployment to production (configure secrets)

### Required GitHub Secrets

```
DATABASE_URL
JWT_SECRET
JWT_REFRESH_SECRET
NEXTAUTH_SECRET
REDIS_URL (optional)
SUPABASE_URL
SUPABASE_ANON_KEY
STORAGE_PROVIDER
# ... other deployment secrets
```

## 📈 Scaling Strategies

### Vertical Scaling (Quick Wins)

1. **Increase server resources** (CPU, RAM)
2. **Database optimization** (indexes, query optimization)
3. **Caching** (Redis, CDN)
4. **CDN integration** for global distribution

### Horizontal Scaling (Long-term)

1. **Microservices architecture** (separate API from frontend)
2. **Database sharding** for massive scale
3. **Multi-region deployment**
4. **Auto-scaling** based on traffic patterns

## 🆘 Troubleshooting

### Common Issues

1. **Database connection fails:**
   - Check `DATABASE_URL` format
   - Verify network connectivity
   - Check database server status

2. **Build fails:**
   - Clear `node_modules` and reinstall
   - Check Node.js version compatibility
   - Verify environment variables

3. **Performance issues:**
   - Run bundle analyzer: `npm run analyze`
   - Check database query performance
   - Monitor memory usage

### Logs and Debugging

```bash
# View application logs
docker logs samachara-yogi-app

# Database logs
docker logs samachara-yogi-db

# Check system resources
docker stats

# Run performance tests
npm run test:performance
```

## 📞 Support

For production deployment support:
1. Check the CI/CD pipeline status
2. Review application logs
3. Monitor performance metrics
4. Check database connectivity
5. Verify environment configuration

## 🎯 Performance Benchmarks

Expected performance metrics:
- **First Contentful Paint:** < 1.5s
- **Largest Contentful Paint:** < 2.5s
- **Cumulative Layout Shift:** < 0.1
- **API Response Time:** < 200ms
- **Database Query Time:** < 50ms

Monitor these metrics regularly and optimize as needed.
