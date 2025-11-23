import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { Plus, Calendar, FileText } from 'lucide-react'
import { format } from 'date-fns'
import { withPrismaRetry } from '@/lib/prisma-helper'

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function getMagazines() {
  return await withPrismaRetry(() =>
    prisma.magazineIssue.findMany({
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: {
        pages: {
          take: 1,
          orderBy: { pageNumber: 'asc' },
        },
      },
    })
  )
}

export default async function MagazineManagementPage() {
  const magazines = await getMagazines()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 text-gray-900 telugu">నెలవారీ మాగజైన్</h1>
          <p className="text-gray-600">Monthly Magazine Management</p>
        </div>
        <Link
          href="/admin/magazine/upload"
          className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>Upload New Issue</span>
        </Link>
      </div>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Month/Year
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Title
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Language
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pages
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {magazines.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <FileText className="w-12 h-12 text-gray-400" />
                      <p className="text-gray-600">No magazines uploaded yet</p>
                      <Link
                        href="/admin/magazine/upload"
                        className="text-red-600 hover:text-red-700 font-medium"
                      >
                        Upload your first issue
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                magazines.map(issue => (
                <tr key={issue.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium">
                        {format(new Date(issue.year, issue.month - 1), 'MMM yyyy')}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium">{issue.title}</div>
                    {issue.issueNumber && (
                      <div className="text-sm text-gray-500">
                        Issue #{issue.issueNumber}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-700">
                      {issue.language}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded ${
                      issue.status === 'PUBLISHED'
                        ? 'bg-green-100 text-green-700'
                        : issue.status === 'DRAFT'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {issue.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {issue.pages.length} pages
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={`/admin/magazine/${issue.id}`}
                        className="text-blue-600 hover:text-blue-900 font-medium"
                      >
                        Edit
                      </Link>
                      <Link
                        href={`/magazine/${issue.id}`}
                        className="text-green-600 hover:text-green-900 font-medium"
                        target="_blank"
                      >
                        View
                      </Link>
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

