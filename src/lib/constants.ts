export const MAX_LOGIN_ATTEMPTS = parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5')
export const LOCKOUT_DURATION = parseInt(process.env.LOCKOUT_DURATION_MINUTES || '30')
export const SESSION_TIMEOUT_MINUTES = parseInt(process.env.SESSION_TIMEOUT_MINUTES || '30')

