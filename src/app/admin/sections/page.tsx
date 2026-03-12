import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { AdminSidebar } from '@/components/AdminSidebar'

export const metadata: Metadata = {
  title: 'Manage Article Clips | Admin',
  description: 'Create and manage clipped article sections for sharing',
}

interface SectionWithIssue {
  id: string
  label?: string | null
  shareSlug: string
  createdAt: Date
  page: {
    pageNumber: number
    issue: {
      id: string
      title: string
      date: Date
      type: string
    }
  }
}

export default async function SectionsPage() {
  const user = await getCurrentUser()

  // Verify admin access
  if (!user || !user.roles?.includes('ADMIN')) {
    redirect('/login')
  }

  // Fetch recent sections
  const sections = await prisma.croppedSection.findMany({
    select: {
      id: true,
      label: true,
      shareSlug: true,
      createdAt: true,
      page: {
        select: {
          pageNumber: true,
          issue: {
            select: {
              id: true,
              title: true,
              date: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return (
    <div className="flex">
      <AdminSidebar />
      <main className="flex-1 bg-gray-50 min-h-screen">
        <div className="max-w-6xl mx-auto px-6 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Article Clips</h1>
            <p className="text-gray-600 mt-2">Manage clipped article sections for public sharing</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-lg p-6 shadow">
              <p className="text-gray-600 text-sm uppercase tracking-wide">Total Clips</p>
              <p className="text-4xl font-bold text-blue-600 mt-2">{sections.length}</p>
            </div>
            <div className="bg-white rounded-lg p-6 shadow">
              <p className="text-gray-600 text-sm uppercase tracking-wide">Publications</p>
              <p className="text-4xl font-bold text-green-600 mt-2">
                {new Set(sections.map((s) => s.page.issue?.id).filter(Boolean)).size}
              </p>
            </div>
            <div className="bg-white rounded-lg p-6 shadow">
              <p className="text-gray-600 text-sm uppercase tracking-wide">Recent Activity</p>
              <p className="text-lg font-semibold text-gray-800 mt-2">
                {sections.length > 0
                  ? 'Last: ' +
                    new Date(sections[0].createdAt).toLocaleDateString('en-IN', {
                      month: 'short',
                      day: 'numeric',
                    })
                  : 'No clips yet'}
              </p>
            </div>
          </div>

          {/* Sections List */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Label</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Publication</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Page</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Share Slug</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Created</th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {sections.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                        No article clips yet. Create your first clip by editing a publication.
                      </td>
                    </tr>
                  ) : (
                    sections.map((section) => (
                      <tr key={section.id} className="hover:bg-gray-50 transition">
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          {section.label || <span className="text-gray-400">Untitled</span>}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{section.page.issue?.title}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          Page {section.page.pageNumber}
                        </td>
                        <td className="px-6 py-4 text-sm text-blue-600 font-mono">{section.shareSlug}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {new Date(section.createdAt).toLocaleDateString('en-IN')}
                        </td>
                        <td className="px-6 py-4 text-right space-x-2">
                          <a
                            href={`/clip/${section.shareSlug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded text-sm hover:bg-blue-200 transition"
                          >
                            View
                          </a>
                          <button
                            onClick={async () => {
                              if (confirm('Delete this clip?')) {
                                try {
                                  await fetch(`/api/sections/${section.id}`, {
                                    method: 'DELETE',
                                  })
                                  window.location.reload()
                                } catch (error) {
                                  alert('Failed to delete clip')
                                }
                              }
                            }}
                            className="inline-block px-3 py-1 bg-red-100 text-red-700 rounded text-sm hover:bg-red-200 transition"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Help */}
          <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="font-semibold text-blue-900 mb-2">How to create clips:</h3>
            <ol className="text-sm text-blue-900 space-y-1 list-decimal list-inside">
              <li>Go to Edit Magazine/Newspaper page for the publication</li>
              <li>Draw rectangles on the page image to define article sections</li>
              <li>Add optional labels to describe each section</li>
              <li>Click &quot;Save Sections&quot; to create the clips</li>
              <li>Clips will appear in this list with shareable links</li>
            </ol>
          </div>
        </div>
      </main>
    </div>
  )
}
