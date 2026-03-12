'use client'

/* eslint-disable @next/next/no-img-element */
import { useCallback, useState } from 'react'
import { X, Copy, Share2 } from 'lucide-react'
import { cropImageSection } from '@/lib/crop-image'

interface CroppedSection {
  id: string
  x: number
  y: number
  width: number
  height: number
  label?: string
  shareSlug: string
  imageUrl?: string
}

interface ShareDialogProps {
  section: CroppedSection
  imageUrl: string
  pageNumber: number
  publicationTitle: string
  onClose: () => void
}

export function ShareDialog({
  section,
  imageUrl,
  pageNumber,
  publicationTitle,
  onClose,
}: ShareDialogProps) {
  const [copied, setCopied] = useState(false)
  const [croppedImage, setCroppedImage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/clip/${section.shareSlug}`

  // Load cropped image
  const loadCroppedImage = useCallback(async () => {
    try {
      const cropped = await cropImageSection(imageUrl, section.x, section.y, section.width, section.height)
      setCroppedImage(cropped)
    } catch (error) {
      console.error('Failed to crop image:', error)
    } finally {
      setIsLoading(false)
    }
  }, [imageUrl, section.x, section.y, section.width, section.height])

  // Load image on mount
  const dialogRef = useCallback(
    (el: HTMLDivElement | null) => {
      if (el) loadCroppedImage()
    },
    [loadCroppedImage]
  )

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const shareText = `Check this out from ${publicationTitle}: ${section.label || `Page ${pageNumber}`}`

  const shareLinks = {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(shareText + '\n' + shareUrl)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
  }

  return (
    <div ref={dialogRef} className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full shadow-xl">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-lg font-semibold">Share Clip</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Cropped Image Preview */}
          {isLoading ? (
            <div className="bg-gray-100 rounded h-48 flex items-center justify-center">
              <p className="text-gray-500">Loading preview...</p>
            </div>
          ) : croppedImage ? (
            <img src={croppedImage} alt="Cropped section" className="w-full rounded border" />
          ) : (
            <div className="bg-gray-100 rounded h-48 flex items-center justify-center">
              <p className="text-gray-500">Failed to load image</p>
            </div>
          )}

          {/* Info */}
          <div className="text-sm">
            <p className="text-gray-600">{publicationTitle}</p>
            {section.label && <p className="font-medium">{section.label}</p>}
          </div>

          {/* Share URL */}
          <div className="flex gap-2">
            <input
              type="text"
              value={shareUrl}
              readOnly
              className="flex-1 px-3 py-2 border rounded text-sm bg-gray-50"
            />
            <button
              onClick={handleCopyLink}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded flex items-center gap-2 transition"
            >
              <Copy size={16} />
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>

          {/* Social Share Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <a
              href={shareLinks.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 bg-green-100 hover:bg-green-200 rounded text-center text-sm font-medium transition"
            >
              WhatsApp
            </a>
            <a
              href={shareLinks.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 bg-blue-100 hover:bg-blue-200 rounded text-center text-sm font-medium transition"
            >
              Facebook
            </a>
            <a
              href={shareLinks.twitter}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 bg-sky-100 hover:bg-sky-200 rounded text-center text-sm font-medium transition"
            >
              X/Twitter
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-gray-50 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded font-medium transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
