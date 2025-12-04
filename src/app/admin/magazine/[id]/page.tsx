'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'react-hot-toast'
import { Upload, Calendar, FileText, X, ArrowLeft, Trash2, Archive, Save, Image as ImageIcon } from 'lucide-react'
import { useDropzone } from 'react-dropzone'

interface Page {
  id: string
  pageNumber: number
  imageUrl: string
  thumbnailUrl: string | null
  fileName: string
}

interface MagazineIssue {
  id: string
  month: number
  year: number
  title: string
  issueNumber: string | null
  volume: string | null
  featuredImage: string | null
  language: string
  status: string
  pages: Page[]
}

export default function EditMagazinePage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [issue, setIssue] = useState<MagazineIssue | null>(null)
  const [formData, setFormData] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    title: '',
    issueNumber: '',
    volume: '',
    language: 'TELUGU',
    status: 'DRAFT',
  })
  const [newFiles, setNewFiles] = useState<File[]>([])
  const [newFeaturedImage, setNewFeaturedImage] = useState<File | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false)

  const fetchIssue = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/magazine/${params.id}`)
      if (!res.ok) throw new Error('Failed to fetch issue')
      const data = await res.json()
      setIssue(data.issue)
      setFormData({
        month: data.issue.month,
        year: data.issue.year,
        title: data.issue.title,
        issueNumber: data.issue.issueNumber || '',
        volume: data.issue.volume || '',
        language: data.issue.language,
        status: data.issue.status,
      })
    } catch (error: any) {
      toast.error(error.message || 'Failed to load issue')
      router.push('/admin/magazine')
    } finally {
      setLoading(false)
    }
  }, [params.id, router])

  useEffect(() => {
    fetchIssue()
  }, [fetchIssue])

  const { getRootProps: getPagesRootProps, getInputProps: getPagesInputProps, isDragActive: isPagesDragActive } = useDropzone({
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg'],
      'application/pdf': ['.pdf'],
    },
    onDrop: (acceptedFiles) => {
      setNewFiles(acceptedFiles)
    },
    multiple: true,
  })

  const { getRootProps: getFeaturedRootProps, getInputProps: getFeaturedInputProps, isDragActive: isFeaturedDragActive } = useDropzone({
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg'],
    },
    onDrop: (acceptedFiles) => {
      if (acceptedFiles[0]) {
        setNewFeaturedImage(acceptedFiles[0])
      }
    },
    multiple: false,
  })

  const removeFile = (index: number) => {
    setNewFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      const uploadFormData = new FormData()
      uploadFormData.append('month', formData.month.toString())
      uploadFormData.append('year', formData.year.toString())
      uploadFormData.append('title', formData.title)
      uploadFormData.append('issueNumber', formData.issueNumber || '')
      uploadFormData.append('volume', formData.volume || '')
      uploadFormData.append('language', formData.language)
      uploadFormData.append('status', formData.status)

      if (newFeaturedImage) {
        uploadFormData.append('featuredImage', newFeaturedImage)
      }

      if (newFiles.length > 0) {
        uploadFormData.append('replacePages', 'true')
        newFiles.forEach((file) => {
          uploadFormData.append('pages', file)
        })
      }

      const res = await fetch(`/api/admin/magazine/${params.id}`, {
        method: 'PATCH',
        body: uploadFormData,
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Update failed')
      }

      toast.success('Magazine updated successfully!')
      router.push('/admin/magazine')
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || 'Update failed')
    } finally {
      setSaving(false)
    }
  }

  const handleArchive = async () => {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/magazine/${params.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'archive' }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Archive failed')
      }

      toast.success('Magazine archived successfully!')
      router.push('/admin/magazine')
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || 'Archive failed')
    } finally {
      setSaving(false)
      setShowArchiveConfirm(false)
    }
  }

  const handleDelete = async () => {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/magazine/${params.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'hardDelete' }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Delete failed')
      }

      toast.success('Magazine deleted permanently!')
      router.push('/admin/magazine')
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || 'Delete failed')
    } finally {
      setSaving(false)
      setShowDeleteConfirm(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading issue...</p>
        </div>
      </div>
    )
  }

  if (!issue) {
    return null
  }

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="mb-4 sm:mb-6">
        <Link
          href="/admin/magazine"
          className="inline-flex items-center gap-2 text-sm sm:text-base text-gray-600 hover:text-gray-800 mb-3 sm:mb-4 touch-manipulation min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Magazines</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold mb-1 sm:mb-2 text-gray-800 telugu">మాగజైన్ సవరించు</h1>
        <p className="text-sm sm:text-base text-gray-600">Edit magazine issue</p>
      </div>

      <form onSubmit={handleSave} className="space-y-4 sm:space-y-6">
        <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Month <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={formData.month}
                onChange={(e) => setFormData({ ...formData, month: parseInt(e.target.value) })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                {months.map((month, index) => (
                  <option key={index} value={index + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Year <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min="2000"
                max="2100"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Title <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="e.g., Samachara Yogi Monthly"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Issue Number</label>
              <input
                type="text"
                value={formData.issueNumber}
                onChange={(e) => setFormData({ ...formData, issueNumber: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-base"
                placeholder="e.g., 123"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Volume</label>
              <input
                type="text"
                value={formData.volume}
                onChange={(e) => setFormData({ ...formData, volume: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-base"
                placeholder="e.g., Vol. 5"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Language <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={formData.language}
                onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="TELUGU">Telugu</option>
                <option value="ENGLISH">English</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4">Featured Image (Cover)</h3>
          
          {/* Current cover image preview */}
          {issue.featuredImage && !newFeaturedImage && (
            <div className="mb-4 sm:mb-6">
              <p className="text-sm font-medium text-gray-700 mb-2">Current cover image</p>
              <div className="relative w-full max-w-xs mx-auto sm:mx-0">
                <img
                  src={issue.featuredImage}
                  alt="Current cover"
                  className="w-full h-auto max-h-96 object-contain rounded-lg border-2 border-gray-200 shadow-md"
                />
              </div>
            </div>
          )}

          {/* New image preview */}
          {newFeaturedImage && (
            <div className="mb-4 sm:mb-6">
              <p className="text-sm font-medium text-gray-700 mb-2">New cover image preview</p>
              <div className="relative w-full max-w-xs mx-auto sm:mx-0">
                <img
                  src={URL.createObjectURL(newFeaturedImage)}
                  alt="New cover preview"
                  className="w-full h-auto max-h-96 object-contain rounded-lg border-2 border-blue-300 shadow-md"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setNewFeaturedImage(null)
                  }}
                  className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors shadow-lg touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                  title="Remove image"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2 text-center sm:text-left">{newFeaturedImage.name}</p>
            </div>
          )}
          
          <div
            {...getFeaturedRootProps()}
            className={`border-2 border-dashed rounded-lg p-6 sm:p-8 text-center cursor-pointer transition-colors touch-manipulation min-h-[120px] sm:min-h-[160px] flex flex-col items-center justify-center ${
              isFeaturedDragActive
                ? 'border-red-500 bg-red-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <input {...getFeaturedInputProps()} />
            {!newFeaturedImage && (
              <>
                <ImageIcon className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                {isFeaturedDragActive ? (
                  <p className="text-gray-600">Drop the image here...</p>
                ) : (
                  <>
                    <p className="text-gray-600 mb-2">
                      {issue.featuredImage ? 'Replace cover image' : 'Upload cover image'}
                    </p>
                    <p className="text-sm text-gray-500">
                      Supports PNG, JPG, JPEG
                    </p>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4">Current Pages ({issue.pages.length})</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
            {issue.pages.slice(0, 8).map((page) => (
              <div key={page.id} className="relative">
                <img
                  src={page.thumbnailUrl || page.imageUrl}
                  alt={`Page ${page.pageNumber}`}
                  className="w-full h-32 object-cover rounded border border-gray-200"
                />
                <span className="absolute bottom-1 right-1 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded">
                  {page.pageNumber}
                </span>
              </div>
            ))}
            {issue.pages.length > 8 && (
              <div className="flex items-center justify-center h-32 bg-gray-100 rounded border border-gray-200">
                <span className="text-gray-600 text-sm">+{issue.pages.length - 8} more</span>
              </div>
            )}
          </div>

          <label className="block text-sm font-medium mb-4">
            Replace All Pages (optional)
          </label>
          
          <div
            {...getPagesRootProps()}
            className={`border-2 border-dashed rounded-lg p-6 sm:p-8 text-center cursor-pointer transition-colors touch-manipulation min-h-[120px] sm:min-h-[160px] flex flex-col items-center justify-center ${
              isPagesDragActive
                ? 'border-red-500 bg-red-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <input {...getPagesInputProps()} />
            <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            {isPagesDragActive ? (
              <p className="text-gray-600">Drop the files here...</p>
            ) : (
              <>
                <p className="text-gray-600 mb-2">
                  Drag & drop new page images here, or click to select
                </p>
                <p className="text-sm text-gray-500">
                  This will replace all existing pages. Supports PNG, JPG, JPEG, PDF
                </p>
              </>
            )}
          </div>

          {newFiles.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-sm font-medium text-orange-600">
                ⚠️ {newFiles.length} new files will replace all {issue.pages.length} existing pages
              </p>
              {newFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-gray-500">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    className="p-1 hover:bg-gray-200 rounded"
                  >
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:flex-1 flex items-center justify-center gap-2 py-3 px-4 sm:px-6 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm sm:text-base touch-manipulation min-h-[44px]"
          >
            <Save className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
            <span className="whitespace-nowrap">{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowArchiveConfirm(true)}
            disabled={saving}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 sm:px-6 py-3 border-2 border-orange-500 text-orange-600 rounded-lg hover:bg-orange-50 transition-colors disabled:opacity-50 touch-manipulation min-h-[44px] text-sm sm:text-base font-medium"
          >
            <Archive className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
            <span className="whitespace-nowrap">Archive</span>
          </button>
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            disabled={saving}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 sm:px-6 py-3 border-2 border-red-500 text-red-600 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50 touch-manipulation min-h-[44px] text-sm sm:text-base font-medium"
          >
            <Trash2 className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
            <span className="whitespace-nowrap">Delete</span>
          </button>
        </div>
      </form>

      {/* Archive Confirmation Modal */}
      {showArchiveConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Archive Issue?</h3>
            <p className="text-gray-600 mb-6">
              This will hide the issue from the public site but keep all data and files for recovery. You can restore it later.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <button
                onClick={handleArchive}
                disabled={saving}
                className="flex-1 py-2.5 sm:py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 text-sm sm:text-base touch-manipulation min-h-[44px]"
              >
                {saving ? 'Archiving...' : 'Archive'}
              </button>
              <button
                onClick={() => setShowArchiveConfirm(false)}
                disabled={saving}
                className="flex-1 py-2.5 sm:py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 text-sm sm:text-base touch-manipulation min-h-[44px]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4 text-red-600">Delete Permanently?</h3>
            <p className="text-gray-600 mb-6">
              This will permanently delete the issue, all pages, and remove all files from storage. This action cannot be undone!
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <button
                onClick={handleDelete}
                disabled={saving}
                className="flex-1 py-2.5 sm:py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm sm:text-base touch-manipulation min-h-[44px]"
              >
                {saving ? 'Deleting...' : 'Delete Permanently'}
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={saving}
                className="flex-1 py-2.5 sm:py-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 text-sm sm:text-base touch-manipulation min-h-[44px]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


