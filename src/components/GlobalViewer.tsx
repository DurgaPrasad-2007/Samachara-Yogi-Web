'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import {
    ChevronLeft,
    ChevronRight,
    ZoomIn,
    ZoomOut,
    Download,
    Share2,
    LayoutList,
    Crop,
    MoreHorizontal,
    Copy,
    ExternalLink,
    MessageCircle,
    Mail,
    Scissors,
    Facebook,
    Twitter,
    Youtube,
    Instagram,
    Linkedin,
} from 'lucide-react'
import { ClipOverlay } from './reader/ClipOverlay'
import { ShareDialog } from './reader/ShareDialog'
import { UserSnipperOverlay } from './reader/UserSnipperOverlay'
import { CreateClipDialog } from './reader/CreateClipDialog'
import toast from 'react-hot-toast'
import { getMaskedMediaUrl } from '@/lib/media-url-client'

interface Page {
    id: string
    pageNumber: number
    imageUrl: string
    pdfUrl?: string | null
    thumbnailUrl?: string | null
}

interface Issue {
    id: string
    title: string
    dateLabel?: string
}

interface CroppedSection {
    id: string
    x: number
    y: number
    width: number
    height: number
    label?: string
}

interface GlobalViewerProps {
    issue: Issue
    pages: Page[]
    type?: 'magazine' | 'epaper'
    sections?: CroppedSection[]
}

