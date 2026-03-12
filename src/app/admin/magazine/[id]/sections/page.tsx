'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { SectionEditor } from '@/components/SectionEditor'

interface Page {
  id: string
  pageNumber: number
  imageUrl: string
  pdfUrl: string | null
  fileName: string
  croppedSections?: any[]
}

interface Magazine {
  id: string
  title: string
  pages: Page[]
}

export default function EditMagazineSectionsPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [magazine, setMagazine] = useState<Magazine | null>(null)
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null)
  const selectedPage = magazine?.pages.find((p) => p.id === selectedPageId)

  // Fetch magazine data
  useEffect(() => {
    const fetchMagazine = async () => {
      try {
        const response = await fetch(`/api/admin/magazine/${params.id}`)
        if (!response.ok) throw new Error('Failed to load magazine')
        const data = await response.json()
        setMagazine(data as Magazine)
        // Select first page as default
        if (data.pages.length > 0) {
          setSelectedPageId(data.pages[0].id)
        }
      } catch (error) {
        toast.error('Failed to load magazine')
        router.push('/admin/magazine')
      } finally {
        setLoading(false)
      }
    }

    fetchMagazine()
  }, [params.id, router])

  const handleSaveSections = useCallback(
    async (sections: any[]) => {
      if (!selectedPageId) return

      try {
        const response = await fetch('/api/sections', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pageId: selectedPageId,
            sections,
          }),
        })

        if (!response.ok) throw new Error('Failed to save sections')
        toast.success('Sections saved successfully!')
      } catch (error) {
        console.error('Error saving sections:', error)
        throw error
      }
    },
    [selectedPageId]
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-600">Loading...</p>
      </div>
    )
  }

  if (!magazine) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <p className="text-center text-gray-600">Magazine not found</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <Link
            href={`/admin/magazine/${params.id}`}
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-3"
          >
            <ArrowLeft size={18} />
            Back to Magazine
          </Link>
          <h1 className="text-2xl font-bold">{magazine.title}</h1>
          <p className="text-gray-600 text-sm">Create and manage article clips for sharing</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Page Selector */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-4">
              <h2 className="font-semibold mb-3">Pages</h2>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {magazine.pages.map((page) => (
                  <button
                    key={page.id}
                    onClick={() => setSelectedPageId(page.id)}
                    className={`w-full text-left px-3 py-2 rounded transition ${
                      selectedPageId === page.id
                        ? 'bg-blue-100 border-2 border-blue-400'
                        : 'bg-gray-50 border border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    <p className="text-sm font-medium">Page {page.pageNumber}</p>
                    <p className="text-xs text-gray-500">{page.fileName}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Editor */}
          <div className="lg:col-span-3">
            {selectedPage ? (
              <div key={selectedPage.id} className="bg-white rounded-lg shadow p-6">
                <div className="mb-6">
                  <h2 className="text-xl font-semibold mb-2">Page {selectedPage.pageNumber}</h2>
                  <p className="text-gray-600 text-sm">{selectedPage.fileName}</p>
                </div>

                {selectedPage.imageUrl && (
                  <SectionEditor
                    imageUrl={selectedPage.imageUrl}
                    existingSections={selectedPage.croppedSections || []}
                    onSave={handleSaveSections}
                  />
                )}

                {!selectedPage.imageUrl && selectedPage.pdfUrl && (
                  <div className="bg-amber-50 border border-amber-200 rounded p-4">
                    <p className="text-amber-900">
                      This page is a PDF. Please convert it to an image first to add article clips.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500">
                <p>No pages available</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
