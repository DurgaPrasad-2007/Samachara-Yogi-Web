# Security Policy

## Supported Versions

We actively support the following versions with security updates:

| Version | Supported          |
| ------- | ------------------ |
| Latest  | :white_check_mark: |
| < Latest| :x:                |

## Security Best Practices

### Environment Variables

- **Never commit `.env` files to the repository**
- Always use `.env.example` as a template
- Use strong, randomly generated secrets (minimum 32 characters)
- Rotate secrets regularly
- Use different secrets for development, staging, and production

### Required Environment Variables

See `.env.example` for a complete list of required environment variables.

**Critical Secrets:**
- `JWT_SECRET` - Must be a strong random string (32+ characters)
- `JWT_REFRESH_SECRET` - Must be a strong random string (32+ characters)
- `DATABASE_URL` - Never expose in client-side code
- `BUCKET_SECRET_ACCESS_KEY` - Keep secure
- `SUPABASE_SERVICE_ROLE_KEY` - Keep secure

### Security Features

1. **Password Security**
   - Minimum 8 characters
   - Requires uppercase, lowercase, and numbers
   - Passwords are hashed using bcrypt (12 rounds)

2. **Authentication**
   - JWT tokens with short expiration (15 minutes for access, 7 days for refresh)
   - Secure HTTP-only cookies
   - Rate limiting on login endpoints

3. **Input Validation**
   - All user inputs are validated and sanitized
   - SQL injection prevention
   - XSS protection
   - File upload validation

4. **Security Headers**
   - Content Security Policy (CSP)
   - X-Frame-Options
   - X-Content-Type-Options
   - Strict-Transport-Security (HSTS in production)

5. **Logging**
   - Sensitive data (passwords, tokens, secrets) are automatically redacted from logs

## Reporting a Vulnerability

If you discover a security vulnerability, please **DO NOT** open a public issue. Instead:

1. Email security concerns to: security@samacharayogi.com
2. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

We will respond within 48 hours and work with you to resolve the issue.

## Security Checklist

Before deploying to production:

- [ ] All `.env` files are excluded from git
- [ ] All secrets are strong and unique
- [ ] Database credentials are secure
- [ ] HTTPS is enabled
- [ ] Security headers are configured
- [ ] Rate limiting is enabled
- [ ] Input validation is in place
- [ ] Dependencies are up to date
- [ ] No hardcoded secrets in code
- [ ] Error messages don't leak sensitive information
- [ ] Logging doesn't expose sensitive data

## Dependency Security

We regularly audit dependencies for vulnerabilities:

```bash
npm audit
npm audit fix
```

## Security Updates

- Security patches are applied immediately
- Critical vulnerabilities are patched within 24 hours
- Regular security audits are performed

