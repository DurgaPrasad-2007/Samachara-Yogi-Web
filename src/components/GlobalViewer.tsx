'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
    ChevronLeft,
    ChevronRight,
    ZoomIn,
    ZoomOut,
    CalendarDays,
    Share2,
    Scissors,
    Copy,
    MessageCircle,
    Mail,
    Facebook,
    Twitter,
    Youtube,
    Instagram,
    Linkedin,
    Eye,
    EyeOff,
} from 'lucide-react'
import { ClipOverlay, CroppedSection } from './reader/ClipOverlay'
import { ShareDialog } from './reader/ShareDialog'
import { UserSnipperOverlay } from './reader/UserSnipperOverlay'
import { CreateClipDialog, CreatedClipData } from './reader/CreateClipDialog'
import { cropImageSection } from '@/lib/crop-image'
import { generateSlug } from '@/lib/generate-slug'
import toast from 'react-hot-toast'
import { getMaskedMediaUrl } from '@/lib/media-url-client'

interface Page {
    id: string
    pageNumber: number
    imageUrl: string
    pdfUrl?: string | null
    thumbnailUrl?: string | null
    width?: number | null
    height?: number | null
}

interface Issue {
    id: string
    title: string
    dateLabel?: string
    archiveValue?: string
}

interface ArchiveIssue {
    id: string
    value: string
}

interface GlobalViewerProps {
    issue: Issue
    pages: Page[]
    type?: 'magazine' | 'epaper'
    archiveIssues?: ArchiveIssue[]
    sections?: CroppedSection[]
    initialPage?: number
}

