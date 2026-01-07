'use client'

import { useState, useMemo } from 'react'
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Download, Share2, Maximize } from 'lucide-react'
import { ErrorBoundary } from './ErrorBoundary'
import { getMaskedMediaUrl } from '@/lib/media-url-client'

interface Page {
  id: string
  pageNumber: number
  imageUrl: string
  thumbnailUrl: string | null
  pdfUrl: string | null
}

interface Issue {
  id: string
  title: string
  date: Date
}

export function MagazineViewer({ issue, pages }: { issue: Issue; pages: Page[] }) {
  const [currentPage, setCurrentPage] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showThumbnails, setShowThumbnails] = useState(true) // Show by default on desktop

  // Mask Supabase URLs to hide storage provider
  const maskedPages = useMemo(() => pages.map(page => ({
    ...page,
    imageUrl: getMaskedMediaUrl(page.imageUrl) || page.imageUrl,
    thumbnailUrl: getMaskedMediaUrl(page.thumbnailUrl),
    pdfUrl: getMaskedMediaUrl(page.pdfUrl),
  })), [pages])

  const goToPage = (page: number) => {
    if (page >= 0 && page < pages.length) {
      setCurrentPage(page)
    }
  }

  const handleZoom = (delta: number) => {
    setZoom(prev => Math.max(0.5, Math.min(3, prev + delta)))
  }

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      document.documentElement.requestFullscreen()
    } else {
      document.exitFullscreen()
    }
    setIsFullscreen(!isFullscreen)
  }

  const handleDownload = () => {
    const page = pages[currentPage]
    if (page.pdfUrl) {
      window.open(page.pdfUrl, '_blank')
    } else {
      const link = document.createElement('a')
      link.href = page.imageUrl
      link.download = `${issue.title}-page-${page.pageNumber}.jpg`
      link.click()
    }
  }

  const handleShare = async () => {
    const url = `${window.location.origin}/magazine/${issue.id}?page=${currentPage + 1}`
    if (navigator.share) {
      try {
        await navigator.share({
          title: issue.title,
          text: `Check out this page from ${issue.title}`,
          url,
        })
      } catch (err) {
        // User cancelled or error
      }
    } else {
      navigator.clipboard.writeText(url)
      alert('Link copied to clipboard!')
    }
  }

  const currentPageData = maskedPages[currentPage]
  const isPdf = currentPageData?.pdfUrl !== null

  return (
    <ErrorBoundary>
      <div className="bg-white rounded-xl shadow-lg overflow-hidden w-full">
      {/* Toolbar - Mobile Responsive */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-2 sm:p-4 border-b border-gray-200 bg-gray-50 gap-2">
        <div className="flex items-center justify-between sm:justify-start gap-2 flex-1">
          <button
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 0}
            className="p-2 sm:p-2 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="px-2 sm:px-4 py-2 text-xs sm:text-sm font-medium text-center flex-1">
            Page {currentPage + 1} of {maskedPages.length}
          </span>
          <button
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === maskedPages.length - 1}
            className="p-2 sm:p-2 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Next page"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-1 sm:gap-2 flex-wrap">
          <button
            onClick={() => handleZoom(-0.25)}
            className="p-2 rounded-lg hover:bg-gray-200 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <span className="px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium min-w-[50px] sm:min-w-[60px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => handleZoom(0.25)}
            className="p-2 rounded-lg hover:bg-gray-200 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            onClick={() => setZoom(1)}
            className="px-2 sm:px-3 py-2 rounded-lg hover:bg-gray-200 touch-manipulation min-h-[44px] text-xs sm:text-sm font-medium"
            title="Reset zoom to 100%"
            aria-label="Reset zoom"
          >
            Reset
          </button>
          <div className="w-px h-6 bg-gray-300 mx-1 sm:mx-2 hidden sm:block" />
          <button
            onClick={handleDownload}
            className="p-2 rounded-lg hover:bg-gray-200 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Download"
            aria-label="Download"
          >
            <Download className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            onClick={handleShare}
            className="p-2 rounded-lg hover:bg-gray-200 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Share"
            aria-label="Share"
          >
            <Share2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-lg hover:bg-gray-200 touch-manipulation min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Fullscreen"
            aria-label="Fullscreen"
          >
            <Maximize className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>

      {/* Page Thumbnails Sidebar - Mobile: Hidden by default, toggle button */}
      <div className="flex flex-col sm:flex-row w-full">
        {/* Mobile: Toggle thumbnails button */}
        <button
          onClick={() => setShowThumbnails(!showThumbnails)}
          className="sm:hidden w-full p-2 bg-gray-100 border-b border-gray-200 text-sm font-medium"
        >
          {showThumbnails ? 'Hide' : 'Show'} Thumbnails ({maskedPages.length})
        </button>
        
        {/* Thumbnails sidebar */}
        <div className={`${showThumbnails ? 'flex' : 'hidden'} sm:flex w-full sm:w-32 bg-gray-100 p-2 overflow-x-auto sm:overflow-y-auto sm:overflow-x-hidden max-h-[200px] sm:max-h-[calc(100vh-200px)] flex-row sm:flex-col gap-2`}>
          {maskedPages.map((page, index) => (
            <button
              key={page.id}
              onClick={() => {
                goToPage(index)
                setShowThumbnails(false) // Close on mobile after selection
              }}
              className={`flex-shrink-0 sm:w-full mb-0 sm:mb-2 rounded-lg overflow-hidden border-2 transition-colors touch-manipulation ${
                index === currentPage
                  ? 'border-red-500'
                  : 'border-transparent hover:border-gray-300'
              }`}
            >
              {page.thumbnailUrl ? (
                <img
                  src={page.thumbnailUrl}
                  alt={`Page ${page.pageNumber}`}
                  className="w-24 h-32 sm:w-full sm:h-auto object-cover sm:object-contain"
                  loading="lazy"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.style.display = 'none'
                  }}
                />
              ) : (
                <div className="w-24 h-32 sm:w-full aspect-[3/4] bg-gray-200 flex items-center justify-center">
                  <span className="text-xs">{page.pageNumber}</span>
                </div>
              )}
            </button>
          ))}
        </div>

        {/* Main Viewer - Mobile Optimized */}
        <div 
          className="flex-1 bg-gray-900 p-2 sm:p-4" 
          style={{ 
            maxHeight: 'calc(100vh - 250px)', 
            minHeight: '300px',
            overflow: 'auto',
            position: 'relative'
          }}
        >
          <div className="flex justify-center items-start w-full min-h-full">
            {currentPageData && (
              <>
                {isPdf && currentPageData.pdfUrl ? (
                  <div 
                    style={{ 
                      transform: `scale3d(${zoom}, ${zoom}, 1)`, 
                      transformOrigin: 'center top',
                      transition: 'transform 0.2s ease-out',
                      margin: '0 auto',
                      willChange: 'transform',
                      backfaceVisibility: 'hidden'
                    }}
                  >
                    <iframe
                      src={`${currentPageData.pdfUrl}#toolbar=0&zoom=${Math.round(zoom * 100)}`}
                      className="border-0 rounded-lg bg-white shadow-2xl"
                      style={{ 
                        width: '800px',
                        height: '600px',
                        display: 'block'
                      }}
                      title={`Page ${currentPageData.pageNumber}`}
                      allow="fullscreen"
                    />
                  </div>
                ) : (
                  <div 
                    style={{ 
                      transform: `scale3d(${zoom}, ${zoom}, 1)`, 
                      transformOrigin: 'center top',
                      transition: 'transform 0.2s ease-out',
                      margin: '0 auto',
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'flex-start',
                      willChange: 'transform',
                      backfaceVisibility: 'hidden'
                    }}
                  >
                    <img
                      src={currentPageData.imageUrl}
                      alt={`Page ${currentPageData.pageNumber}`}
                      className="shadow-2xl rounded-lg"
                      style={{ 
                        maxWidth: zoom <= 1 ? '100%' : 'none',
                        width: zoom <= 1 ? '100%' : 'auto',
                        height: 'auto',
                        display: 'block'
                      }}
                      loading="lazy"
                      decoding="async"
                      crossOrigin="anonymous"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement
                        // Try to use thumbnail as fallback
                        if (currentPageData.thumbnailUrl && target.src !== currentPageData.thumbnailUrl) {
                          target.src = currentPageData.thumbnailUrl
                        } else {
                          // Final fallback
                          target.src = '/placeholder-image.png'
                          target.alt = 'Image failed to load'
                        }
                      }}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
    </ErrorBoundary>
  )
}
