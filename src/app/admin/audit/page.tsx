import { prisma } from '@/lib/prisma'
import { getLanguage } from '@/lib/get-language'
import { t } from '@/lib/i18n'
import { FileCheck, User, Calendar, Globe } from 'lucide-react'
import { format } from 'date-fns'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function getAuditLogs() {
  return await withPrismaRetry(() =>
    prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: {
          select: {
            email: true,
            name: true,
          },
        },
      },
    })
  )
}

export default async function AuditLogsPage() {
  const logs = await getAuditLogs()
  const langType = await getLanguage()
  const lang = langType === 'TELUGU' ? 'TELUGU' : 'ENGLISH'

  return (
    <div className="space-y-6">
      <div>
        <h1 className={`text-3xl font-bold mb-2 text-gray-800 ${lang === 'TELUGU' ? 'telugu' : ''}`}>
          {t('admin.auditLogs', lang as any)}
        </h1>
        <p className="text-gray-600">System activity and audit trail</p>
      </div>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Resource
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  IP Address
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <FileCheck className="w-12 h-12 text-gray-400" />
                      <p className="text-gray-600">No audit logs yet</p>
                    </div>
                  </td>
                </tr>
              ) : (
                logs.map(log => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      {format(new Date(log.createdAt), 'MMM dd, HH:mm')}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-400" />
                      <div className="text-sm">
                        {log.user ? (
                          <>
                            <div className="font-medium">{log.user.name || log.user.email}</div>
                            {log.user.name && (
                              <div className="text-gray-500">{log.user.email}</div>
                            )}
                          </>
                        ) : (
                          <span className="text-gray-400">System</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded font-medium ${
                      log.action.includes('DELETE') || log.action.includes('ARCHIVED')
                        ? 'bg-red-100 text-red-700'
                        : log.action.includes('CREATE') || log.action.includes('UPLOADED')
                        ? 'bg-green-100 text-green-700'
                        : log.action.includes('UPDATE')
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {log.resource && (
                      <span className="text-gray-700 capitalize">{log.resource}</span>
                    )}
                    {log.resourceId && (
                      <div className="text-xs text-gray-500 font-mono">{log.resourceId.slice(0, 8)}...</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-gray-400" />
                      {log.ipAddress || 'Unknown'}
                    </div>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}



