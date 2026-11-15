'use client'

import React, { useState, useEffect } from 'react'
import { Download, Loader2, ZoomIn, ZoomOut, RotateCcw, Share2, Copy, Check, MessageCircle, Mail } from 'lucide-react'
import { cropImageSection } from '@/lib/crop-image'
import toast from 'react-hot-toast'

interface DynamicClipViewerProps {
  pageImageUrl: string
  rect: { x: number; y: number; width: number; height: number }
  label?: string | null
  croppedImageUrl?: string | null
  issueDate?: string
  pageNumber?: number
  publicationTitle?: string
  fullPublicationUrl?: string
}

export function DynamicClipViewer({
  pageImageUrl,
  rect,
  label,
  croppedImageUrl,
  issueDate,
  pageNumber,
  publicationTitle,
  fullPublicationUrl,
}: DynamicClipViewerProps) {
  const [clipSrc, setClipSrc] = useState<string | null>(croppedImageUrl || null)
  const [isLoading, setIsLoading] = useState(!croppedImageUrl)
  const [zoomLevel, setZoomLevel] = useState(1)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (croppedImageUrl) {
      setClipSrc(croppedImageUrl)
      setIsLoading(false)
      return
    }

    let active = true

    async function generateClip() {
      try {
        setIsLoading(true)
        const displayClipUrl = fullPublicationUrl ? fullPublicationUrl.replace(/^https?:\/\//, '') : 'samacharayogi.in'
        const dataUrl = await cropImageSection(
          pageImageUrl,
          rect.x,
          rect.y,
          rect.width,
          rect.height,
          {
            logoUrl: '/Samachara%20Yogi%20Logo%20copy.png',
            websiteStr: displayClipUrl,
            dateStr: issueDate,
            pageStr: pageNumber !== undefined ? `Page ${pageNumber}` : undefined,
            sourceUrl: fullPublicationUrl,
            quality: 0.96,
          }
        )
        if (active) {
          setClipSrc(dataUrl)
        }
      } catch (err) {
        console.error('DynamicClipViewer failed to generate crop:', err)
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    generateClip()
    return () => {
      active = false
    }
  }, [pageImageUrl, rect, croppedImageUrl, issueDate, pageNumber, fullPublicationUrl])

  const handleDownload = () => {
    if (!clipSrc) return
    const link = document.createElement('a')
    link.href = clipSrc
    const safeDate = issueDate ? issueDate.replace(/[^a-zA-Z0-9]/g, '-') : 'news'
    link.download = `samachara-yogi-clip-${safeDate}-p${pageNumber || 1}.jpg`
    link.click()
    toast.success('Downloading clip...')
  }

  const handleZoom = (delta: number) => {
    setZoomLevel((prev) => Math.max(0.7, Math.min(2.5, parseFloat((prev + delta).toFixed(2)))))
  }

  const resetZoom = () => setZoomLevel(1)

  return (
    <div className="flex flex-col items-center w-full max-w-3xl mx-auto font-sans">
      {/* Controls bar */}
      <div className="w-full flex items-center justify-between bg-white px-4 py-2.5 rounded-t-2xl border border-b-0 border-gray-200 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleZoom(-0.2)}
            disabled={zoomLevel <= 0.7}
            className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-40 transition text-gray-700"
            title="Zoom Out"
          >
            <ZoomOut size={16} />
          </button>
          <span className="text-xs font-bold text-gray-700 w-12 text-center">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            onClick={() => handleZoom(0.2)}
            disabled={zoomLevel >= 2.5}
            className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-40 transition text-gray-700"
            title="Zoom In"
          >
            <ZoomIn size={16} />
          </button>
          {zoomLevel !== 1 && (
            <button
              onClick={resetZoom}
              className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-600 transition text-xs font-semibold flex items-center gap-1"
              title="Reset Zoom"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          )}
        </div>

        <button
          onClick={handleDownload}
          disabled={!clipSrc}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow transition active:scale-95 disabled:opacity-50"
        >
          <Download size={14} />
          <span>Download Clip</span>
        </button>
      </div>

      {/* Main Clip Frame */}
      <div className="w-full bg-slate-100 p-4 sm:p-8 rounded-b-2xl border border-gray-200 shadow-md flex items-center justify-center overflow-auto min-h-[350px]">
        {isLoading ? (
          <div className="flex flex-col items-center gap-3 text-gray-500 py-16">
            <Loader2 className="w-9 h-9 animate-spin text-red-600" />
            <span className="text-sm font-semibold">Rendering high-resolution clip...</span>
          </div>
        ) : clipSrc ? (
          <div
            className="transition-transform duration-150 ease-out origin-center flex justify-center items-center shadow-xl rounded-md bg-white overflow-hidden"
            style={{ transform: `scale(${zoomLevel})` }}
          >
            <img
              src={clipSrc}
              alt={label || 'Newspaper clip'}
              className="max-w-full h-auto object-contain block select-none"
              draggable={false}
            />
          </div>
        ) : (
          <div className="text-center text-gray-400 py-12">
            <p>Clip preview unavailable</p>
          </div>
        )}
      </div>
    </div>
  )
}
