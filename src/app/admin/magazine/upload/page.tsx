'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'react-hot-toast'
import { Upload, Calendar, FileText, X, ArrowLeft, Image as ImageIcon } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { uploadFileToSupabase, uploadFilesToSupabase } from '@/lib/supabase-client-upload'

export default function UploadMagazinePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    title: '',
    issueNumber: '',
    volume: '',
    language: 'TELUGU',
    status: 'DRAFT',
  })
  const [files, setFiles] = useState<File[]>([])
  const [featuredImage, setFeaturedImage] = useState<File | null>(null)

  const { getRootProps: getPagesRootProps, getInputProps: getPagesInputProps, isDragActive: isPagesDragActive } = useDropzone({
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg'],
      'application/pdf': ['.pdf'],
    },
    onDrop: (acceptedFiles) => {
      // Check individual file sizes (max 50MB per file - Supabase limit)
      const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB per file
      const validFiles = acceptedFiles.filter(file => {
        if (file.size > MAX_FILE_SIZE) {
          toast.error(`${file.name} is too large (${(file.size / 1024 / 1024).toFixed(2)}MB). Maximum 50MB per file.`)
          return false
        }
        return true
      })
      setFiles(prev => [...prev, ...validFiles])
    },
    multiple: true,
  })

  const { getRootProps: getFeaturedRootProps, getInputProps: getFeaturedInputProps, isDragActive: isFeaturedDragActive } = useDropzone({
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg'],
    },
    onDrop: (acceptedFiles) => {
      if (acceptedFiles[0]) {
        const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB per file
        if (acceptedFiles[0].size > MAX_FILE_SIZE) {
          toast.error(`Featured image is too large (${(acceptedFiles[0].size / 1024 / 1024).toFixed(2)}MB). Maximum 50MB.`)
          return
        }
        setFeaturedImage(acceptedFiles[0])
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

    setLoading(true)

    try {
      // Step 1: Upload files directly to Supabase Storage (bypasses Vercel's 4.5MB limit)
      toast.loading('Uploading files to storage...', { id: 'upload-files' })
      
      // Upload featured image if provided
      let featuredImageData = null
      if (featuredImage) {
        try {
          featuredImageData = await uploadFileToSupabase(featuredImage, 'featured')
          toast.success('Featured image uploaded', { id: 'upload-files' })
        } catch (error: any) {
          toast.error(`Failed to upload featured image: ${error.message}`, { id: 'upload-files' })
          throw error
        }
      }

      // Upload page files
      toast.loading(`Uploading ${files.length} page(s)...`, { id: 'upload-files' })
      const pageUploads = await uploadFilesToSupabase(
        files,
        'pages',
        'samachara-files',
        (uploaded, total) => {
          toast.loading(`Uploading ${uploaded}/${total} files...`, { id: 'upload-files' })
        }
      )

      toast.success('All files uploaded successfully!', { id: 'upload-files' })

      // Step 2: Send metadata to API to create database records
      toast.loading('Creating magazine issue...', { id: 'create-issue' })

      const pages = pageUploads.map((upload, index) => {
        const file = files[index]
        const isPdf = file.type === 'application/pdf'
        return {
          pageNumber: index + 1,
          imageUrl: upload.url,
          thumbnailUrl: null, // Thumbnails can be generated later if needed
          pdfUrl: isPdf ? upload.url : null,
          fileMimeType: upload.mimeType,
          fileName: file.name,
          bucketKey: upload.key,
          thumbnailKey: null,
        }
      })

      const response = await fetch('/api/admin/magazine', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          month: formData.month,
          year: formData.year,
          title: formData.title,
          issueNumber: formData.issueNumber || null,
          volume: formData.volume || null,
          language: formData.language,
          status: formData.status,
          featuredImage: featuredImageData ? {
            url: featuredImageData.url,
            key: featuredImageData.key,
            mimeType: featuredImageData.mimeType,
          } : null,
          pages,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create magazine issue')
      }

      toast.success('Magazine uploaded successfully!', { id: 'create-issue' })
      router.push('/admin/magazine')
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || 'Upload failed', { id: 'upload-files' })
      toast.error(error.message || 'Upload failed', { id: 'create-issue' })
    } finally {
      setLoading(false)
    }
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
        <h1 className="text-2xl sm:text-3xl font-bold mb-1 sm:mb-2 text-gray-800 telugu">మాగజైన్ అప్‌లోడ్</h1>
        <p className="text-sm sm:text-base text-gray-600">Upload a new magazine issue</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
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
          <label className="block text-sm font-medium mb-3 sm:mb-4">
            Featured Image (Cover)
          </label>
          
          {/* Image preview */}
          {featuredImage && (
            <div className="mb-4 sm:mb-6">
              <p className="text-sm font-medium text-gray-700 mb-2">Cover image preview</p>
              <div className="relative w-full max-w-xs mx-auto sm:mx-0">
                <img
                  src={URL.createObjectURL(featuredImage)}
                  alt="Cover preview"
                  className="w-full h-auto max-h-96 object-contain rounded-lg border-2 border-blue-300 shadow-md"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setFeaturedImage(null)
                  }}
                  className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors shadow-lg touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
                  title="Remove image"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2 text-center sm:text-left">{featuredImage.name}</p>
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
            {!featuredImage && (
              <>
                <ImageIcon className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                {isFeaturedDragActive ? (
                  <p className="text-gray-600">Drop the image here...</p>
                ) : (
                  <>
                    <p className="text-gray-600 mb-2">
                      Drag & drop cover image here, or click to select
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
                  Supports PNG, JPG, JPEG, PDF (Max 50MB per file)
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
            {loading ? 'Uploading...' : 'Upload Magazine'}
          </button>
          <Link
            href="/admin/magazine"
            className="w-full sm:w-auto px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors text-center text-sm sm:text-base touch-manipulation min-h-[44px] flex items-center justify-center"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}

