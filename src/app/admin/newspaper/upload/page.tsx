'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'react-hot-toast'
import { Upload, Calendar, FileText, X, ArrowLeft, Image as ImageIcon } from 'lucide-react'
import { useDropzone } from 'react-dropzone'

export default function UploadNewspaperPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    title: '',
    edition: '',
    language: 'TELUGU',
    status: 'DRAFT',
  })
  const [files, setFiles] = useState<File[]>([])
  const [previewImage, setPreviewImage] = useState<File | null>(null)

  const { getRootProps: getPagesRootProps, getInputProps: getPagesInputProps, isDragActive: isPagesDragActive } = useDropzone({
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg'],
      'application/pdf': ['.pdf'],
    },
    onDrop: (acceptedFiles) => {
      // Check individual file sizes (max 2MB per file)
      const MAX_FILE_SIZE = 2 * 1024 * 1024 // 2MB per file
      const validFiles = acceptedFiles.filter(file => {
        if (file.size > MAX_FILE_SIZE) {
          toast.error(`${file.name} is too large (${(file.size / 1024 / 1024).toFixed(2)}MB). Maximum 2MB per file.`)
          return false
        }
        return true
      })
      setFiles(prev => [...prev, ...validFiles])
    },
    multiple: true,
  })

  const { getRootProps: getPreviewRootProps, getInputProps: getPreviewInputProps, isDragActive: isPreviewDragActive } = useDropzone({
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg'],
    },
    onDrop: (acceptedFiles) => {
      if (acceptedFiles[0]) {
        setPreviewImage(acceptedFiles[0])
      }
    },
    multiple: false,
  })

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (files.length === 0) {
      toast.error('Please upload at least one page')
      return
    }

    // Check total file size (Vercel has 4.5MB limit, so we'll use 4MB as safe limit)
    const MAX_TOTAL_SIZE = 4 * 1024 * 1024 // 4MB
    const totalSize = files.reduce((sum, file) => sum + file.size, 0) + (previewImage?.size || 0)
    
    if (totalSize > MAX_TOTAL_SIZE) {
      toast.error(`Total file size (${(totalSize / 1024 / 1024).toFixed(2)}MB) exceeds 4MB limit. Please upload fewer files at once or compress your images.`)
      return
    }

    setLoading(true)

    try {
      const uploadFormData = new FormData()
      uploadFormData.append('date', formData.date)
      uploadFormData.append('title', formData.title)
      uploadFormData.append('edition', formData.edition || '')
      uploadFormData.append('language', formData.language)
      uploadFormData.append('status', formData.status)

      if (previewImage) {
        uploadFormData.append('previewImage', previewImage)
      }

      files.forEach((file, index) => {
        uploadFormData.append(`pages`, file)
      })

      const res = await fetch('/api/admin/newspaper', {
        method: 'POST',
        body: uploadFormData,
      })

      let data
      try {
        data = await res.json()
      } catch {
        // If response is not JSON (413 error), handle it
        if (res.status === 413) {
          throw new Error('File size too large. Total upload size must be under 4MB. Please upload fewer files at once or compress your images.')
        }
        throw new Error('Upload failed - server error')
      }

      if (!res.ok) {
        if (res.status === 413) {
          throw new Error('File size too large. Total upload size must be under 4MB. Please upload fewer files at once or compress your images.')
        }
        throw new Error(data.error || 'Upload failed')
      }

      toast.success('Newspaper uploaded successfully!')
      router.push('/admin/newspaper')
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || 'Upload failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="mb-4 sm:mb-6">
        <Link
          href="/admin/newspaper"
          className="inline-flex items-center gap-2 text-sm sm:text-base text-gray-600 hover:text-gray-800 mb-3 sm:mb-4 touch-manipulation min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Newspapers</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold mb-1 sm:mb-2 text-gray-800 telugu">వార్తాపత్రిక అప్‌లోడ్</h1>
        <p className="text-sm sm:text-base text-gray-600">Upload a new newspaper issue</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
        <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Date <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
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
                placeholder="e.g., Samachara Yogi - Daily Edition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Edition</label>
              <input
                type="text"
                value={formData.edition}
                onChange={(e) => setFormData({ ...formData, edition: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-base"
                placeholder="e.g., Hyderabad"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Language <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={formData.language}
                onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-base"
              >
                <option value="TELUGU">Telugu</option>
                <option value="ENGLISH">English</option>
              </select>
            </div>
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

        <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
          <label className="block text-sm font-medium mb-3 sm:mb-4">
            Preview Image (Optional)
          </label>
          <p className="text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4">
            Upload a preview/thumbnail image for the newspaper. This will be shown on the homepage and listing pages.
          </p>
          
          <div
            {...getPreviewRootProps()}
            className={`border-2 border-dashed rounded-lg p-6 sm:p-8 text-center cursor-pointer transition-colors touch-manipulation min-h-[120px] sm:min-h-[160px] flex flex-col items-center justify-center ${
              isPreviewDragActive
                ? 'border-red-500 bg-red-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <input {...getPreviewInputProps()} />
            <ImageIcon className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            {previewImage ? (
              <div>
                <p className="text-gray-600 mb-2">{previewImage.name}</p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setPreviewImage(null)
                  }}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Remove
                </button>
              </div>
            ) : isPreviewDragActive ? (
              <p className="text-gray-600">Drop the image here...</p>
            ) : (
              <>
                <p className="text-gray-600 mb-2">
                  Drag & drop preview image here, or click to select
                </p>
                <p className="text-sm text-gray-500">
                  Supports PNG, JPG, JPEG
                </p>
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6">
          <label className="block text-sm font-medium mb-3 sm:mb-4">
            Pages <span className="text-red-500">*</span>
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
                  Drag & drop page images here, or click to select
                </p>
                <p className="text-sm text-gray-500">
                  Supports PNG, JPG, JPEG, PDF (Max 2MB per file, 4MB total)
                </p>
              </>
            )}
          </div>

          {files.length > 0 && (
            <div className="mt-4 space-y-2">
              {files.map((file, index) => (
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
            disabled={loading}
            className="flex-1 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm sm:text-base touch-manipulation min-h-[44px]"
          >
            {loading ? 'Uploading...' : 'Upload Newspaper'}
          </button>
          <Link
            href="/admin/newspaper"
            className="w-full sm:w-auto px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors text-center text-sm sm:text-base touch-manipulation min-h-[44px] flex items-center justify-center"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}

