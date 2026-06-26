'use client'

import React, { useState, useEffect, useRef } from 'react'
import { X, Copy, Check, Share2, MessageCircle, Mail, Loader2 } from 'lucide-react'
import { cropImageSection } from '@/lib/crop-image'
import toast from 'react-hot-toast'

interface CreateClipDialogProps {
  pageId: string
  imageUrl: string
  rect: { x: number; y: number; width: number; height: number }
  onClose: () => void
  onSuccess?: () => void
}

export function CreateClipDialog({ pageId, imageUrl, rect, onClose, onSuccess }: CreateClipDialogProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Generate cropped preview and create the db record automatically on mount
  useEffect(() => {
    let active = true

    async function initializeClip() {
      try {
        setIsLoading(true)
        setError(null)

        // 1. Generate crop preview client-side (via CORS bypass proxy)
        const origin = typeof window !== 'undefined' ? window.location.origin : ''
        const absoluteImageUrl = imageUrl.startsWith('/') ? `${origin}${imageUrl}` : imageUrl
        const proxiedUrl = `${origin}/api/media-proxy?url=${encodeURIComponent(absoluteImageUrl)}`
        const croppedDataUrl = await cropImageSection(
          proxiedUrl,
          rect.x,
          rect.y,
          rect.width,
          rect.height
        ).catch((err) => {
          console.warn('Canvas crop failed:', err)
          return null
        })

        if (!active) return

        if (croppedDataUrl) {
          setPreviewUrl(croppedDataUrl)
        }

        // 2. Auto-save the clip in the database (uploads base64 crop to R2)
        const response = await fetch('/api/clip', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pageId,
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
            label: 'Article Snippet', // Default generic label
            imageBase64: croppedDataUrl, // Auto upload crop to R2
          }),
        })

        if (!response.ok) {
          throw new Error('Failed to auto-save clip')
        }

        const data = await response.json()
        
        if (active) {
          const siteUrl = 'https://www.samacharayogi.in'
          const url = `${siteUrl}/clip/${data.shareSlug}`
          setShareUrl(url)
          onSuccess?.()
        }
      } catch (err) {
        console.error('Error during automatic clip creation:', err)
        if (active) {
          setError('Failed to generate sharing link. Please close and try again.')
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    initializeClip()
    return () => {
      active = false
    }
  }, [pageId, imageUrl, rect])

  const handleCopyLink = async () => {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      toast.success('Link copied to clipboard!')
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy text:', err)
    }
  }

  const openShare = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const shareText = 'Check out this news article clip'

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-in flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-bold text-gray-800">
            Share Article Clip
          </h3>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Preview Container */}
          <div className="bg-gray-50 border rounded-xl overflow-hidden flex items-center justify-center relative min-h-[160px] max-h-[280px]">
            {isLoading ? (
              <div className="flex flex-col items-center gap-2 text-gray-500 py-12">
                <Loader2 className="w-8 h-8 animate-spin text-red-600" />
                <span className="text-sm font-medium">Extracting preview and generating link...</span>
              </div>
            ) : previewUrl ? (
              <img 
                src={previewUrl} 
                alt="Crop preview" 
                className="max-w-full max-h-[280px] object-contain p-2 block animate-fade-in"
              />
            ) : (
              <div className="text-center p-6 text-gray-500 py-12">
                <p className="text-sm">Cropped preview generated</p>
                <p className="text-xs text-gray-400 mt-1">Full image context will be shared</p>
              </div>
            )}
          </div>

          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl">
              {error}
            </div>
          )}

          {!isLoading && shareUrl && (
            /* Share / Success Panel */
            <div className="space-y-5 animate-fade-in">
              {/* Share URL copy bar */}
              <div className="flex items-center gap-2 border border-gray-300 bg-gray-50 p-2 rounded-xl">
                <input 
                  type="text" 
                  readOnly 
                  value={shareUrl} 
                  className="flex-1 bg-transparent border-none text-xs font-mono select-all focus:outline-none px-2 text-gray-600"
                />
                <button
                  onClick={handleCopyLink}
                  className="p-2 rounded-lg bg-white border hover:bg-gray-50 text-gray-600 transition flex items-center justify-center gap-1.5 text-xs font-medium"
                >
                  {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  Copy
                </button>
              </div>

              {/* Social Buttons grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <button
                  onClick={() => openShare(`https://wa.me/?text=${encodeURIComponent(`${shareText} • ${shareUrl}`)}`)}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-200 hover:bg-green-50 hover:border-green-300 transition group"
                >
                  <MessageCircle className="w-6 h-6 text-green-600 group-hover:scale-110 transition-transform" />
                  <span className="text-xs text-gray-600 font-medium mt-1.5">WhatsApp</span>
                </button>

                <button
                  onClick={() => openShare(`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`)}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-200 hover:bg-blue-50 hover:border-blue-300 transition group"
                >
                  <Share2 className="w-6 h-6 text-blue-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs text-gray-600 font-medium mt-1.5">Telegram</span>
                </button>

                <button
                  onClick={() => openShare(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`)}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-200 hover:bg-indigo-50 hover:border-indigo-300 transition group"
                >
                  <Share2 className="w-6 h-6 text-indigo-700 group-hover:scale-110 transition-transform" />
                  <span className="text-xs text-gray-600 font-medium mt-1.5">Facebook</span>
                </button>

                <button
                  onClick={() => {
                    window.location.href = `mailto:?subject=${encodeURIComponent(shareText)}&body=${encodeURIComponent(shareUrl)}`
                  }}
                  className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-200 hover:bg-red-50 hover:border-red-300 transition group"
                >
                  <Mail className="w-6 h-6 text-red-500 group-hover:scale-110 transition-transform" />
                  <span className="text-xs text-gray-600 font-medium mt-1.5">Email</span>
                </button>
              </div>

              <div className="pt-4 flex">
                <button
                  onClick={onClose}
                  className="w-full py-2.5 bg-gray-800 text-white rounded-xl font-medium hover:bg-gray-900 transition text-sm"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
