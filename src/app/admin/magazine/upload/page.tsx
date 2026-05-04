'use client'

/* eslint-disable react/no-unescaped-entities */
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'react-hot-toast'
import { Upload, Calendar, FileText, X, ArrowLeft, Image as ImageIcon } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { uploadFilesToSupabaseBatch, type ClientUploadResult } from '@/lib/supabase-client-upload'
import { pdfToImages } from '@/lib/pdf-to-images'
import { buildEditionFolder, buildEditionPdfPath, buildPageImagePath, sanitizePathSegment } from '@/lib/storage-paths'
import { useUploadQueue } from '@/components/AdminUploadProvider'

export default function UploadMagazinePage() {
  const router = useRouter()
  const { enqueueUpload } = useUploadQueue()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    title: '',
    issueNumber: '',
    volume: '',
    language: 'TELUGU',
    status: 'PUBLISHED',
  })
  const [uploadMode, setUploadMode] = useState<'pdf' | 'images'>('pdf')
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [featuredImage, setFeaturedImage] = useState<File | null>(null)

  const { getRootProps: getPagesRootProps, getInputProps: getPagesInputProps, isDragActive: isPagesDragActive } = useDropzone({
    accept: uploadMode === 'pdf'
      ? { 'application/pdf': ['.pdf'] }
      : { 'image/*': ['.png', '.jpg', '.jpeg'] },
    multiple: uploadMode === 'images',
    onDrop: (acceptedFiles) => {
      const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB per file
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
    setImageFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (uploadMode === 'pdf' && !pdfFile) {
      toast.error('Please upload a PDF file')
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
        featuredImage,
      }

      enqueueUpload({
        label: `Magazine • ${snapshot.formData.month}/${snapshot.formData.year}`,
        totalFiles: snapshot.uploadMode === 'images' ? snapshot.imageFiles.length : 1,
        run: async (update) => {
          const publishDate = `${snapshot.formData.year}-${String(snapshot.formData.month).padStart(2, '0')}-01`
          const editionKey = `magazine-${sanitizePathSegment(snapshot.formData.title || `${snapshot.formData.year}-${snapshot.formData.month}`)}`

          const uploadQueue: Array<{
            kind: 'featured' | 'pdf' | 'page'
            file: File
            path: string
            contentType: string
            pageNum?: number
            size?: { width?: number; height?: number }
          }> = []

          if (snapshot.featuredImage) {
            const coverExt = snapshot.featuredImage.name.split('.').pop() || 'jpg'
            const coverPath = `${buildEditionFolder(editionKey, publishDate)}/cover.${coverExt}`
            uploadQueue.push({
              kind: 'featured',
              file: snapshot.featuredImage,
              path: coverPath,
              contentType: snapshot.featuredImage.type,
            })
          }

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

          if (snapshot.uploadMode === 'pdf' && snapshot.pdfFile) {
            update({ status: 'uploading', progress: 0, message: 'Extracting pages from PDF...' })
            const pdfPath = buildEditionPdfPath(editionKey, publishDate)
            uploadQueue.push({
              kind: 'pdf',
              file: snapshot.pdfFile,
              path: pdfPath,
              contentType: 'application/pdf',
            })

            const pageBlobs = await pdfToImages(snapshot.pdfFile, undefined, (current, total) => {
              update({
                status: 'uploading',
                progress: Math.round((current / total) * 25),
                message: `Rendering page ${current} of ${total}...`,
              })
            })
            const totalFiles = pageBlobs.length + 1 + (snapshot.featuredImage ? 1 : 0)
            update({ totalFiles })
            const pageItems = await Promise.all(
              pageBlobs.map(async (blob, index) => {
                const pageNum = index + 1
                const pageFile = new File([blob], `page-${pageNum}.jpg`, { type: 'image/jpeg' })
                const pagePath = buildPageImagePath(editionKey, publishDate, pageNum, 'jpg')
                const size = await getImageSize(blob)
                return { pageNum, file: pageFile, path: pagePath, size }
              })
            )

            pageItems.forEach(item => {
              uploadQueue.push({
                kind: 'page',
                file: item.file,
                path: item.path,
                contentType: 'image/jpeg',
                pageNum: item.pageNum,
                size: item.size,
              })
            })
          }

          if (snapshot.uploadMode === 'images') {
            const sorted = [...snapshot.imageFiles].sort((a, b) => a.name.localeCompare(b.name))
            const totalFiles = sorted.length + (snapshot.featuredImage ? 1 : 0)
            update({ totalFiles })
            const pageItems = await Promise.all(
              sorted.map(async (file, index) => {
                const pageNum = index + 1
                const ext = file.name.split('.').pop() || 'jpg'
                const pagePath = buildPageImagePath(editionKey, publishDate, pageNum, ext)
                const size = await getImageSize(file)
                return { pageNum, file, path: pagePath, size }
              })
            )

            pageItems.forEach(item => {
              uploadQueue.push({
                kind: 'page',
                file: item.file,
                path: item.path,
                contentType: item.file.type,
                pageNum: item.pageNum,
                size: item.size,
              })
            })
          }

          const uploads = await uploadFilesToSupabaseBatch(
            uploadQueue.map(item => ({
              file: item.file,
              path: item.path,
              contentType: item.contentType,
              upsert: true,
            })),
            'samachara-yogi-media',
            (uploaded, total) => {
              update({
                status: 'uploading',
                progress: 25 + Math.round((uploaded / total) * 60),
                message: `Uploading file ${uploaded} of ${total}...`,
              })
            }
          )

          let featuredImageData: ClientUploadResult | null = null
          let pdfUrl: string | null = null

          uploadQueue.forEach((item, index) => {
            const upload = uploads[index]
            if (item.kind === 'featured') {
              featuredImageData = upload
              return
            }
            if (item.kind === 'pdf') {
              pdfUrl = upload.url
              return
            }
            if (item.kind === 'page') {
              pages.push({
                pageNumber: item.pageNum || 0,
                imageUrl: upload.url,
                thumbnailUrl: upload.url,
                pdfUrl,
                fileMimeType: item.contentType || 'image/jpeg',
                fileName: item.file.name,
                bucketKey: upload.key,
                thumbnailKey: null,
                width: item.size?.width,
                height: item.size?.height,
              })
            }
          })

          const finalFeaturedImage = featuredImageData as ClientUploadResult | null
          update({ status: 'saving', progress: 92, message: 'Saving issue to database...' })
          const response = await fetch('/api/admin/magazine', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              month: snapshot.formData.month,
              year: snapshot.formData.year,
              title: snapshot.formData.title,
              issueNumber: snapshot.formData.issueNumber || null,
              volume: snapshot.formData.volume || null,
              language: snapshot.formData.language,
              status: snapshot.formData.status,
              featuredImage: finalFeaturedImage
                ? {
                    url: finalFeaturedImage.url,
                    key: finalFeaturedImage.key,
                    mimeType: finalFeaturedImage.mimeType,
                  }
                : null,
              pages,
            }),
          })

          const data = await response.json()
          if (!response.ok) {
            throw new Error(data.error || 'Failed to create magazine issue')
          }

          update({ status: 'saving', progress: 100, message: 'Finalized upload' })
          
          // Refresh the router to update the admin magazine list
          toast.success(`Magazine issue for ${snapshot.formData.month}/${snapshot.formData.year} created!`)
          router.refresh()
        },
      })

      toast.success('Upload started in background. Track progress from the top-right icon.')
      router.push('/admin/magazine')
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || 'Failed to start upload')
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
          {/* eslint-disable react/no-unescaped-entities */}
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

