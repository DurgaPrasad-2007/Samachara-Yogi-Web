import { redirect } from 'next/navigation'
import { getCurrentUser, hasPermission } from '@/lib/auth'
import { AdminSidebar } from '@/components/AdminSidebar'
import { AdminUploadProvider } from '@/components/AdminUploadProvider'
import { RoleType } from '@prisma/client'
import type { Metadata } from 'next'

// Admin must be noindex (not robots-disallowed, so crawlers can see this)
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Get current authenticated user
  const user = await getCurrentUser()

  // Redirect to login if not authenticated
  if (!user) {
    redirect('/login?redirect=/admin')
  }

  // Check if user has admin access
  // Roles are RoleType enum values from Prisma
  const userRoles = user.roles || []
  
  // Check for admin roles - handle both enum and string comparisons
  const hasSuperAdmin = userRoles.includes(RoleType.SUPER_ADMIN) || 
                        userRoles.some(r => String(r).toUpperCase() === 'SUPER_ADMIN')
  
  const hasAdmin = userRoles.includes(RoleType.ADMIN) || 
                   userRoles.some(r => String(r).toUpperCase() === 'ADMIN')
  
  // Check if user has content read permission (for other roles like EDITOR)
  const hasContentPermission = hasPermission(userRoles, 'content', 'read')
  
  // User can access admin panel if they have:
  // 1. SUPER_ADMIN role
  // 2. ADMIN role
  // 3. Content read permission (for other roles)
  const canAccess = hasSuperAdmin || hasAdmin || hasContentPermission

  // Redirect to home if user doesn't have admin access
  if (!canAccess) {
    redirect('/')
  }

  return (
    <div className="flex flex-col sm:flex-row min-h-screen bg-gray-50">
      <AdminSidebar />
      <main className="flex-1 sm:ml-64 w-full min-w-0 pt-16 sm:pt-0">
        <AdminUploadProvider>
          <div className="w-full h-full p-4 sm:p-5 md:p-6 lg:p-8">
            {children}
          </div>
        </AdminUploadProvider>
      </main>
    </div>
  )
}
