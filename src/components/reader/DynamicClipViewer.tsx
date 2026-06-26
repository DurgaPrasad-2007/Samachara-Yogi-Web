'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Download, Loader2, RefreshCw } from 'lucide-react'
import { cropImageSection } from '@/lib/crop-image'

interface DynamicClipViewerProps {
  pageImageUrl: string
  rect: { x: number; y: number; width: number; height: number }
  label?: string | null
  croppedImageUrl?: string | null
}

export function DynamicClipViewer({ pageImageUrl, rect, label, croppedImageUrl }: DynamicClipViewerProps) {
  const [croppedUrl, setCroppedUrl] = useState<string | null>(croppedImageUrl || null)
  const [isLoading, setIsLoading] = useState(!croppedImageUrl)
  const [hasError, setHasError] = useState(false)
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null)
  
  const imgRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    if (croppedImageUrl) {
      setIsLoading(false)
      setCroppedUrl(croppedImageUrl)
      return
    }

    let active = true

    async function crop() {
      try {
        setIsLoading(true)
        setHasError(false)
        const croppedDataUrl = await cropImageSection(
          pageImageUrl,
          rect.x,
          rect.y,
          rect.width,
          rect.height
        )
        if (active) {
          setCroppedUrl(croppedDataUrl)
        }
      } catch (err) {
        console.warn('Canvas crop failed, falling back to CSS crop:', err)
        if (active) {
          setHasError(true)
          // Pre-load image to get natural dimensions for CSS fallback
          const tempImg = new Image()
          tempImg.onload = () => {
            if (active) {
              setNaturalSize({ width: tempImg.naturalWidth, height: tempImg.naturalHeight })
            }
          }
          tempImg.src = pageImageUrl
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    crop()
    return () => {
      active = false
    }
  }, [pageImageUrl, rect])

  const handleDownload = () => {
    if (!croppedUrl) return
    const link = document.createElement('a')
    link.href = croppedUrl
    link.download = `${label || 'article-clip'}.jpg`
    link.click()
  }

  // Handle fallback image load event in case background image pre-loading failed
  const handleFallbackImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget
    setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight })
  }

  return (
    <div className="flex flex-col items-center w-full">
      {/* Clip Display Box */}
      <div className="bg-white border rounded-2xl shadow-xl overflow-hidden p-3 sm:p-5 w-full max-w-2xl flex flex-col items-center">
        
        {/* Render area */}
        <div className="w-full relative bg-gray-50 rounded-xl border overflow-hidden flex items-center justify-center min-h-[220px]">
          {isLoading ? (
            <div className="flex flex-col items-center gap-2.5 text-gray-500 py-16">
              <Loader2 className="w-8 h-8 animate-spin text-red-600" />
              <span className="text-sm font-medium">Extracting article clip...</span>
            </div>
          ) : !hasError && croppedUrl ? (
            /* Canvas Successful Crop */
            <img
              src={croppedUrl}
              alt={label || 'Cropped article snippet'}
              className="max-w-full h-auto max-h-[70vh] object-contain block p-1.5"
            />
          ) : (
            /* CSS Fail-safe Crop Fallback */
            <div 
              className="w-full relative overflow-hidden block"
              style={{
                aspectRatio: `${rect.width} / ${rect.height}`,
                maxWidth: '100%',
              }}
            >
              {/* Invisible preloader to get dimensions */}
              <img 
                src={pageImageUrl} 
                alt="preload"
                className="hidden" 
                onLoad={handleFallbackImageLoad}
              />
              {naturalSize ? (
                <img
                  ref={imgRef}
                  src={pageImageUrl}
                  alt={label || 'Article snippet'}
                  className="absolute max-w-none origin-top-left"
                  style={{
                    width: `${(naturalSize.width / rect.width) * 100}%`,
                    left: `${-(rect.x / rect.width) * 100}%`,
                    top: `${-(rect.y / rect.width) * 100}%`,
                  }}
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-xs">
                  Loading full resolution image context...
                </div>
              )}
            </div>
          )}
        </div>

        {/* Caption */}
        {label && (
          <h4 className="text-gray-800 font-bold text-center mt-4 text-base sm:text-lg">
            {label}
          </h4>
        )}

        {/* Toolbar actions */}
        <div className="flex items-center gap-3 w-full mt-5 pt-4 border-t border-gray-100">
          {croppedUrl ? (
            <button
              onClick={handleDownload}
              className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold text-sm transition shadow-sm hover:shadow flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download Image Clip
            </button>
          ) : (
            <div className="text-xs text-gray-400 w-full text-center italic">
              Use your device screenshot tool to save, or right-click to view source page.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
