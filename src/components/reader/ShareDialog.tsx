'use client'

import React, { useState, useEffect } from 'react'
import { X, Share2, Download, ExternalLink, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { cropImageSection } from '@/lib/crop-image'

interface CroppedSection {
  id: string
  x: number
  y: number
  width: number
  height: number
  label?: string
  shareSlug?: string
  imageUrl?: string | null
}

interface ShareDialogProps {
  section: CroppedSection
  issue: { id: string; title: string; dateLabel?: string }
  type: 'magazine' | 'epaper'
  pageImageUrl: string
  pageNumber?: number
  onClose: () => void
}

export function ShareDialog({
  section,
  issue,
  type,
  pageImageUrl,
  pageNumber,
  onClose,
}: ShareDialogProps) {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const shareSlug = section.shareSlug
  const shareUrl = shareSlug
    ? `${origin}/clip/${shareSlug}`
    : `${origin}/${type}/${issue.id}?page=${pageNumber || 1}`

  const [croppedImage, setCroppedImage] = useState<string | null>(section.imageUrl || null)
  const [isLoading, setIsLoading] = useState(!section.imageUrl)

  useEffect(() => {
    if (section.imageUrl) {
      setCroppedImage(section.imageUrl)
      setIsLoading(false)
      return
    }

    let active = true
    setIsLoading(true)

    const displayClipUrl = shareUrl ? shareUrl.replace(/^https?:\/\//, '') : (section.shareSlug ? `samacharayogi.in/clip/${section.shareSlug}` : 'samacharayogi.in')
    cropImageSection(pageImageUrl, section.x, section.y, section.width, section.height, {
      logoUrl: '/Samachara%20Yogi%20Logo%20copy.png',
      websiteStr: displayClipUrl,
      dateStr: issue.dateLabel,
      pageStr: pageNumber !== undefined ? `Page ${pageNumber}` : undefined,
      quality: 0.96,
    })
      .then((dataUrl) => {
        if (active) {
          setCroppedImage(dataUrl)
          setIsLoading(false)
        }
      })
      .catch((err) => {
        console.warn('ShareDialog crop fallback:', err)
        if (active) {
          setCroppedImage(pageImageUrl)
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [pageImageUrl, section, issue.dateLabel, pageNumber])

  const handleDownload = () => {
    if (!croppedImage) return
    const link = document.createElement('a')
    link.href = croppedImage
    const safeDate = issue.dateLabel ? issue.dateLabel.replace(/[^a-zA-Z0-9]/g, '-') : 'news'
    link.download = `samachara-yogi-clip-${safeDate}-p${pageNumber || 1}.jpg`
    link.click()
    toast.success('Download started')
  }

  const handleNativeShare = async () => {
    if (navigator.share && shareUrl) {
      try {
        await navigator.share({
          title: issue.title || 'Samachara Yogi Clip',
          text: `Check out this article clip from ${issue.title}:`,
          url: shareUrl,
        })
      } catch {
        // User cancelled share
      }
    } else if (shareUrl) {
      await navigator.clipboard.writeText(shareUrl)
      toast.success('Link copied to clipboard!')
    }
  }

  const openShareWindow = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const shareText = `Check out this article clip from ${issue.title}`

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs animate-fade-in select-none font-sans"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl w-full max-w-[340px] sm:max-w-[360px] overflow-hidden animate-scale-in flex flex-col border border-gray-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header (Matching Reference: "Share It" + [x]) */}
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#f1f3f5] border-b border-gray-300">
          <h3 className="text-sm font-bold text-gray-800">
            Share It
          </h3>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded border border-gray-400/80 bg-white hover:bg-gray-100 text-gray-700 text-xs font-bold transition-colors cursor-pointer"
            title="Close"
          >
            <X size={12} strokeWidth={3} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-3.5 flex flex-col items-center gap-3">
          {/* Cropped News Image View */}
          <div className="w-full bg-white flex items-center justify-center overflow-hidden min-h-[160px] max-h-[320px]">
            {isLoading ? (
              <div className="flex flex-col items-center gap-2 text-gray-500 py-12">
                <Loader2 className="w-7 h-7 animate-spin text-red-600" />
                <span className="text-[11px] font-semibold">Loading clip...</span>
              </div>
            ) : croppedImage ? (
              <img
                src={croppedImage}
                alt={section.label || 'Article clip'}
                className="max-w-full max-h-[300px] h-auto object-contain block border border-gray-200 shadow-xs"
              />
            ) : (
              <div className="text-center p-6 text-gray-400 text-xs">
                Clip preview unavailable
              </div>
            )}
          </div>

          {/* URL Input Box */}
          <div className="w-full">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onClick={(e) => (e.target as HTMLInputElement).select()}
              className="w-full bg-white border border-gray-300 rounded px-2.5 py-1 text-[11px] font-mono text-gray-800 focus:outline-none focus:border-blue-500 select-all cursor-text truncate"
            />
          </div>

          {/* 4 Social Share Buttons Grid: Facebook, X, WhatsApp, Email */}
          <div className="w-full grid grid-cols-4 rounded overflow-hidden">
            {/* Facebook */}
            <button
              onClick={() =>
                openShareWindow(
                  `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`
                )
              }
              className="bg-[#3b5998] hover:bg-[#324d84] text-white py-2 flex items-center justify-center transition active:scale-95 cursor-pointer"
              title="Share on Facebook"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </button>

            {/* X / Twitter */}
            <button
              onClick={() =>
                openShareWindow(
                  `https://twitter.com/intent/tweet?url=${encodeURIComponent(
                    shareUrl
                  )}&text=${encodeURIComponent(shareText)}`
                )
              }
              className="bg-[#000000] hover:bg-neutral-800 text-white py-2 flex items-center justify-center transition active:scale-95 cursor-pointer"
              title="Share on X"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </button>

            {/* WhatsApp */}
            <button
              onClick={() =>
                openShareWindow(
                  `https://wa.me/?text=${encodeURIComponent(`${shareText} • ${shareUrl}`)}`
                )
              }
              className="bg-[#25d366] hover:bg-[#20ba59] text-white py-2 flex items-center justify-center transition active:scale-95 cursor-pointer"
              title="Share on WhatsApp"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
              </svg>
            </button>

            {/* Email */}
            <button
              onClick={() => {
                window.location.href = `mailto:?subject=${encodeURIComponent(
                  shareText
                )}&body=${encodeURIComponent(shareUrl)}`
              }}
              className="bg-[#e91e63] hover:bg-[#d81b60] text-white py-2 flex items-center justify-center transition active:scale-95 cursor-pointer"
              title="Share via Email"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M0 3v18h24v-18h-24zm6.623 7.929l-4.623 4.714v-9.428l4.623 4.714zm1.441 1.467l3.936 4.015 3.936-4.015 6.064 6.604h-20l6.064-6.604zm9.313-1.467l4.623-4.714v9.428l-4.623-4.714zm-5.377-1.399l-9.948-10.53h19.896l-9.948 10.53z" />
              </svg>
            </button>
          </div>

          {/* Action Row 1: Open & Download */}
          <div className="w-full grid grid-cols-2 gap-2">
            {shareSlug ? (
              <a
                href={`/clip/${shareSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded bg-[#5a6877] hover:bg-[#4a5563] text-white font-bold text-xs transition active:scale-95 cursor-pointer shadow-xs"
              >
                <ExternalLink size={13} />
                <span>Open</span>
              </a>
            ) : (
              <button
                onClick={onClose}
                className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded bg-[#5a6877] hover:bg-[#4a5563] text-white font-bold text-xs transition active:scale-95 cursor-pointer shadow-xs"
              >
                <span>Close</span>
              </button>
            )}

            <button
              onClick={handleDownload}
              disabled={!croppedImage}
              className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded bg-[#337ab7] hover:bg-[#286090] text-white font-bold text-xs transition active:scale-95 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              <Download size={13} />
              <span>Download</span>
            </button>
          </div>

          {/* Action Row 2: Share Button */}
          <div className="w-full flex justify-center">
            <button
              onClick={handleNativeShare}
              className="flex items-center justify-center gap-1.5 px-6 py-1.5 rounded bg-[#222222] hover:bg-black text-white font-bold text-xs transition active:scale-95 cursor-pointer shadow-xs"
            >
              <Share2 size={13} />
              <span>Share</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
