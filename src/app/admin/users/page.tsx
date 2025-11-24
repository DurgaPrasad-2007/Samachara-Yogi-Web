import { prisma } from '@/lib/prisma'
import { getLanguage } from '@/lib/get-language'
import { t } from '@/lib/i18n'
import { Users, Shield, Mail, Calendar } from 'lucide-react'
import { format } from 'date-fns'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function getUsers() {
  return await withPrismaRetry(() =>
    prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        roles: {
          include: {
            role: true,
          },
        },
      },
    })
  )
}

export default async function UsersRolesPage() {
  const users = await getUsers()
  const langType = await getLanguage()
  const lang = langType === 'TELUGU' ? 'TELUGU' : 'ENGLISH'

  return (
    <div className="space-y-4 sm:space-y-6 w-full">
      <div className="w-full">
        <h1 className={`text-2xl sm:text-3xl font-bold mb-1 sm:mb-2 text-gray-800 ${lang === 'TELUGU' ? 'telugu' : ''}`}>
          {t('admin.usersRoles', lang as any)}
        </h1>
        <p className="text-sm sm:text-base text-gray-600">Manage users and their roles</p>
      </div>

      <div className="bg-white rounded-lg sm:rounded-xl shadow-lg overflow-hidden w-full">
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto w-full">
          <table className="w-full min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Roles
                </th>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Login
                </th>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Joined
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Users className="w-12 h-12 text-gray-400" />
                      <p className="text-gray-600">No users found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map(user => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-4 lg:px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-full">
                        <Mail className="w-4 h-4 text-blue-600" />
                      </div>
                      <div>
                        <div className="text-sm font-medium">{user.name || 'No name'}</div>
                        <div className="text-sm text-gray-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 lg:px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {user.roles.length === 0 ? (
                        <span className="px-2 py-1 text-xs rounded bg-gray-100 text-gray-600">
                          No roles
                        </span>
                      ) : (
                        user.roles.map(userRole => (
                          <span
                            key={userRole.id}
                            className="px-2 py-1 text-xs rounded bg-purple-100 text-purple-700 flex items-center gap-1"
                          >
                            <Shield className="w-3 h-3" />
                            {userRole.role.name}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded ${
                      user.isActive
                        ? 'bg-green-100 text-green-700'
                        : user.isLocked
                        ? 'bg-red-100 text-red-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {user.isLocked ? 'Locked' : user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.lastLoginAt ? (
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        {format(new Date(user.lastLoginAt), 'MMM dd, yyyy')}
                      </div>
                    ) : (
                      <span className="text-gray-400">Never</span>
                    )}
                  </td>
                  <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {format(new Date(user.createdAt), 'MMM dd, yyyy')}
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-gray-200">
          {users.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <div className="flex flex-col items-center gap-3">
                <Users className="w-12 h-12 text-gray-400" />
                <p className="text-gray-600">No users found</p>
              </div>
            </div>
          ) : (
            users.map(user => (
              <div key={user.id} className="p-4 hover:bg-gray-50">
                <div className="flex items-start gap-3 mb-3">
                  <div className="p-2 bg-blue-100 rounded-full flex-shrink-0">
                    <Mail className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 mb-1 break-words">{user.name || 'No name'}</div>
                    <div className="text-xs text-gray-500 break-all">{user.email}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {user.roles.length === 0 ? (
                    <span className="px-2 py-1 text-xs rounded bg-gray-100 text-gray-600">
                      No roles
                    </span>
                  ) : (
                    user.roles.map(userRole => (
                      <span
                        key={userRole.id}
                        className="px-2 py-1 text-xs rounded bg-purple-100 text-purple-700 flex items-center gap-1"
                      >
                        <Shield className="w-3 h-3" />
                        {userRole.role.name}
                      </span>
                    ))
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className={`px-2 py-1 rounded ${
                    user.isActive
                      ? 'bg-green-100 text-green-700'
                      : user.isLocked
                      ? 'bg-red-100 text-red-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {user.isLocked ? 'Locked' : user.isActive ? 'Active' : 'Inactive'}
                  </span>
                  {user.lastLoginAt ? (
                    <div className="flex items-center gap-1.5 text-gray-600">
                      <Calendar className="w-3.5 h-3.5 text-gray-400" />
                      <span>Last: {format(new Date(user.lastLoginAt), 'MMM dd, yyyy')}</span>
                    </div>
                  ) : (
                    <span className="text-gray-400">Never logged in</span>
                  )}
                  <div className="flex items-center gap-1.5 text-gray-600">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    <span>Joined: {format(new Date(user.createdAt), 'MMM dd, yyyy')}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}