export function GlobalViewer({
    issue,
    pages,
    type = 'epaper',
    archiveIssues = [],
    sections: initialSections = [],
    initialPage = 0,
}: GlobalViewerProps) {
    const router = useRouter()
    const [clipParam, setClipParam] = useState<string | null>(null)
    const [currentPage, setCurrentPage] = useState(() => {
        return Math.max(0, Math.min(initialPage, pages.length - 1))
    })

    // Safely sync page and clip query params on client load without breaking SSR context
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const sp = new URLSearchParams(window.location.search)
            const p = sp.get('page')
            const c = sp.get('clip')
            if (c) {
                setClipParam(c)
            }
            if (p) {
                const pageNum = parseInt(p, 10)
                if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= pages.length) {
                    setCurrentPage(pageNum - 1)
                }
            }
        }
    }, [pages.length])

    const [zoom, setZoom] = useState(1)
    const [fitMode, setFitMode] = useState<'fit-page' | 'fit-width'>('fit-page')
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const [showClips, setShowClips] = useState(true)
    const [pageClips, setPageClips] = useState<CroppedSection[]>(initialSections)
    const [isLoadingClips, setIsLoadingClips] = useState(false)
    const [selectedSection, setSelectedSection] = useState<CroppedSection | null>(
        () => (initialSections.length > 0 ? initialSections[0] : null)
    )
    const [shareOpen, setShareOpen] = useState(false)
    const [isTransitioning, setIsTransitioning] = useState(false)
    const [touchStart, setTouchStart] = useState(0)
    const [mounted, setMounted] = useState(false)
    const [isSnipping, setIsSnipping] = useState(false)
    const [createdClip, setCreatedClip] = useState<CreatedClipData | null>(null)
    const [isCreatingClip, setIsCreatingClip] = useState(false)
    const [pageNaturalSize, setPageNaturalSize] = useState<{ width: number; height: number }>({ width: 1200, height: 1700 })

    const containerRef = useRef<HTMLDivElement>(null)
    const imageRef = useRef<HTMLImageElement>(null)
    const mobileShareMenuRef = useRef<HTMLDivElement>(null)

    const currentPageData = pages[currentPage]

    const handleArchiveDateChange = (value: string) => {
        if (!value) return
        const selectedIssue = archiveIssues.find((archiveIssue) => archiveIssue.value === value)
        if (!selectedIssue) {
            toast.error(type === 'magazine'
                ? 'No magazine is available for that month.'
                : 'No newspaper is available for that date.')
            return
        }

        router.push(`/${type === 'magazine' ? 'magazine' : 'epaper'}/${selectedIssue.id}`)
    }

    // Fetch clips for current page from database
    const fetchPageClips = useCallback(async (pageId: string) => {
        if (!pageId) return
        try {
            setIsLoadingClips(true)
            const res = await fetch(`/api/clips-by-page?pageId=${pageId}`)
            if (res.ok) {
                const data = await res.json()
                if (data.clips) {
                    setPageClips(data.clips)
                    // If deep-linked to a specific clip slug, open it
                    if (clipParam) {
                        const target = data.clips.find((c: CroppedSection) => c.shareSlug === clipParam || c.id === clipParam)
                        if (target) {
                            setSelectedSection(target)
                        }
                    }
                }
            }
        } catch (err) {
            console.warn('Failed to load page clips:', err)
        } finally {
            setIsLoadingClips(false)
        }
    }, [clipParam])

    useEffect(() => {
        if (currentPageData?.id) {
            fetchPageClips(currentPageData.id)
        }
    }, [currentPage, currentPageData?.id, fetchPageClips])

    // Explicit user-triggered clip creation - runs strictly ONCE per crop confirm
    const handleDrawComplete = async (rect: { x: number; y: number; width: number; height: number }) => {
        setIsSnipping(false)
        if (!currentPageData?.id || !currentPageData.imageUrl) return

        try {
            setIsCreatingClip(true)
            const clientSlug = generateSlug()
            const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.samacharayogi.in'
            const finalUrl = `${origin}/clip/${clientSlug}`
            const displayClipUrl = finalUrl.replace(/^https?:\/\//, '')

            setCreatedClip({
                shareUrl: finalUrl,
                previewUrl: '',
                issueDate: issue.dateLabel,
                pageNumber: currentPageData.pageNumber,
                publicationTitle: issue.title,
            })

            // Generate high-DPI client-side preview crop with the exact clip URL in footer
            const croppedDataUrl = await cropImageSection(
                currentPageData.imageUrl,
                rect.x,
                rect.y,
                rect.width,
                rect.height,
                {
                    logoUrl: '/Samachara%20Yogi%20Logo%20copy.png',
                    websiteStr: displayClipUrl,
                    dateStr: issue.dateLabel,
                    pageStr: `Page ${currentPageData.pageNumber}`,
                    quality: 0.98,
                }
            ).catch(() => null)

            // Save to DB and R2 strictly once
            const response = await fetch('/api/clip', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    pageId: currentPageData.id,
                    x: rect.x,
                    y: rect.y,
                    width: rect.width,
                    height: rect.height,
                    shareSlug: clientSlug,
                    label: issue.title ? `${issue.title} Clip` : 'Article Clip',
                    imageBase64: croppedDataUrl,
                }),
            })

            if (!response.ok) throw new Error('Failed to save clip')
            const data = await response.json()

            setCreatedClip({
                shareUrl: finalUrl,
                previewUrl: croppedDataUrl || data.imageUrl || currentPageData.imageUrl,
                issueDate: issue.dateLabel,
                pageNumber: currentPageData.pageNumber,
                publicationTitle: issue.title,
            })

            // Add newly created clip to page clips locally so the hotspot is immediately active
            if (data.id) {
                setPageClips((prev) => [
                    {
                        id: data.id,
                        x: rect.x,
                        y: rect.y,
                        width: rect.width,
                        height: rect.height,
                        label: data.label || 'Article Clip',
                        shareSlug: data.shareSlug,
                        imageUrl: data.imageUrl,
                    },
                    ...prev,
                ])
            }
        } catch (err) {
            console.error('Error creating clip:', err)
            toast.error('Failed to create clip')
            setCreatedClip(null)
        } finally {
            setIsCreatingClip(false)
        }
    }

    const [isPanning, setIsPanning] = useState(false)
    const panStartRef = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 })
    const pinchRef = useRef<{ dist: number; zoom: number } | null>(null)

    const handleZoom = (delta: number) => {
        setZoom((prev) => {
            const newZoom = prev + delta
            return Math.max(0.6, Math.min(4, parseFloat(newZoom.toFixed(2))))
        })
    }

    const resetZoom = () => {
        setZoom(1)
        if (containerRef.current) {
            containerRef.current.scrollTo({ left: 0, top: 0, behavior: 'smooth' })
        }
    }

    const goToPage = useCallback((pageIndex: number) => {
        if (pageIndex >= 0 && pageIndex < pages.length && pageIndex !== currentPage) {
            setIsTransitioning(true)
            setCurrentPage(pageIndex)
            setZoom(1)
            setIsSnipping(false)
            setCreatedClip(null)
            setTimeout(() => setIsTransitioning(false), 250)
            
            // Update URL without page reload for deep-linking
            if (typeof window !== 'undefined') {
                const url = new URL(window.location.href)
                url.searchParams.set('page', String(pageIndex + 1))
                url.searchParams.delete('clip')
                window.history.replaceState({}, '', url.toString())
            }
        }
    }, [pages.length, currentPage])

    // Mouse drag panning when zoomed in
    const handleMouseDownContainer = (e: React.MouseEvent) => {
        if (isSnipping || zoom <= 1 || !containerRef.current || e.button !== 0) return
        setIsPanning(true)
        panStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            scrollLeft: containerRef.current.scrollLeft,
            scrollTop: containerRef.current.scrollTop,
        }
    }

    const handleMouseMoveContainer = (e: React.MouseEvent) => {
        if (!isPanning || !containerRef.current || isSnipping) return
        e.preventDefault()
        const dx = e.clientX - panStartRef.current.x
        const dy = e.clientY - panStartRef.current.y
        containerRef.current.scrollLeft = panStartRef.current.scrollLeft - dx
        containerRef.current.scrollTop = panStartRef.current.scrollTop - dy
    }

    const handleMouseUpContainer = () => {
        setIsPanning(false)
    }

    // Double click to toggle zoom at point
    const handleDoubleClickImage = () => {
        if (isSnipping) return
        if (zoom > 1) {
            resetZoom()
        } else {
            setZoom(2)
        }
    }

    // Touch handlers with 2-finger pinch-to-zoom & smooth drag-pan
    const handleTouchStart = (e: React.TouchEvent) => {
        if (isSnipping) return
        if (e.touches.length === 2) {
            const dist = Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY
            )
            pinchRef.current = { dist, zoom }
        } else if (e.touches.length === 1) {
            setTouchStart(e.touches[0].clientX)
            if (zoom > 1 && containerRef.current) {
                panStartRef.current = {
                    x: e.touches[0].clientX,
                    y: e.touches[0].clientY,
                    scrollLeft: containerRef.current.scrollLeft,
                    scrollTop: containerRef.current.scrollTop,
                }
            }
        }
    }

    const handleTouchMove = (e: React.TouchEvent) => {
        if (isSnipping) return
        if (e.touches.length === 2 && pinchRef.current) {
            const currentDist = Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY
            )
            const scale = currentDist / pinchRef.current.dist
            const targetZoom = Math.max(0.6, Math.min(4, parseFloat((pinchRef.current.zoom * scale).toFixed(2))))
            setZoom(targetZoom)
        } else if (e.touches.length === 1 && zoom > 1 && containerRef.current) {
            const dx = e.touches[0].clientX - panStartRef.current.x
            const dy = e.touches[0].clientY - panStartRef.current.y
            containerRef.current.scrollLeft = panStartRef.current.scrollLeft - dx
            containerRef.current.scrollTop = panStartRef.current.scrollTop - dy
        }
    }

    const handleTouchEnd = (e: React.TouchEvent) => {
        if (isSnipping) return
        if (pinchRef.current) {
            pinchRef.current = null
            return
        }
        if (zoom <= 1 && e.changedTouches.length === 1) {
            const touchEnd = e.changedTouches[0].clientX
            const diff = touchStart - touchEnd
            const threshold = 60

            if (Math.abs(diff) > threshold) {
                if (diff > 0) {
                    goToPage(currentPage + 1)
                } else {
                    goToPage(currentPage - 1)
                }
            }
        }
    }

    // Wheel zoom on Ctrl/Trackpad pinch
    useEffect(() => {
        const el = containerRef.current
        if (!el) return
        const handleWheel = (e: WheelEvent) => {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault()
                const delta = e.deltaY < 0 ? 0.25 : -0.25
                setZoom((prev) => Math.max(0.6, Math.min(4, parseFloat((prev + delta).toFixed(2)))))
            }
        }
        el.addEventListener('wheel', handleWheel, { passive: false })
        return () => el.removeEventListener('wheel', handleWheel)
    }, [])

    // Keyboard navigation
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement).tagName
            if (tag === 'INPUT' || tag === 'TEXTAREA') return
            if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') goToPage(currentPage - 1)
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') goToPage(currentPage + 1)
            if (e.key === 'Escape') {
                setIsSnipping(false)
                setSelectedSection(null)
            }
        }
        window.addEventListener('keydown', handler)
        return () => window.removeEventListener('keydown', handler)
    }, [currentPage, goToPage])

    // Mount setup & resize detection
    useEffect(() => {
        setMounted(true)
        document.body.classList.add('viewer-mode')

        const handleResize = () => {
            setSidebarOpen(window.innerWidth >= 1024)
        }
        handleResize()
        window.addEventListener('resize', handleResize)

        return () => {
            document.body.classList.remove('viewer-mode')
            window.removeEventListener('resize', handleResize)
        }
    }, [])

    // Image loaded handler to extract actual natural dimensions for coordinate accuracy
    const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
        const img = e.currentTarget
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            setPageNaturalSize({
                width: img.naturalWidth,
                height: img.naturalHeight,
            })
        }
    }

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

    return (
        <div className="w-full h-screen flex flex-col bg-slate-100 overflow-hidden select-none font-sans">
            {/* Desktop Toolbar */}
            <div className="hidden md:flex bg-white border-b sticky top-0 z-40 items-center justify-between p-2.5 px-6 shadow-sm select-none w-full text-gray-800">
                {/* Left Section: Page Selector & Pagination */}
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <select
                            value={currentPage}
                            onChange={(e) => goToPage(parseInt(e.target.value, 10))}
                            className="bg-white border border-gray-300 text-gray-800 text-xs font-bold pl-3 pr-8 py-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 appearance-none cursor-pointer shadow-sm"
                        >
                            {pages.map((p, i) => (
                                <option key={p.id} value={i}>
                                    Page {p.pageNumber}
                                </option>
                            ))}
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                            <svg className="fill-current h-4 w-4" viewBox="0 0 20 20">
                                <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                            </svg>
                        </div>
                    </div>

                    {/* Pagination Numbers */}
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                        <button
                            onClick={() => goToPage(0)}
                            disabled={currentPage === 0}
                            className="w-7 h-7 rounded border border-gray-200 text-red-600 disabled:opacity-30 hover:bg-gray-100 transition flex items-center justify-center bg-white shadow-sm"
                            title="First Page"
                        >
                            «
                        </button>
                        <button
                            onClick={() => goToPage(currentPage - 1)}
                            disabled={currentPage === 0}
                            className="w-7 h-7 rounded border border-gray-200 text-red-600 disabled:opacity-30 hover:bg-gray-100 transition flex items-center justify-center bg-white shadow-sm mr-1"
                            title="Previous Page"
                        >
                            ‹
                        </button>

                        {(() => {
                            const range = 2
                            const start = Math.max(0, currentPage - range)
                            const end = Math.min(pages.length - 1, currentPage + range)
                            const buttons = []
                            for (let i = start; i <= end; i++) {
                                buttons.push(
                                    <button
                                        key={i}
                                        onClick={() => goToPage(i)}
                                        className={`w-7 h-7 rounded flex items-center justify-center transition text-xs font-bold border ${
                                            i === currentPage
                                                ? 'bg-red-600 text-white border-red-600 shadow'
                                                : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                                        }`}
                                    >
                                        {pages[i].pageNumber}
                                    </button>
                                )
                            }
                            return buttons
                        })()}

                        <button
                            onClick={() => goToPage(currentPage + 1)}
                            disabled={currentPage === pages.length - 1}
                            className="w-7 h-7 rounded border border-gray-200 text-red-600 disabled:opacity-30 hover:bg-gray-100 transition flex items-center justify-center bg-white shadow-sm ml-1"
                            title="Next Page"
                        >
                            ›
                        </button>
                        <button
                            onClick={() => goToPage(pages.length - 1)}
                            disabled={currentPage === pages.length - 1}
                            className="w-7 h-7 rounded border border-gray-200 text-red-600 disabled:opacity-30 hover:bg-gray-100 transition flex items-center justify-center bg-white shadow-sm"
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
                        className="px-5 py-1.5 bg-[#e65c00] hover:bg-[#cc5200] text-white font-extrabold text-xs rounded-lg shadow transition active:scale-95 uppercase tracking-wider flex items-center gap-1.5"
                        title="Download PDF"
                    >
                        <span>PDF</span>
                    </button>
                </div>

                {/* Right Section: Actions */}
                <div className="flex items-center gap-3">


                    {/* Zoom controls */}
                    <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1 select-none border border-gray-200">
                        <button
                            onClick={() => handleZoom(-0.25)}
                            disabled={zoom <= 0.5}
                            className="p-1 hover:bg-gray-200 disabled:opacity-30 rounded transition text-gray-700"
                            title="Zoom out"
                        >
                            <ZoomOut size={15} />
                        </button>
                        <span className="text-xs font-bold w-10 text-center text-gray-700">{Math.round(zoom * 100)}%</span>
                        <button
                            onClick={() => handleZoom(0.25)}
                            disabled={zoom >= 3}
                            className="p-1 hover:bg-gray-200 disabled:opacity-30 rounded transition text-gray-700"
                            title="Zoom in"
                        >
                            <ZoomIn size={15} />
                        </button>
                        <button
                            onClick={() => setFitMode((m) => (m === 'fit-page' ? 'fit-width' : 'fit-page'))}
                            className={`ml-1 px-2 py-1 rounded text-[11px] font-semibold transition ${
                                fitMode === 'fit-width'
                                    ? 'bg-gray-900 text-white'
                                    : 'bg-white text-gray-700 hover:bg-gray-200 border border-gray-200'
                            }`}
                            title={fitMode === 'fit-page' ? 'Switch to Fit Width' : 'Switch to Fit Page'}
                        >
                            {fitMode === 'fit-page' ? 'Fit Width' : 'Fit Page'}
                        </button>
                    </div>

                    {/* Clip/Crop Tool Button */}
                    <button
                        onClick={() => setIsSnipping((v) => !v)}
                        className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-extrabold text-xs transition active:scale-95 border ${
                            isSnipping
                                ? 'bg-white border-red-600 text-red-600 shadow-inner'
                                : 'bg-red-600 border-red-600 hover:bg-red-700 text-white shadow'
                        }`}
                        title="Clip Article"
                    >
                        <Scissors size={14} />
                        <span>{isSnipping ? 'Cancel Clip' : 'Clip Tool'}</span>
                    </button>

                    {/* Date/month selector for published issues of the current type */}
                    <label className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 text-white rounded-lg shadow">
                        <CalendarDays size={15} aria-hidden="true" />
                        <span className="sr-only">{type === 'magazine' ? 'Select magazine month' : 'Select newspaper date'}</span>
                        <input
                            type={type === 'magazine' ? 'month' : 'date'}
                            value={issue.archiveValue || ''}
                            onChange={(event) => handleArchiveDateChange(event.target.value)}
                            className="min-w-0 bg-transparent text-xs font-bold text-white [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-white/70 rounded"
                            aria-label={type === 'magazine' ? 'Select magazine month' : 'Select newspaper date'}
                            title={type === 'magazine' ? 'Select magazine month' : 'Select newspaper date'}
                        />
                    </label>
                </div>
            </div>

            {/* Mobile Toolbar */}
            <div className="md:hidden bg-white border-b px-4 py-2.5 flex items-center justify-between gap-2 shadow-sm select-none w-full">
                <div className="relative min-w-0">
                    <h2 className="text-xs font-bold text-gray-800 truncate">
                        {issue.title} {issue.dateLabel ? `• ${issue.dateLabel}` : ''} - P{currentPage + 1}
                    </h2>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                    {/* Snipping Button */}
                    <button
                        onClick={() => setIsSnipping((v) => !v)}
                        className={`p-1.5 rounded-lg text-xs font-bold border transition flex items-center gap-1 ${
                            isSnipping
                                ? 'bg-red-600 text-white border-red-600'
                                : 'bg-red-50 text-red-600 border-red-200'
                        }`}
                        title="Clip"
                    >
                        <Scissors size={15} />
                        <span className="text-[11px]">Clip</span>
                    </button>

                    {/* Zoom In / Out */}
                    <button
                        onClick={() => handleZoom(-0.25)}
                        disabled={zoom <= 0.5}
                        className="p-1.5 hover:bg-gray-100 disabled:opacity-40 rounded text-gray-700"
                        title="Zoom out"
                    >
                        <ZoomOut size={15} />
                    </button>
                    <button
                        onClick={() => handleZoom(0.25)}
                        disabled={zoom >= 3}
                        className="p-1.5 hover:bg-gray-100 disabled:opacity-40 rounded text-gray-700"
                        title="Zoom in"
                    >
                        <ZoomIn size={15} />
                    </button>

                    {/* Share Menu */}
                    <div className="relative" ref={mobileShareMenuRef}>
                        <button
                            onClick={() => setShareOpen((v) => !v)}
                            className="p-1.5 hover:bg-gray-100 rounded text-gray-700"
                            title="Share"
                        >
                            <Share2 size={15} />
                        </button>
                        {shareOpen && (
                            <div className="absolute right-0 mt-2 w-48 rounded-xl border bg-white shadow-xl p-2 z-50 text-gray-800 text-left animate-scale-in">
                                <div className="px-2 pb-1.5 border-b text-[10px] font-bold text-gray-400 uppercase">
                                    Share Page
                                </div>
                                <button
                                    onClick={copyShareLink}
                                    className="w-full flex items-center gap-2 px-2 py-1.5 text-xs hover:bg-gray-50 rounded font-medium"
                                >
                                    <Copy size={13} /> Copy link
                                </button>
                                <button
                                    onClick={() =>
                                        openShareWindow(
                                            `https://wa.me/?text=${encodeURIComponent(`${shareLabel} • ${shareUrl}`)}`
                                        )
                                    }
                                    className="w-full flex items-center gap-2 px-2 py-1.5 text-xs hover:bg-green-50 text-green-700 rounded font-medium"
                                >
                                    <MessageCircle size={13} /> WhatsApp
                                </button>
                                <button
                                    onClick={() =>
                                        openShareWindow(
                                            `https://twitter.com/intent/tweet?url=${encodeURIComponent(
                                                shareUrl
                                            )}&text=${encodeURIComponent(shareLabel)}`
                                        )
                                    }
                                    className="w-full flex items-center gap-2 px-2 py-1.5 text-xs hover:bg-gray-50 rounded font-medium"
                                >
                                    <Share2 size={13} /> X (Twitter)
                                </button>
                                <button
                                    onClick={() => {
                                        window.location.href = `mailto:?subject=${encodeURIComponent(
                                            shareLabel
                                        )}&body=${encodeURIComponent(shareUrl)}`
                                    }}
                                    className="w-full flex items-center gap-2 px-2 py-1.5 text-xs hover:bg-red-50 text-red-700 rounded font-medium"
                                >
                                    <Mail size={13} /> Email
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex flex-1 overflow-hidden relative">
                {/* Left Sidebar Thumbnail Carousel */}
                <div
                    className={`${
                        sidebarOpen ? 'w-28 sm:w-32' : 'w-0'
                    } bg-white border-r overflow-y-auto transition-all duration-200 flex-shrink-0 z-10 shadow-sm`}
                >
                    {sidebarOpen && (
                        <div className="flex flex-col items-center gap-4 p-2.5 font-sans">
                            {pages.map((page, i) => (
                                <div key={page.id} className="flex flex-col items-center w-full">
                                    <button
                                        onClick={() => goToPage(i)}
                                        className={`relative rounded-md overflow-hidden border-2 transition-all w-20 sm:w-24 aspect-[3/4] bg-gray-100 ${
                                            i === currentPage
                                                ? 'border-red-600 shadow-md ring-2 ring-red-300 scale-105'
                                                : 'border-gray-200 hover:border-gray-400'
                                        }`}
                                    >
                                        <img
                                            src={getMaskedMediaUrl(page.thumbnailUrl || page.imageUrl) || ''}
                                            alt={`Page ${page.pageNumber}`}
                                            className="w-full h-full object-cover"
                                            loading="lazy"
                                        />
                                    </button>
                                    <span
                                        className={`text-[10px] mt-1 font-bold ${
                                            i === currentPage ? 'text-red-600 font-extrabold' : 'text-gray-500'
                                        }`}
                                    >
                                        Page {page.pageNumber}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Page Viewer Center Canvas */}
                <div
                    ref={containerRef}
                    className={`flex-1 overflow-auto flex flex-col items-center justify-start p-2 sm:p-6 py-6 bg-slate-200/70 relative select-none ${
                        zoom > 1 && !isSnipping ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : ''
                    }`}
                    onMouseDown={handleMouseDownContainer}
                    onMouseMove={handleMouseMoveContainer}
                    onMouseUp={handleMouseUpContainer}
                    onMouseLeave={handleMouseUpContainer}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                >
                    {currentPageData ? (
                        <div
                            style={{
                                width: `${zoom * 100}%`,
                                maxWidth: zoom > 1 ? `${Math.max(860, zoom * 860)}px` : '860px',
                                transition: isTransitioning ? 'opacity 0.25s ease-out' : 'none',
                                position: 'relative',
                                opacity: isTransitioning ? 0.7 : 1,
                            }}
                            className={`flex flex-col items-center bg-white shadow-2xl rounded-sm transition-transform duration-100 ${
                                fitMode === 'fit-width' ? 'w-full max-w-none' : ''
                            }`}
                            onDoubleClick={handleDoubleClickImage}
                        >
                            {/* Main High-Res Page Image */}
                            <img
                                ref={imageRef}
                                src={getMaskedMediaUrl(currentPageData.imageUrl || currentPageData.thumbnailUrl) || ''}
                                alt={`${issue.title} - Page ${currentPageData.pageNumber}`}
                                width={currentPageData.width ?? undefined}
                                height={currentPageData.height ?? undefined}
                                fetchPriority="high"
                                className="w-full h-auto block select-none pointer-events-none"
                                style={{
                                    imageRendering: zoom > 1.1 ? '-webkit-optimize-contrast' : 'auto',
                                }}
                                draggable={false}
                                onLoad={handleImageLoad}
                            />

                            {/* Existing Previous Clips Overlay */}
                            {showClips && !isSnipping && pageClips.length > 0 && (
                                <ClipOverlay
                                    sections={pageClips}
                                    pageWidth={pageNaturalSize.width}
                                    pageHeight={pageNaturalSize.height}
                                    onSectionClick={(section) => setSelectedSection(section)}
                                />
                            )}

                            {/* Active User Cropper Snipper Overlay */}
                            {isSnipping && (
                                <UserSnipperOverlay
                                    imageRef={imageRef}
                                    onDrawComplete={handleDrawComplete}
                                    onCancel={() => {
                                        setIsSnipping(false)
                                    }}
                                />
                            )}
                        </div>
                    ) : (
                        <p className="text-gray-500 text-sm mt-12">No page available</p>
                    )}

                    {/* Navigation Chevrons */}
                    {!isSnipping && (
                        <>
                            {/* Desktop Chevrons */}
                            <button
                                onClick={() => goToPage(currentPage - 1)}
                                disabled={currentPage === 0}
                                className="hidden md:flex fixed left-36 top-1/2 -translate-y-1/2 z-30 items-center justify-center w-11 h-11 rounded-full bg-white/90 border border-gray-200 shadow-xl hover:bg-white hover:scale-110 disabled:opacity-20 disabled:scale-100 transition-all text-gray-800"
                                title="Previous page"
                            >
                                <ChevronLeft size={22} />
                            </button>
                            <button
                                onClick={() => goToPage(currentPage + 1)}
                                disabled={currentPage === pages.length - 1}
                                className="hidden md:flex fixed right-8 top-1/2 -translate-y-1/2 z-30 items-center justify-center w-11 h-11 rounded-full bg-white/90 border border-gray-200 shadow-xl hover:bg-white hover:scale-110 disabled:opacity-20 disabled:scale-100 transition-all text-gray-800"
                                title="Next page"
                            >
                                <ChevronRight size={22} />
                            </button>

                            {/* Mobile Chevrons */}
                            {currentPage > 0 && (
                                <button
                                    onClick={() => goToPage(currentPage - 1)}
                                    className="md:hidden fixed left-2 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center w-9 h-9 rounded-full bg-black/50 text-white shadow-lg active:scale-90 transition"
                                >
                                    <ChevronLeft size={20} />
                                </button>
                            )}
                            {currentPage < pages.length - 1 && (
                                <button
                                    onClick={() => goToPage(currentPage + 1)}
                                    className="md:hidden fixed right-2 top-1/2 -translate-y-1/2 z-30 flex items-center justify-center w-9 h-9 rounded-full bg-black/50 text-white shadow-lg active:scale-90 transition"
                                >
                                    <ChevronRight size={20} />
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Desktop Footer */}
            <div className="hidden md:flex flex-col items-center justify-center py-4 w-full text-white font-sans text-xs gap-2 flex-shrink-0 select-none bg-red-600 shadow-[0_-4px_12px_rgba(0,0,0,0.1)]">
                <div className="flex items-center gap-4 text-white/90">
                    <a href="https://www.facebook.com/share/1Xkm8g4gLq/" target="_blank" rel="noopener noreferrer" className="w-7 h-7 rounded-full border border-white/20 hover:bg-white/10 flex items-center justify-center transition">
                        <Facebook size={14} fill="currentColor" />
                    </a>
                    <a href="https://x.com/DRPKRISHNAMACH1" target="_blank" rel="noopener noreferrer" className="w-7 h-7 rounded-full border border-white/20 hover:bg-white/10 flex items-center justify-center transition">
                        <Twitter size={14} fill="currentColor" />
                    </a>
                    <a href="https://www.youtube.com/@samacharayogi" target="_blank" rel="noopener noreferrer" className="w-7 h-7 rounded-full border border-white/20 hover:bg-white/10 flex items-center justify-center transition">
                        <Youtube size={14} fill="currentColor" />
                    </a>
                    <a href="https://www.instagram.com/samacharayogi" target="_blank" rel="noopener noreferrer" className="w-7 h-7 rounded-full border border-white/20 hover:bg-white/10 flex items-center justify-center transition">
                        <Instagram size={14} />
                    </a>
                    <a href="https://www.linkedin.com/in/samachara-yogi" target="_blank" rel="noopener noreferrer" className="w-7 h-7 rounded-full border border-white/20 hover:bg-white/10 flex items-center justify-center transition">
                        <Linkedin size={14} fill="currentColor" />
                    </a>
                </div>
                <div className="text-white/80 tracking-wide text-center text-[11px]">
                    Copyright © Samachara Yogi. All Rights Reserved.
                </div>
            </div>

            {/* Mobile Bottom Navigation Bar */}
            <div className="flex md:hidden items-center justify-between px-3 py-2 bg-red-600 text-white select-none z-20 shadow-lg">
                <div className="flex items-center gap-1.5">
                    <button
                        onClick={() => goToPage(currentPage - 1)}
                        disabled={currentPage === 0}
                        className="w-8 h-8 rounded bg-white text-red-600 disabled:opacity-30 flex items-center justify-center font-bold"
                    >
                        <ChevronLeft size={18} />
                    </button>
                    <div className="relative">
                        <select
                            value={currentPage}
                            onChange={(e) => goToPage(parseInt(e.target.value, 10))}
                            className="bg-white text-gray-800 text-xs font-bold pl-2.5 pr-6 py-1.5 rounded appearance-none"
                        >
                            {pages.map((p, i) => (
                                <option key={p.id} value={i}>
                                    Page {p.pageNumber}
                                </option>
                            ))}
                        </select>
                    </div>
                    <button
                        onClick={() => goToPage(currentPage + 1)}
                        disabled={currentPage === pages.length - 1}
                        className="w-8 h-8 rounded bg-white text-red-600 disabled:opacity-30 flex items-center justify-center font-bold"
                    >
                        <ChevronRight size={18} />
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleDownload}
                        className="px-3 py-1.5 rounded bg-[#ff7b00] hover:bg-[#e66f00] text-white text-xs font-extrabold"
                    >
                        PDF
                    </button>
                    <button
                        onClick={() => setIsSnipping((v) => !v)}
                        className={`p-1.5 rounded transition ${isSnipping ? 'bg-white text-red-600' : 'bg-red-700 text-white'}`}
                    >
                        <Scissors size={18} />
                    </button>
                    <Link
                        href={type === 'epaper' ? '/epaper' : '/magazine'}
                        className="p-1.5 rounded bg-gray-900 text-white"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                            <line x1="16" x2="16" y1="2" y2="6" />
                            <line x1="8" x2="8" y1="2" y2="6" />
                        </svg>
                    </Link>
                </div>
            </div>

            {/* Modal: View Previous Clip */}
            {selectedSection && (
                <ShareDialog
                    section={selectedSection}
                    issue={issue}
                    type={type}
                    pageImageUrl={currentPageData?.imageUrl || ''}
                    pageNumber={currentPageData?.pageNumber}
                    onClose={() => setSelectedSection(null)}
                />
            )}

            {/* Modal: Create New Clip */}
            {(createdClip || isCreatingClip) && (
                <CreateClipDialog
                    clip={createdClip}
                    isLoading={isCreatingClip}
                    onClose={() => {
                        setCreatedClip(null)
                        setIsCreatingClip(false)
                        setIsSnipping(false)
                    }}
                />
            )}
        </div>
    )
}
