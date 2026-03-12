'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'react-hot-toast'
import { Upload, Calendar, FileText, X, ArrowLeft, Image as ImageIcon } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { uploadFilesToSupabaseBatch } from '@/lib/supabase-client-upload'
import { pdfToImages } from '@/lib/pdf-to-images'
import { buildEditionPdfPath, buildPageImagePath, sanitizePathSegment } from '@/lib/storage-paths'
import { getSupabasePagesBucket } from '@/lib/supabase-buckets'
import { useUploadQueue } from '@/components/AdminUploadProvider'

export default function UploadNewspaperPage() {
  const router = useRouter()
  const { enqueueUpload } = useUploadQueue()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    title: '',
    edition: '',
    language: 'TELUGU',
    status: 'PUBLISHED',
  })
  const [uploadMode, setUploadMode] = useState<'pdf' | 'images'>('pdf')
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [imageFiles, setImageFiles] = useState<File[]>([])

  const { getRootProps: getPagesRootProps, getInputProps: getPagesInputProps, isDragActive: isPagesDragActive } = useDropzone({
    accept: uploadMode === 'pdf'
      ? { 'application/pdf': ['.pdf'] }
      : { 'image/*': ['.png', '.jpg', '.jpeg'] },
    multiple: uploadMode === 'images',
    onDrop: (acceptedFiles) => {
      const MAX_FILE_SIZE = 50 * 1024 * 1024
      const validFiles = acceptedFiles.filter(file => {
        if (file.size > MAX_FILE_SIZE) {
          toast.error(`${file.name} is too large (${(file.size / 1024 / 1024).toFixed(2)}MB). Maximum 50MB per file.`)
          return false
        }
        return true
      })

      if (uploadMode === 'pdf') {
        const pdf = validFiles[0]
        if (!pdf) return
        setPdfFile(pdf)
        setImageFiles([])
      } else {
        setImageFiles(prev => [...prev, ...validFiles])
        setPdfFile(null)
      }
    },
  })

  const removeFile = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (uploadMode === 'pdf' && !pdfFile) {
      toast.error('Please select a PDF file')
      return
    }
    if (uploadMode === 'images' && imageFiles.length === 0) {
      toast.error('Please upload at least one page image')
      return
    }

    setLoading(true)

    try {
      const snapshot = {
        formData: { ...formData },
        uploadMode,
        pdfFile,
        imageFiles: [...imageFiles],
      }

      enqueueUpload({
        label: `Newspaper • ${snapshot.formData.date}`,
        totalFiles: snapshot.uploadMode === 'images' ? snapshot.imageFiles.length : 1,
        run: async (update) => {
          const bucketName = getSupabasePagesBucket()
          const publishDate = snapshot.formData.date
          const editionKey = sanitizePathSegment(snapshot.formData.edition || snapshot.formData.title || 'edition')

          const pages: Array<{
            pageNumber: number
            imageUrl: string
            thumbnailUrl: string | null
            pdfUrl: string | null
            fileMimeType: string
            fileName: string
            bucketKey: string
            thumbnailKey: string | null
            width?: number
            height?: number
          }> = []

          const getImageSize = async (blob: Blob) => {
            try {
              const bitmap = await createImageBitmap(blob)
              const width = bitmap.width
              const height = bitmap.height
              bitmap.close()
              return { width, height }
            } catch {
              return { width: undefined, height: undefined }
            }
          }

          let pdfUrl: string | null = null

          if (snapshot.uploadMode === 'pdf' && snapshot.pdfFile) {
            update({ status: 'uploading', progress: 0, message: 'Extracting pages from PDF...' })
            const pageBlobs = await pdfToImages(snapshot.pdfFile, undefined, (current, total) => {
              update({
                status: 'uploading',
                progress: Math.round((current / total) * 25),
                message: `Rendering page ${current} of ${total}...`,
              })
            })
            const totalFiles = pageBlobs.length + 1
            update({ totalFiles })

            const pdfPath = buildEditionPdfPath(editionKey, publishDate)

            const pageItems = await Promise.all(
              pageBlobs.map(async (blob, index) => {
                const pageNum = index + 1
                const pageFile = new File([blob], `page-${pageNum}.jpg`, { type: 'image/jpeg' })
                const pagePath = buildPageImagePath(editionKey, publishDate, pageNum, 'jpg')
                const size = await getImageSize(blob)
                return {
                  pageNum,
                  file: pageFile,
                  path: pagePath,
                  size,
                }
              })
            )

            const uploads = await uploadFilesToSupabaseBatch(
              [
                {
                  file: snapshot.pdfFile,
                  path: pdfPath,
                  contentType: 'application/pdf',
                  upsert: true,
                },
                ...pageItems.map(item => ({
                  file: item.file,
                  path: item.path,
                  contentType: 'image/jpeg',
                  upsert: true,
                })),
              ],
              bucketName,
              (uploaded, total) => {
                update({
                  status: 'uploading',
                  progress: 25 + Math.round((uploaded / total) * 60),
                  message: `Uploading file ${uploaded} of ${total}...`,
                })
              }
            )

            const pdfUpload = uploads[0]
            pdfUrl = pdfUpload.url

            pageItems.forEach((item, index) => {
              const upload = uploads[index + 1]
              pages.push({
                pageNumber: item.pageNum,
                imageUrl: upload.url,
                thumbnailUrl: upload.url,
                pdfUrl,
                fileMimeType: 'image/jpeg',
                fileName: item.file.name,
                bucketKey: upload.key,
                thumbnailKey: null,
                width: item.size.width,
                height: item.size.height,
              })
            })
          }

          if (snapshot.uploadMode === 'images') {
            const sorted = [...snapshot.imageFiles].sort((a, b) => a.name.localeCompare(b.name))
            update({ totalFiles: sorted.length })
            const pageItems = await Promise.all(
              sorted.map(async (file, index) => {
                const pageNum = index + 1
                const ext = file.name.split('.').pop() || 'jpg'
                const pagePath = buildPageImagePath(editionKey, publishDate, pageNum, ext)
                const size = await getImageSize(file)
                return { pageNum, file, path: pagePath, size }
              })
            )

            const uploads = await uploadFilesToSupabaseBatch(
              pageItems.map(item => ({  
                file: item.file,
                path: item.path,
                contentType: item.file.type,
                upsert: true,
              })),
              bucketName,
              (uploaded, total) => {
                update({
                  status: 'uploading',
                  progress: 25 + Math.round((uploaded / total) * 60),
                  message: `Uploading file ${uploaded} of ${total}...`,
                })
              }
            )

            pageItems.forEach((item, index) => {
              const upload = uploads[index]
              pages.push({
                pageNumber: item.pageNum,
                imageUrl: upload.url,
                thumbnailUrl: upload.url,
                pdfUrl: null,
                fileMimeType: item.file.type || 'image/jpeg',
                fileName: item.file.name,
                bucketKey: upload.key,
                thumbnailKey: null,
                width: item.size.width,
                height: item.size.height,
              })
            })
          }

          update({ status: 'saving', progress: 92, message: 'Saving issue to database...' })
          const res = await fetch('/api/admin/newspaper', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              date: snapshot.formData.date,
              title: snapshot.formData.title,
              edition: snapshot.formData.edition || null,
              language: snapshot.formData.language,
              status: snapshot.formData.status,
              pages,
            }),
          })

          const data = await res.json()
          if (!res.ok) {
            throw new Error(data.error || 'Upload failed')
          }

          update({ status: 'saving', progress: 100, message: 'Finalized upload' })
        },
      })

      toast.success('Upload started in background. Track progress from the top-right icon.')
      router.push('/admin/newspaper')
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || 'Failed to start upload')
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
            Pages <span className="text-red-500">*</span>
          </label>
          <p className="text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4">
            The first page will automatically be used as the cover image.
          </p>

          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => { setUploadMode('pdf'); setImageFiles([]); }}
              className={`px-3 py-2 rounded-lg border text-sm font-medium ${
                uploadMode === 'pdf' ? 'bg-red-600 text-white border-red-600' : 'border-gray-300 text-gray-700'
              }`}
            >
              <FileText className="inline-block w-4 h-4 mr-2" /> PDF
            </button>
            <button
              type="button"
              onClick={() => { setUploadMode('images'); setPdfFile(null); }}
              className={`px-3 py-2 rounded-lg border text-sm font-medium ${
                uploadMode === 'images' ? 'bg-red-600 text-white border-red-600' : 'border-gray-300 text-gray-700'
              }`}
            >
              <ImageIcon className="inline-block w-4 h-4 mr-2" /> Images
            </button>
          </div>
          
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
                  {uploadMode === 'pdf'
                    ? 'Drag & drop a PDF here, or click to select'
                    : 'Drag & drop page images here, or click to select'}
                </p>
                <p className="text-sm text-gray-500">
                  {uploadMode === 'pdf'
                    ? 'PDF only (Max 50MB)'
                    : 'Supports PNG, JPG, JPEG (Max 50MB per file)'}
                </p>
              </>
            )}
          </div>

          {uploadMode === 'pdf' && pdfFile && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium">{pdfFile.name}</p>
                  <p className="text-xs text-gray-500">{(pdfFile.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPdfFile(null)}
                className="p-1 hover:bg-gray-200 rounded"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
          )}

          {uploadMode === 'images' && imageFiles.length > 0 && (
            <div className="mt-4 space-y-2">
              {imageFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-sm font-medium">
                        {file.name}
                        {index === 0 && (
                          <span className="ml-2 text-xs text-red-600 font-semibold">(Cover)</span>
                        )}
                      </p>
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
