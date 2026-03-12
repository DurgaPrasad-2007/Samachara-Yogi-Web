'use client'

import { useState, useRef, useEffect } from 'react'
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
} from 'lucide-react'
import { ClipOverlay } from './reader/ClipOverlay'
import { ShareDialog } from './reader/ShareDialog'
import toast from 'react-hot-toast'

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
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const [showClips, setShowClips] = useState(false)
    const [selectedSection, setSelectedSection] = useState<CroppedSection | null>(null)
    const [shareOpen, setShareOpen] = useState(false)
    const [moreOpen, setMoreOpen] = useState(false)
    const containerRef = useRef<HTMLDivElement>(null)
    const imageRef = useRef<HTMLImageElement>(null)
    const shareMenuRef = useRef<HTMLDivElement>(null)
    const moreMenuRef = useRef<HTMLDivElement>(null)

    const handleZoom = (delta: number) => {
        setZoom((prev) => {
            const newZoom = prev + delta
            return Math.max(0.5, Math.min(3, parseFloat(newZoom.toFixed(2))))
        })
    }

    const goToPage = (page: number) => {
        if (page >= 0 && page < pages.length) {
            setCurrentPage(page)
            setZoom(1)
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
            if (shareOpen && shareMenuRef.current && !shareMenuRef.current.contains(target)) {
                setShareOpen(false)
            }
            if (moreOpen && moreMenuRef.current && !moreMenuRef.current.contains(target)) {
                setMoreOpen(false)
            }
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [shareOpen, moreOpen])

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
        } else if (currentPageData?.imageUrl) {
            const link = document.createElement('a')
            link.href = currentPageData.imageUrl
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
        if (currentPageData?.imageUrl) {
            window.open(currentPageData.imageUrl, '_blank', 'noopener,noreferrer')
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
            <div className="bg-foreground/5 border-b sticky top-0 z-40 flex items-center justify-between gap-2 p-3 sm:p-4 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                    <button
                        onClick={() => setSidebarOpen((v) => !v)}
                        title="Toggle sidebar"
                        className="p-2 hover:bg-foreground/10 rounded transition hidden md:inline-flex"
                    >
                        <LayoutList size={18} />
                    </button>
                    <span className="font-semibold text-sm sm:text-base truncate max-w-xs">{issue.title}</span>
                </div>

                <div className="flex items-center gap-1 sm:gap-2">
                    {sections.length > 0 && (
                        <button
                            onClick={() => setShowClips((v) => !v)}
                            className={`p-2 rounded transition ${
                                showClips ? 'bg-primary/20 text-primary' : 'hover:bg-foreground/10'
                            }`}
                            title="Show/hide article clips"
                        >
                            <Crop size={16} />
                        </button>
                    )}
                    <button
                        onClick={() => handleZoom(-0.25)}
                        disabled={zoom <= 0.5}
                        className="p-2 hover:bg-foreground/10 disabled:opacity-50 rounded transition"
                        title="Zoom out"
                    >
                        <ZoomOut size={16} />
                    </button>
                    <span className="text-xs w-10 text-center">{Math.round(zoom * 100)}%</span>
                    <button
                        onClick={() => handleZoom(0.25)}
                        disabled={zoom >= 3}
                        className="p-2 hover:bg-foreground/10 disabled:opacity-50 rounded transition"
                        title="Zoom in"
                    >
                        <ZoomIn size={16} />
                    </button>

                    <div className="w-px h-5 bg-foreground/20 mx-1" />

                    <button
                        onClick={handleDownload}
                        className="p-2 hover:bg-foreground/10 rounded transition"
                        title="Download"
                    >
                        <Download size={16} />
                    </button>
                    <div className="relative" ref={shareMenuRef}>
                        <button
                            onClick={() => setShareOpen((v) => !v)}
                            className="p-2 hover:bg-foreground/10 rounded transition"
                            title="Share options"
                        >
                            <Share2 size={16} />
                        </button>
                        {shareOpen && (
                            <div className="absolute right-0 mt-2 w-56 rounded-lg border bg-background shadow-lg p-2 z-50">
                                <div className="px-2 pb-2 border-b text-xs text-foreground/60">
                                    Share this page
                                </div>
                                <button
                                    onClick={handleShare}
                                    className="w-full flex items-center gap-2 px-2 py-2 text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Share2 size={14} /> System share
                                </button>
                                <button
                                    onClick={copyShareLink}
                                    className="w-full flex items-center gap-2 px-2 py-2 text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Copy size={14} /> Copy link
                                </button>
                                <button
                                    onClick={shareToWhatsApp}
                                    className="w-full flex items-center gap-2 px-2 py-2 text-sm hover:bg-foreground/5 rounded"
                                >
                                    <MessageCircle size={14} /> WhatsApp
                                </button>
                                <button
                                    onClick={shareToTelegram}
                                    className="w-full flex items-center gap-2 px-2 py-2 text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Share2 size={14} /> Telegram
                                </button>
                                <button
                                    onClick={shareToFacebook}
                                    className="w-full flex items-center gap-2 px-2 py-2 text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Share2 size={14} /> Facebook
                                </button>
                                <button
                                    onClick={shareToX}
                                    className="w-full flex items-center gap-2 px-2 py-2 text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Share2 size={14} /> X (Twitter)
                                </button>
                                <button
                                    onClick={shareByEmail}
                                    className="w-full flex items-center gap-2 px-2 py-2 text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Mail size={14} /> Email
                                </button>
                            </div>
                        )}
                    </div>
                    <div className="relative" ref={moreMenuRef}>
                        <button
                            onClick={() => setMoreOpen((v) => !v)}
                            className="p-2 hover:bg-foreground/10 rounded transition"
                            title="More actions"
                        >
                            <MoreHorizontal size={16} />
                        </button>
                        {moreOpen && (
                            <div className="absolute right-0 mt-2 w-56 rounded-lg border bg-background shadow-lg p-2 z-50">
                                <div className="px-2 pb-2 border-b text-xs text-foreground/60">
                                    More actions
                                </div>
                                <button
                                    onClick={copyShareLink}
                                    className="w-full flex items-center gap-2 px-2 py-2 text-sm hover:bg-foreground/5 rounded"
                                >
                                    <Copy size={14} /> Copy page link
                                </button>
                                <button
                                    onClick={openCurrentImage}
                                    className="w-full flex items-center gap-2 px-2 py-2 text-sm hover:bg-foreground/5 rounded"
                                >
                                    <ExternalLink size={14} /> Open page image
                                </button>
                                {currentPageData?.pdfUrl && (
                                    <button
                                        onClick={openCurrentPdf}
                                        className="w-full flex items-center gap-2 px-2 py-2 text-sm hover:bg-foreground/5 rounded"
                                    >
                                        <ExternalLink size={14} /> Open PDF
                                    </button>
                                )}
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
                        sidebarOpen ? 'w-24' : 'w-0'
                    } bg-foreground/5 border-r overflow-y-auto transition-all duration-200 hidden md:block`}
                >
                    {sidebarOpen && (
                        <div className="flex flex-col gap-2 p-2">
                            {pages.map((page, i) => (
                                <button
                                    key={page.id}
                                    onClick={() => goToPage(i)}
                                    className={`relative rounded overflow-hidden border-2 transition-all ${
                                        i === currentPage
                                            ? 'border-primary shadow-md'
                                            : 'border-transparent hover:border-foreground/30'
                                    }`}
                                >
                                    <img
                                        src={page.thumbnailUrl || page.imageUrl}
                                        alt={`Page ${page.pageNumber}`}
                                        className="w-full aspect-[3/4] object-cover"
                                    />
                                    <div className="absolute bottom-0 left-0 right-0 bg-foreground/70 text-background text-[10px] font-bold text-center py-0.5">
                                        {page.pageNumber}
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Image viewer */}
                <div
                    ref={containerRef}
                    className="flex-1 overflow-auto flex items-center justify-center p-4 bg-background relative"
                >
                    {pages.length > 0 && (
                        <div className="absolute inset-y-0 left-2 flex items-center z-30">
                            <button
                                onClick={() => goToPage(currentPage - 1)}
                                disabled={currentPage === 0}
                                className="p-2 rounded-full bg-background/80 hover:bg-background shadow-md disabled:opacity-40 disabled:cursor-not-allowed transition hidden sm:inline-flex"
                                title="Previous page"
                            >
                                <ChevronLeft size={18} />
                            </button>
                        </div>
                    )}
                    {pages.length > 0 && (
                        <div className="absolute inset-y-0 right-2 flex items-center z-30">
                            <button
                                onClick={() => goToPage(currentPage + 1)}
                                disabled={currentPage === pages.length - 1}
                                className="p-2 rounded-full bg-background/80 hover:bg-background shadow-md disabled:opacity-40 disabled:cursor-not-allowed transition hidden sm:inline-flex"
                                title="Next page"
                            >
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    )}
                    {currentPageData ? (
                        <div
                            style={{
                                transform: `scale(${zoom})`,
                                transformOrigin: 'center center',
                                transition: 'transform 0.1s ease-out',
                                position: 'relative',
                            }}
                        >
                            <img
                                ref={imageRef}
                                src={currentPageData.imageUrl}
                                alt={`${issue.title} - Page ${currentPageData.pageNumber}`}
                                className="max-w-full h-auto shadow-xl block"
                            />
                            {/* Clip overlay */}
                            {showClips && (
                                <ClipOverlay
                                    sections={sections}
                                    pageWidth={imageRef.current?.naturalWidth || 0}
                                    pageHeight={imageRef.current?.naturalHeight || 0}
                                    onSectionClick={(section) => setSelectedSection(section)}
                                />
                            )}
                        </div>
                    ) : (
                        <p className="text-foreground/50">No page available</p>
                    )}
                </div>
            </div>

            {/* Bottom navigation for mobile */}
            {pages.length > 0 && (
                <div className="border-t bg-foreground/5 flex items-center justify-center gap-2 p-2 sticky bottom-0">
                    <button
                        onClick={() => goToPage(currentPage - 1)}
                        disabled={currentPage === 0}
                        className="p-2 hover:bg-foreground/10 disabled:opacity-50 rounded transition md:hidden"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <span className="text-xs font-medium min-w-16 text-center">
                        {currentPage + 1} / {pages.length}
                    </span>
                    <button
                        onClick={() => goToPage(currentPage + 1)}
                        disabled={currentPage === pages.length - 1}
                        className="p-2 hover:bg-foreground/10 disabled:opacity-50 rounded transition md:hidden"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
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
        </div>
    )
}
