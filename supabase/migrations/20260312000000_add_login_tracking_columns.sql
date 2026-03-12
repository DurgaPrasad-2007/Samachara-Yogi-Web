-- Add login tracking columns to "User" table
ALTER TABLE public."User" 
ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS "lastLoginIp" TEXT,
ADD COLUMN IF NOT EXISTS "lastLoginDevice" TEXT;

-- Create index for faster queries on lastLoginAt
CREATE INDEX IF NOT EXISTS idx_user_last_login_at ON public."User"("lastLoginAt" DESC);
