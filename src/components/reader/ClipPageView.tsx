'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  Home,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Share2,
  Copy,
  Check,
  Download,
  ExternalLink,
  Facebook,
  Linkedin,
  Mail,
  ChevronRight,
  Newspaper,
  BookOpen,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { cropImageSection } from '@/lib/crop-image'

interface ClipPageViewProps {
  section: {
    id: string
    x: number
    y: number
    width: number
    height: number
    label?: string | null
    shareSlug: string
    imageUrl?: string | null
  }
  page: {
    id: string
    pageNumber: number
    imageUrl: string
  }
  publicationTitle: string
  dateLabel: string
  sourcePageUrl: string
  shareUrl: string
}

export function ClipPageView({
  section,
  page,
  publicationTitle,
  dateLabel,
  sourcePageUrl,
  shareUrl,
}: ClipPageViewProps) {
  const [clipImage, setClipImage] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const viewerContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    setIsLoading(true)

    // Generate clean, ultra-high-resolution supersampled crop with exact clip URL
    const displayClipUrl = shareUrl ? shareUrl.replace(/^https?:\/\//, '') : `samacharayogi.in/clip/${section.shareSlug}`
    cropImageSection(page.imageUrl, section.x, section.y, section.width, section.height, {
      logoUrl: '/Samachara%20Yogi%20Logo%20copy.png',
      websiteStr: displayClipUrl,
      dateStr: dateLabel,
      pageStr: `Page ${page.pageNumber}`,
      sourceUrl: sourcePageUrl,
      quality: 0.98,
    })
      .then((dataUrl) => {
        if (active) {
          setClipImage(dataUrl)
          setIsLoading(false)
        }
      })
      .catch((err) => {
        console.warn('ClipPageView crop generation fallback:', err)
        if (active) {
          setClipImage(section.imageUrl || page.imageUrl)
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [section.x, section.y, section.width, section.height, section.imageUrl, page.imageUrl, page.pageNumber, dateLabel, sourcePageUrl])

  const shareText = `${section.label || publicationTitle} (${dateLabel} • Page ${page.pageNumber}) - Samachara Yogi`

  const handleZoom = (delta: number) => {
    setZoom((prev) => Math.max(0.75, Math.min(3, parseFloat((prev + delta).toFixed(2)))))
  }

  const resetZoom = () => setZoom(1)

  const toggleFullscreen = () => {
    if (!viewerContainerRef.current) return
    if (!document.fullscreenElement) {
      viewerContainerRef.current.requestFullscreen().catch(() => {})
      setIsFullscreen(true)
    } else {
      document.exitFullscreen().catch(() => {})
      setIsFullscreen(false)
    }
  }

  const openShare = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      toast.success('Link copied to clipboard!')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Failed to copy link')
    }
  }

  const handleDownload = () => {
    if (!clipImage) return
    const link = document.createElement('a')
    link.href = clipImage
    link.download = `samachara-yogi-clip-page-${page.pageNumber}.jpg`
    link.click()
    toast.success('Downloading high-resolution clip...')
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans selection:bg-red-100">
      {/* Integrated Samachara Yogi Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/Samachara%20Yogi%20Logo%20copy.png"
              alt="Samachara Yogi Logo"
              className="h-9 sm:h-11 w-auto object-contain"
            />
          </Link>

          <nav className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm font-semibold text-gray-700">
            <Link href="/" className="hover:text-red-600 transition flex items-center gap-1.5">
              <Home size={15} />
              <span className="hidden sm:inline">Home</span>
            </Link>
            <Link href="/epaper" className="hover:text-red-600 transition flex items-center gap-1.5">
              <Newspaper size={15} />
              <span>E-Paper</span>
            </Link>
            <Link href="/magazine" className="hover:text-red-600 transition flex items-center gap-1.5">
              <BookOpen size={15} />
              <span className="hidden sm:inline">Magazine</span>
            </Link>
            <Link
              href={sourcePageUrl}
              className="bg-red-600 hover:bg-red-700 text-white px-3.5 py-1.5 rounded-full font-bold text-xs flex items-center gap-1.5 shadow-sm transition active:scale-95"
            >
              <span>Full Issue (Page {page.pageNumber})</span>
              <ExternalLink size={12} />
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        {/* Breadcrumbs Navigation */}
        <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
          <Link href="/" className="hover:text-gray-900 transition">Home</Link>
          <ChevronRight size={12} className="text-gray-400" />
          <Link href="/epaper" className="hover:text-gray-900 transition">E-Paper</Link>
          <ChevronRight size={12} className="text-gray-400" />
          <Link href={sourcePageUrl} className="hover:text-gray-900 transition">{publicationTitle}</Link>
          <ChevronRight size={12} className="text-gray-400" />
          <span className="text-red-600 font-bold">Article Clip (Page {page.pageNumber})</span>
        </div>

        {/* Title Bar & Quick Actions */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-red-600 bg-red-50 px-2.5 py-1 rounded-full border border-red-100">
              Newspaper Clip • Page {page.pageNumber}
            </span>
            <h1 className="text-lg sm:text-2xl font-extrabold text-gray-900 mt-2">
              {section.label || publicationTitle}
            </h1>
            <p className="text-xs text-gray-500 font-medium mt-1">
              Published on {dateLabel} • Samachara Yogi Telugu Daily
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleCopyLink}
              className="px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
            >
              {copied ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy Link'}</span>
            </button>

            <button
              onClick={handleDownload}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95"
            >
              <Download size={14} />
              <span>Download Image</span>
            </button>
          </div>
        </div>

        {/* Interactive Clip Viewer Container with Zoom & Pan */}
        <div
          ref={viewerContainerRef}
          className={`relative bg-slate-900 rounded-2xl overflow-hidden shadow-xl border border-gray-800 flex flex-col items-center justify-center min-h-[480px] ${
            isFullscreen ? 'p-6 fixed inset-0 z-50 rounded-none' : 'p-4 sm:p-8'
          }`}
        >
          {/* Floating Zoom & Viewing Toolbar */}
          <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-black/75 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-white/20 shadow-lg text-white">
            <button
              onClick={() => handleZoom(0.25)}
              disabled={zoom >= 3}
              className="p-1.5 hover:bg-white/20 rounded-full transition disabled:opacity-30 cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn size={16} />
            </button>
            <button
              onClick={() => handleZoom(-0.25)}
              disabled={zoom <= 0.75}
              className="p-1.5 hover:bg-white/20 rounded-full transition disabled:opacity-30 cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut size={16} />
            </button>
            <span className="text-[11px] font-mono font-bold px-1 select-none">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={resetZoom}
              className="p-1.5 hover:bg-white/20 rounded-full transition cursor-pointer"
              title="Reset Zoom (100%)"
            >
              <RotateCcw size={15} />
            </button>
            <div className="w-px h-3.5 bg-white/30 mx-0.5" />
            <button
              onClick={toggleFullscreen}
              className="p-1.5 hover:bg-white/20 rounded-full transition cursor-pointer"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          </div>

          {/* High-Resolution News Clip Canvas Display */}
          <div className="w-full flex-1 flex items-center justify-center overflow-auto p-2">
            {isLoading ? (
              <div className="flex flex-col items-center gap-3 text-gray-400 py-24">
                <div className="w-9 h-9 border-3 border-red-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-semibold">Loading high-resolution article clip...</span>
              </div>
            ) : clipImage ? (
              <div
                className="transition-transform duration-150 flex items-center justify-center max-w-full"
                style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
              >
                <img
                  src={clipImage}
                  alt={section.label || 'Samachara Yogi Newspaper Clip'}
                  className="max-w-full max-h-[75vh] h-auto object-contain rounded shadow-2xl block select-none bg-white"
                  style={{
                    imageRendering: zoom > 1 ? '-webkit-optimize-contrast' : 'auto',
                  }}
                  draggable={false}
                />
              </div>
            ) : (
              <div className="text-gray-400 text-xs py-16">
                Clip image unavailable
              </div>
            )}
          </div>

          {/* Deep Link to Original Source Newspaper Page */}
          <div className="w-full mt-4 pt-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/80">
            <Link
              href={sourcePageUrl}
              className="text-red-400 hover:text-red-300 font-bold flex items-center gap-1.5 transition underline-offset-4 hover:underline"
            >
              <ExternalLink size={14} />
              <span>Read this full issue on Page {page.pageNumber} in E-Paper</span>
            </Link>

            <span className="text-[11px] text-white/60">
              Double-click or use toolbar to zoom & inspect
            </span>
          </div>
        </div>

        {/* Social Sharing Section */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-gray-700">
            <Share2 size={16} className="text-red-600" />
            <span>Share this news clip:</span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* WhatsApp */}
            <button
              onClick={() =>
                openShare(
                  `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`
                )
              }
              className="px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
              </svg>
              <span>WhatsApp</span>
            </button>

            {/* Facebook */}
            <button
              onClick={() =>
                openShare(
                  `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`
                )
              }
              className="px-3.5 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer"
            >
              <Facebook size={14} fill="currentColor" />
              <span>Facebook</span>
            </button>

            {/* X / Twitter */}
            <button
              onClick={() =>
                openShare(
                  `https://twitter.com/intent/tweet?url=${encodeURIComponent(
                    shareUrl
                  )}&text=${encodeURIComponent(shareText)}`
                )
              }
              className="px-3.5 py-2 rounded-xl bg-black hover:bg-neutral-800 text-white text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              <span>X</span>
            </button>

            {/* LinkedIn */}
            <button
              onClick={() =>
                openShare(
                  `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                    shareUrl
                  )}`
                )
              }
              className="px-3.5 py-2 rounded-xl bg-[#0077B5] hover:bg-[#00669c] text-white text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer"
            >
              <Linkedin size={14} fill="currentColor" />
              <span>LinkedIn</span>
            </button>

            {/* Email */}
            <button
              onClick={() => {
                window.location.href = `mailto:?subject=${encodeURIComponent(
                  shareText
                )}&body=${encodeURIComponent(shareUrl)}`
              }}
              className="px-3.5 py-2 rounded-xl bg-gray-700 hover:bg-gray-800 text-white text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer"
            >
              <Mail size={14} />
              <span>Email</span>
            </button>
          </div>
        </div>
      </main>

      {/* Integrated Site Footer */}
      <footer className="mt-auto bg-white border-t border-gray-200 py-6 text-center text-xs text-gray-500 font-medium">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© {new Date().getFullYear()} Samachara Yogi. All rights reserved.</p>
          <div className="flex items-center gap-4 text-xs font-semibold text-gray-600">
            <Link href="/about" className="hover:text-red-600 transition">About Us</Link>
            <Link href="/contact" className="hover:text-red-600 transition">Contact</Link>
            <Link href="/privacy" className="hover:text-red-600 transition">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-red-600 transition">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