export function GlobalViewer({ issue, pages, type = 'magazine', sections = [] }: GlobalViewerProps) {
    const [currentPage, setCurrentPage] = useState(0)
    const [zoom, setZoom] = useState(1)
    const [sidebarOpen, setSidebarOpen] = useState(false) // Start closed, will be updated by useEffect
    const [showClips, setShowClips] = useState(false)
    const [selectedSection, setSelectedSection] = useState<CroppedSection | null>(null)
    const [shareOpen, setShareOpen] = useState(false)
    const [moreOpen, setMoreOpen] = useState(false)
    const [isTransitioning, setIsTransitioning] = useState(false)
    const [touchStart, setTouchStart] = useState(0)
    const [mounted, setMounted] = useState(false)
    const [isSnipping, setIsSnipping] = useState(false)
    const [activeSnippedRect, setActiveSnippedRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const imageRef = useRef<HTMLImageElement>(null)
    const shareMenuRef = useRef<HTMLDivElement>(null)
    const mobileShareMenuRef = useRef<HTMLDivElement>(null)
    const moreMenuRef = useRef<HTMLDivElement>(null)

    const handleZoom = (delta: number) => {
        setZoom((prev) => {
            const newZoom = prev + delta
            return Math.max(0.5, Math.min(3, parseFloat(newZoom.toFixed(2))))
        })
    }

    const goToPage = (page: number) => {
        if (page >= 0 && page < pages.length && page !== currentPage) {
            setIsTransitioning(true)
            setCurrentPage(page)
            setZoom(1)
            setTimeout(() => setIsTransitioning(false), 300)
        }
    }

    // Swipe detection
    const handleTouchStart = (e: React.TouchEvent) => {
        setTouchStart(e.touches[0].clientX)
    }

    const handleTouchEnd = (e: React.TouchEvent) => {
        const touchEnd = e.changedTouches[0].clientX
        const diff = touchStart - touchEnd
        const threshold = 50 // Minimum swipe distance

        if (Math.abs(diff) > threshold) {
            if (diff > 0) {
                // Swiped left -> next page
                goToPage(currentPage + 1)
            } else {
                // Swiped right -> previous page
                goToPage(currentPage - 1)
            }
        }
    }

    // Keyboard navigation
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement).tagName
            if (tag === 'INPUT' || tag === 'TEXTAREA') return
            if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') goToPage(currentPage - 1)
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') goToPage(currentPage + 1)
        }
        window.addEventListener('keydown', handler)
        return () => window.removeEventListener('keydown', handler)
    }, [currentPage, pages.length])

    useEffect(() => {
        const handler = (event: MouseEvent) => {
            const target = event.target as Node
            const clickedInsideShare = 
                (shareMenuRef.current && shareMenuRef.current.contains(target)) ||
                (mobileShareMenuRef.current && mobileShareMenuRef.current.contains(target))
            if (shareOpen && !clickedInsideShare) {
                setShareOpen(false)
            }
            if (moreOpen && moreMenuRef.current && !moreMenuRef.current.contains(target)) {
                setMoreOpen(false)
            }
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [shareOpen, moreOpen])

    // Set mounted after hydration — fixes all server/client className mismatches
    useEffect(() => {
        setMounted(true)
        document.body.classList.add('viewer-mode')
        return () => {
            document.body.classList.remove('viewer-mode')
        }
    }, [])

    // Set sidebar state based on screen size — collapsed on mobile, open on desktop
    useEffect(() => {
        const handleResize = () => {
            // Tailwind md: breakpoint is 768px
            setSidebarOpen(window.innerWidth >= 768)
        }
        
        // Set initial state
        handleResize()
        
        // Listen to resize events
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    // Ctrl+Scroll zoom
    useEffect(() => {
        const handler = (e: WheelEvent) => {
            if ((e.ctrlKey || e.metaKey) && containerRef.current?.contains(e.target as Node)) {
                e.preventDefault()
                handleZoom(e.deltaY < 0 ? 0.25 : -0.25)
            }
        }
        const container = containerRef.current
        container?.addEventListener('wheel', handler, { passive: false })
        return () => container?.removeEventListener('wheel', handler)
    }, [])

    const currentPageData = pages[currentPage]

    const handleDownload = () => {
        if (currentPageData?.pdfUrl) {
            const link = document.createElement('a')
            link.href = currentPageData.pdfUrl
            link.download = `${issue.title}-page-${currentPageData.pageNumber}.pdf`
            link.click()
        } else if (currentPageData?.imageUrl || currentPageData?.thumbnailUrl) {
            const link = document.createElement('a')
            link.href = currentPageData.imageUrl || currentPageData.thumbnailUrl || ''
            link.download = `${issue.title}-page-${currentPageData.pageNumber}.jpg`
            link.click()
        }
    }

    const handleShare = async () => {
        const url = typeof window !== 'undefined' ? window.location.href : ''
        if (navigator.share) {
            try {
                await navigator.share({
                    title: issue.title,
                    text: `${issue.title} - Page ${currentPageData?.pageNumber}`,
                    url,
                })
            } catch {
                // User cancelled
            }
        } else {
            await navigator.clipboard.writeText(url)
        }
    }

    const shareUrl = typeof window !== 'undefined' ? window.location.href : ''
    const shareLabel = `${issue.title} - Page ${currentPageData?.pageNumber ?? 1}`

    const copyShareLink = async () => {
        if (!shareUrl) return
        await navigator.clipboard.writeText(shareUrl)
        toast.success('Link copied!')
    }

    const openShareWindow = (url: string) => {
        window.open(url, '_blank', 'noopener,noreferrer')
    }

    const shareToWhatsApp = () =>
        openShareWindow(
            `https://wa.me/?text=${encodeURIComponent(`${shareLabel} • ${shareUrl}`)}`
        )

    const shareToFacebook = () =>
        openShareWindow(
            `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`
        )

    const shareToX = () =>
        openShareWindow(
            `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareLabel)}`
        )

    const shareToTelegram = () =>
        openShareWindow(
            `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareLabel)}`
        )

    const shareByEmail = () => {
        window.location.href = `mailto:?subject=${encodeURIComponent(shareLabel)}&body=${encodeURIComponent(shareUrl)}`
    }

    const openCurrentImage = () => {
        if (currentPageData?.imageUrl || currentPageData?.thumbnailUrl) {
            window.open(currentPageData.imageUrl || currentPageData.thumbnailUrl || '', '_blank', 'noopener,noreferrer')
        }
    }

    const openCurrentPdf = () => {
        if (currentPageData?.pdfUrl) {
            window.open(currentPageData.pdfUrl, '_blank', 'noopener,noreferrer')
        }
    }

    return (
        <div className="w-full h-screen flex flex-col bg-background">
            {/* Toolbar */}
            {/* Desktop Toolbar */}
            <div className="hidden md:flex bg-white border-b sticky top-0 z-40 items-center justify-between p-3 px-6 shadow-sm select-none w-full font-sans text-gray-800">
                {/* Left Section: Page Selector & Pagination */}
                <div className="flex items-center gap-4">
                    {/* Page Select Dropdown */}
                    <div className="relative">
                        <select
                            value={currentPage}
                            onChange={(e) => goToPage(parseInt(e.target.value))}
                            className="bg-white border border-gray-300 text-gray-700 text-sm font-semibold pl-3 pr-8 py-1.5 rounded focus:outline-none focus:ring-1 focus:ring-red-500 appearance-none cursor-pointer"
                        >
                            {pages.map((p, i) => (
                                <option key={p.id} value={i}>
                                    Page {p.pageNumber}
                                </option>
                            ))}
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                                <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                            </svg>
                        </div>
                    </div>

                    {/* Pagination Numbers (<< 2 3 4 5 6 >>) */}
                    <div className="flex items-center gap-1.5 text-sm font-bold">
                        <button
                            onClick={() => goToPage(0)}
                            disabled={currentPage === 0}
                            className="w-8 h-8 rounded border border-gray-200 text-red-600 disabled:opacity-30 hover:bg-gray-100 transition flex items-center justify-center bg-white shadow-sm"
                            title="First Page"
                        >
                            «
                        </button>
                        <button
                            onClick={() => goToPage(currentPage - 1)}
                            disabled={currentPage === 0}
                            className="w-8 h-8 rounded border border-gray-200 text-red-600 disabled:opacity-30 hover:bg-gray-100 transition flex items-center justify-center bg-white shadow-sm mr-2"
                            title="Previous Page"
                        >
                            ‹
                        </button>

                        {/* Page Numbers */}
                        {(() => {
                            // Render page numbers: range around currentPage
                            const range = 2; // number of pages to show before and after
                            const start = Math.max(0, currentPage - range);
                            const end = Math.min(pages.length - 1, currentPage + range);
                            const buttons = [];
                            for (let i = start; i <= end; i++) {
                                buttons.push(
                                    <button
                                        key={i}
                                        onClick={() => goToPage(i)}
                                        className={`w-8 h-8 rounded flex items-center justify-center transition border ${
                                            i === currentPage
                                                ? 'bg-red-600 text-white border-red-600 shadow-sm'
                                                : 'bg-white border-gray-200 text-red-600 hover:bg-gray-50'
                                        }`}
                                    >
                                        {pages[i].pageNumber}
                                    </button>
                                );
                            }
                            return buttons;
                        })()}

                        <button
                            onClick={() => goToPage(currentPage + 1)}
                            disabled={currentPage === pages.length - 1}
                            className="w-8 h-8 rounded border border-gray-200 text-red-600 disabled:opacity-30 hover:bg-gray-100 transition flex items-center justify-center bg-white shadow-sm ml-2"
                            title="Next Page"
                        >
                            ›
                        </button>
                        <button
                            onClick={() => goToPage(pages.length - 1)}
                            disabled={currentPage === pages.length - 1}
                            className="w-8 h-8 rounded border border-gray-200 text-red-600 disabled:opacity-30 hover:bg-gray-100 transition flex items-center justify-center bg-white shadow-sm"
                            title="Last Page"
                        >
                            »
                        </button>
                    </div>
                </div>

                {/* Center Section: PDF download */}
                <div>
                    <button
                        onClick={handleDownload}
                        className="px-6 py-1.5 bg-[#e65c00] hover:bg-[#cc5200] text-white font-extrabold text-sm rounded shadow transition active:scale-95 uppercase tracking-wide"
                        title="Download PDF"
                    >
                        PDF
                    </button>
                </div>

                {/* Right Section: Actions */}
                <div className="flex items-center gap-3">
                    {/* Zoom controls */}
                    <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1 mr-2 select-none">
                        <button
                            onClick={() => handleZoom(-0.25)}
                            disabled={zoom <= 0.5}
                            className="p-1 hover:bg-gray-200 disabled:opacity-30 rounded transition text-gray-700"
                            title="Zoom out"
                        >
                            <ZoomOut size={16} />
                        </button>
                        <span className="text-xs font-bold w-12 text-center text-gray-700">{Math.round(zoom * 100)}%</span>
                        <button
                            onClick={() => handleZoom(0.25)}
                            disabled={zoom >= 3}
                            className="p-1 hover:bg-gray-200 disabled:opacity-30 rounded transition text-gray-700"
                            title="Zoom in"
                        >
                            <ZoomIn size={16} />
                        </button>
                    </div>

                    {/* Clip/Scissors Button */}
                    <button
                        onClick={() => setIsSnipping((v) => !v)}
                        className={`flex items-center gap-1.5 px-4 py-1.5 rounded font-extrabold text-sm transition active:scale-95 border ${
                            isSnipping 
                                ? 'bg-white border-red-600 text-red-600' 
                                : 'bg-red-600 border-red-600 hover:bg-red-700 text-white shadow'
                        }`}
                        title="Clip Article"
                    >
                        <Scissors size={14} />
                        <span>Clip</span>
                    </button>

                    {/* Archive/All issues Button */}
                    <Link
                        href={type === 'epaper' ? '/epaper' : '/magazine'}
                        className="flex items-center gap-1.5 px-4 py-1.5 bg-red-600 border border-red-600 hover:bg-red-700 text-white font-extrabold text-sm rounded shadow transition active:scale-95"
                        title="All Issues"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                            <line x1="16" x2="16" y1="2" y2="6" />
                            <line x1="8" x2="8" y1="2" y2="6" />
                            <line x1="3" x2="21" y1="10" y2="10" />
                        </svg>
                        <span>Archive</span>
                    </Link>
                </div>
            </div>

            {/* Mobile Title Bar */}
            <div className="md:hidden bg-white border-b px-4 py-3 flex items-center justify-between gap-2 text-warm-900 font-sans shadow-sm select-none w-full">
                <div className="relative pb-2 min-w-0">
                    <h2 className="text-xs sm:text-sm font-bold text-gray-800 tracking-wide truncate">
                        {issue.title}{issue.dateLabel ? ` - ${issue.dateLabel}` : ''} - Page {currentPage + 1}
                    </h2>
                    <div className="absolute bottom-0 left-0 w-20 sm:w-32 h-[3px] bg-orange-500 rounded-full" />
                </div>

                {/* Mobile Extra Controls (Zoom and Share options) */}
                <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                    {/* Clips toggle (if sections exist) */}
                    {sections.length > 0 && (
                        <button
                            onClick={() => setShowClips((v) => !v)}
                            className={`p-1.5 rounded transition ${
                                showClips ? 'bg-primary/20 text-primary' : 'hover:bg-foreground/10'
                            }`}
                            title="Show/hide article clips"
                        >
                            <Crop size={16} />
                        </button>
                    )}

                    {/* Zoom Out */}
                    <button
                        onClick={() => handleZoom(-0.25)}
                        disabled={zoom <= 0.5}
                        className="p-1.5 hover:bg-foreground/10 disabled:opacity-50 rounded transition text-gray-700"
                        title="Zoom out"
                    >
                        <ZoomOut size={16} />
                    </button>
                    
                    {/* Zoom In */}
                    <button
                        onClick={() => handleZoom(0.25)}
                        disabled={zoom >= 3}
                        className="p-1.5 hover:bg-foreground/10 disabled:opacity-50 rounded transition text-gray-700"
                        title="Zoom in"
                    >
                        <ZoomIn size={16} />
                    </button>

                    {/* Share Menu */}
                    <div className="relative" ref={mobileShareMenuRef}>
                        <button
                            onClick={() => setShareOpen((v) => !v)}
                            className="p-1.5 hover:bg-foreground/10 rounded transition text-gray-700"
                            title="Share options"
                        >
                            <Share2 size={16} />
                        </button>
                        {shareOpen && (
                            <div className="absolute right-0 mt-2 w-48 sm:w-56 rounded-lg border bg-background shadow-lg p-2 z-50 text-gray-800 text-left">
                                <div className="px-2 pb-2 border-b text-[10px] sm:text-xs text-foreground/60">
                                    Share this page
                                </div>
                                <button
                                    onClick={handleShare}
                                    className="w-full flex items-center gap-2 px-2 py-1.5 text-xs sm:text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Share2 size={14} /> System share
                                </button>
                                <button
                                    onClick={copyShareLink}
                                    className="w-full flex items-center gap-2 px-2 py-1.5 text-xs sm:text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Copy size={14} /> Copy link
                                </button>
                                <button
                                    onClick={shareToWhatsApp}
                                    className="w-full flex items-center gap-2 px-2 py-1.5 text-xs sm:text-sm hover:bg-foreground/5 rounded"
                                >
                                    <MessageCircle size={14} /> WhatsApp
                                </button>
                                <button
                                    onClick={shareToTelegram}
                                    className="w-full flex items-center gap-2 px-2 py-1.5 text-xs sm:text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Share2 size={14} /> Telegram
                                </button>
                                <button
                                    onClick={shareToFacebook}
                                    className="w-full flex items-center gap-2 px-2 py-1.5 text-xs sm:text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Share2 size={14} /> Facebook
                                </button>
                                <button
                                    onClick={shareToX}
                                    className="w-full flex items-center gap-2 px-2 py-1.5 text-xs sm:text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Share2 size={14} /> X (Twitter)
                                </button>
                                <button
                                    onClick={shareByEmail}
                                    className="w-full flex items-center gap-2 px-2 py-1.5 text-xs sm:text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Mail size={14} /> Email
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Main content area */}
            <div className="flex flex-1 overflow-hidden">
                {/* Sidebar */}
                <div
                    className={`${
                        sidebarOpen ? 'w-32' : 'w-0'
                    } bg-gray-50 border-r overflow-y-auto transition-all duration-200 flex-shrink-0`}
                    style={{ display: 'none' }}
                    ref={(el) => { if (el) el.style.display = '' }}
                >
                    {sidebarOpen && (
                        <div className="flex flex-col items-center gap-5 p-3 font-sans">
                            {pages.map((page, i) => (
                                <div key={page.id} className="flex flex-col items-center w-full">
                                    <button
                                        onClick={() => goToPage(i)}
                                        className={`relative rounded overflow-hidden border-2 transition-all w-24 aspect-[3/4] ${
                                            i === currentPage
                                                ? 'border-orange-500 shadow-md scale-[1.02]'
                                                : 'border-gray-200 hover:border-gray-400'
                                        }`}
                                    >
                                        <img
                                            src={getMaskedMediaUrl(page.thumbnailUrl || page.imageUrl) || ''}
                                            alt={`Page ${page.pageNumber}`}
                                            className="w-full h-full object-cover"
                                        />
                                    </button>
                                    <span className={`text-[10px] mt-1 font-bold ${
                                        i === currentPage ? 'text-orange-500 font-extrabold' : 'text-gray-500 font-semibold'
                                    }`}>
                                        Page {page.pageNumber}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div
                    ref={containerRef}
                    className="flex-1 overflow-auto flex flex-col items-center justify-start p-1 sm:p-4 py-8 bg-background relative select-none"
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                >
                    {/* Desktop Title Bar */}
                    <div className="hidden md:block w-full max-w-3xl mb-6 text-left select-none font-sans px-4">
                        <div className="relative pb-2">
                            <h2 className="text-lg font-extrabold text-gray-800 tracking-wide">
                                {issue.title}{issue.dateLabel ? ` - ${issue.dateLabel}` : ''} - Page {currentPage + 1}
                            </h2>
                            <div className="absolute bottom-0 left-0 w-64 h-[3px] bg-orange-500 rounded-full" />
                        </div>
                    </div>

                    {isSnipping && (
                        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 bg-red-600 text-white font-medium px-4 py-2 rounded-full shadow-lg flex items-center gap-3 animate-slide-down">
                            <Scissors className="w-4 h-4 animate-pulse" />
                            <span className="text-xs sm:text-sm">Snipping Mode Active. Drag on page to crop.</span>
                            <button 
                                onClick={() => setIsSnipping(false)}
                                className="bg-white/20 hover:bg-white/35 text-white text-xs px-2.5 py-1 rounded-lg transition"
                            >
                                Exit
                            </button>
                        </div>
                    )}
                    {currentPageData ? (
                        <div
                            style={{
                                width: `${zoom * 100}%`,
                                maxWidth: mounted && typeof window !== 'undefined' && window.innerWidth >= 768 ? `${zoom * 768}px` : `${zoom * 100}%`,
                                transition: isTransitioning ? 'opacity 0.3s ease-out' : 'width 0.15s ease-out, max-width 0.15s ease-out',
                                position: 'relative',
                                opacity: isTransitioning ? 0.8 : 1,
                            }}
                            className="flex flex-col items-center"
                        >
                            <img
                                ref={imageRef}
                                src={getMaskedMediaUrl(currentPageData.thumbnailUrl || currentPageData.imageUrl) || ''}
                                alt={`${issue.title} - Page ${currentPageData.pageNumber}`}
                                className="w-full h-auto shadow-xl block"
                                draggable={false}
                            />
                            {/* Color marks at the bottom of the page */}
                            <div className="hidden md:flex items-center gap-1.5 mt-6 justify-center w-full select-none">
                                {['#00aeef', '#ec008c', '#fff200', '#231f20', '#b5b5b5', '#ffffff', '#ff7f00', '#00ff00', '#00aeef', '#ec008c', '#fff200', '#231f20', '#b5b5b5'].map((color, idx) => (
                                    <div key={idx} className="w-5 h-2.5 border border-gray-300 shadow-sm" style={{ backgroundColor: color }} />
                                ))}
                            </div>
                            {/* Clip overlay */}
                            {showClips && (
                                <ClipOverlay
                                    sections={sections}
                                    pageWidth={imageRef.current?.naturalWidth || 0}
                                    pageHeight={imageRef.current?.naturalHeight || 0}
                                    onSectionClick={(section) => setSelectedSection(section)}
                                />
                            )}
                            {/* User Snipping Overlay */}
                            {isSnipping && (
                                <UserSnipperOverlay
                                    imageRef={imageRef}
                                    onDrawComplete={(rect) => setActiveSnippedRect(rect)}
                                    onCancel={() => setIsSnipping(false)}
                                />
                            )}
                        </div>
                    ) : (
                        <p className="text-foreground/50">No page available</p>
                    )}
                    
                    {!isSnipping && (
                        <>
                            {/* Desktop floating nav arrows — always in DOM, visible after mount via ref callback */}
                            <button
                                onClick={() => goToPage(currentPage - 1)}
                                disabled={currentPage === 0}
                                className="absolute left-3 top-1/2 -translate-y-1/2 z-30 hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-background/90 border border-foreground/15 shadow-lg hover:shadow-xl hover:bg-background hover:scale-110 disabled:opacity-30 disabled:cursor-not-allowed disabled:scale-100 transition-all duration-200"
                                style={{ display: 'none' }}
                                ref={(el) => { if (el) el.style.display = '' }}
                                title="Previous page"
                            >
                                <ChevronLeft size={22} />
                            </button>
                            <button
                                onClick={() => goToPage(currentPage + 1)}
                                disabled={currentPage === pages.length - 1}
                                className="absolute right-3 top-1/2 -translate-y-1/2 z-30 hidden md:flex items-center justify-center w-11 h-11 rounded-full bg-background/90 border border-foreground/15 shadow-lg hover:shadow-xl hover:bg-background hover:scale-110 disabled:opacity-30 disabled:cursor-not-allowed disabled:scale-100 transition-all duration-200"
                                style={{ display: 'none' }}
                                ref={(el) => { if (el) el.style.display = '' }}
                                title="Next page"
                            >
                                <ChevronRight size={22} />
                            </button>

                            {/* Mobile floating nav arrows (semi-transparent overlays on the right/left edges) */}
                            {currentPage > 0 && (
                                <button
                                    onClick={() => goToPage(currentPage - 1)}
                                    className="absolute left-2 top-1/2 -translate-y-1/2 z-30 flex md:hidden items-center justify-center w-10 h-10 rounded bg-black/40 text-white hover:bg-black/60 transition-all active:scale-90"
                                    title="Previous page"
                                >
                                    <ChevronLeft size={24} />
                                </button>
                            )}
                            {currentPage < pages.length - 1 && (
                                <button
                                    onClick={() => goToPage(currentPage + 1)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 z-30 flex md:hidden items-center justify-center w-10 h-10 rounded bg-black/40 text-white hover:bg-black/60 transition-all active:scale-90"
                                    title="Next page"
                                >
                                    <ChevronRight size={24} />
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Bottom navigation bar — desktop and mobile variants */}
            {pages.length > 0 && (
                <>
                    {/* Desktop Footer */}
                    <div className="hidden md:flex flex-col items-center justify-center py-6 w-full text-white font-sans text-xs gap-3 flex-shrink-0 select-none shadow-[0_-4px_12px_rgba(0,0,0,0.1)]" style={{ backgroundColor: 'var(--accent-red)' }}>
                        {/* Social Icons */}
                        <div className="flex items-center gap-4 text-white/90">
                            <a href="https://www.facebook.com/share/1Xkm8g4gLq/" target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full border border-white/20 hover:border-white/50 hover:bg-white/10 flex items-center justify-center transition">
                                <Facebook size={16} fill="currentColor" />
                            </a>
                            <a href="https://x.com/DRPKRISHNAMACH1" target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full border border-white/20 hover:border-white/50 hover:bg-white/10 flex items-center justify-center transition">
                                <Twitter size={16} fill="currentColor" />
                            </a>
                            <a href="https://www.youtube.com/@samacharayogi" target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full border border-white/20 hover:border-white/50 hover:bg-white/10 flex items-center justify-center transition">
                                <Youtube size={16} fill="currentColor" />
                            </a>
                            <a href="https://www.instagram.com/samacharayogi" target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full border border-white/20 hover:border-white/50 hover:bg-white/10 flex items-center justify-center transition">
                                <Instagram size={16} />
                            </a>
                            <a href="https://www.linkedin.com/in/samachara-yogi" target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full border border-white/20 hover:border-white/50 hover:bg-white/10 flex items-center justify-center transition">
                                <Linkedin size={16} fill="currentColor" />
                            </a>
                            <a href="https://t.me/share/url?url=https://www.samacharayogi.in" target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full border border-white/20 hover:border-white/50 hover:bg-white/10 flex items-center justify-center transition">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M9.78 18.65l.28-4.24 7.68-6.92c.34-.31-.07-.47-.52-.18L7.74 12.3 3.64 11c-.9-.28-.92-.9.19-1.34l16.07-6.2c.74-.27 1.39.18 1.15 1.28l-2.73 12.9c-.2.92-.75 1.15-1.5 0.72l-4.17-3.07-2.01 1.94c-.22.22-.4.4-.82.4z"/>
                                </svg>
                            </a>
                        </div>
                        {/* Copyright */}
                        <div className="text-white/70 tracking-wide text-center">
                            Copyright (c) Samachara Yogi All Rights Reserved.
                        </div>
                    </div>

                    {/* Mobile Bottom navigation bar */}
                    <div 
                        className="flex md:hidden items-center justify-between px-4 py-2 sticky bottom-0 z-20 shadow-[0_-4px_12px_rgba(0,0,0,0.15)] select-none text-white w-full"
                        style={{ background: 'var(--accent-red)' }}
                    >
                        {/* Left: Page Navigation Group */}
                        <div className="flex items-center gap-1.5 bg-white/10 rounded-lg p-0.5 border border-white/10">
                            {/* Prev Chevron */}
                            <button
                                onClick={() => goToPage(currentPage - 1)}
                                disabled={currentPage === 0}
                                className="w-8 h-8 rounded bg-white text-[var(--accent-red)] hover:bg-white/90 disabled:opacity-30 flex items-center justify-center transition-all duration-150 active:scale-90"
                                title="Previous Page"
                            >
                                <ChevronLeft size={18} strokeWidth={2.5} />
                            </button>

                            {/* Page Dropdown */}
                            <div className="relative">
                                <select
                                    value={currentPage}
                                    onChange={(e) => goToPage(parseInt(e.target.value))}
                                    className="bg-white text-gray-800 font-sans text-xs font-bold pl-3 pr-7 py-1.5 rounded appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-red-500"
                                >
                                    {pages.map((p, i) => (
                                        <option key={p.id} value={i}>
                                            Page {p.pageNumber}
                                        </option>
                                    ))}
                                </select>
                                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-gray-500">
                                    <svg className="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                                        <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                                    </svg>
                                </div>
                            </div>

                            {/* Next Chevron */}
                            <button
                                onClick={() => goToPage(currentPage + 1)}
                                disabled={currentPage === pages.length - 1}
                                className="w-8 h-8 rounded bg-white text-[var(--accent-red)] hover:bg-white/90 disabled:opacity-30 flex items-center justify-center transition-all duration-150 active:scale-90"
                                title="Next Page"
                            >
                                <ChevronRight size={18} strokeWidth={2.5} />
                            </button>
                        </div>

                        {/* Right: Actions Group */}
                        <div className="flex items-center gap-3">
                            {/* PDF Download Button */}
                            <button
                                onClick={handleDownload}
                                className="flex flex-col items-center justify-center w-10 h-10 rounded bg-[#ff7b00] hover:bg-[#e66f00] text-white transition-all duration-150 active:scale-90 shadow-inner"
                                title="Download PDF"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                </svg>
                                <span className="text-[8px] font-extrabold leading-none mt-0.5">PDF</span>
                            </button>

                            {/* Snipping/Scissors Button */}
                            <button
                                onClick={() => setIsSnipping((v) => !v)}
                                className={`flex items-center justify-center w-10 h-10 rounded transition-all duration-150 active:scale-90 ${
                                    isSnipping ? 'bg-white text-[var(--accent-red)]' : 'text-white hover:bg-white/10'
                                }`}
                                title="Crop Article"
                            >
                                <Scissors size={20} strokeWidth={2} />
                            </button>

                            {/* Calendar Button */}
                            <Link
                                href={type === 'epaper' ? '/epaper' : '/magazine'}
                                className="flex items-center justify-center w-10 h-10 rounded text-white hover:bg-white/10 transition-all duration-150 active:scale-90"
                                title="All Issues"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                                    <line x1="16" x2="16" y1="2" y2="6" />
                                    <line x1="8" x2="8" y1="2" y2="6" />
                                    <line x1="3" x2="21" y1="10" y2="10" />
                                </svg>
                            </Link>
                        </div>
                    </div>
                </>
            )}

            {/* Share dialog */}
            {selectedSection && (
                <ShareDialog
                    section={selectedSection}
                    issue={issue}
                    type={type}
                    pageImageUrl={currentPageData?.imageUrl || ''}
                    onClose={() => setSelectedSection(null)}
                />
            )}

            {/* Create Clip Dialog */}
            {activeSnippedRect && currentPageData && (
                <CreateClipDialog
                    pageId={currentPageData.id}
                    imageUrl={currentPageData.imageUrl}
                    rect={activeSnippedRect}
                    onClose={() => {
                        setActiveSnippedRect(null)
                        setIsSnipping(false)
                    }}
                />
            )}
        </div>
    )
}
