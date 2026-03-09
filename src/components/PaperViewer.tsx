'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
    ChevronLeft,
    ChevronRight,
    ZoomIn,
    ZoomOut,
    Download,
    Share2,
    Maximize,
    Minimize,
    LayoutList,
    X,
    FileText,
} from 'lucide-react'
import { ErrorBoundary } from './ErrorBoundary'

interface Page {
    id: string
    pageNumber: number
    imageUrl: string
    thumbnailUrl: string | null
    pdfUrl: string | null
    fileMimeType?: string
}

interface Issue {
    id: string
    title: string
    date: Date
}

interface PaperViewerProps {
    issue: Issue
    pages: Page[]
    type?: 'newspaper' | 'magazine'
}

function isPdfPage(page: Page): boolean {
    if (page.pdfUrl) return true
    if (page.fileMimeType === 'application/pdf') return true
    if (page.imageUrl?.includes('.pdf') || page.imageUrl?.endsWith('.pdf')) return true
    return false
}

function getPageDisplayUrl(page: Page): { url: string; isPdf: boolean } {
    const pdf = isPdfPage(page)
    return {
        isPdf: pdf,
        url: pdf ? (page.pdfUrl || page.imageUrl) : page.imageUrl,
    }
}

export function PaperViewer({ issue, pages, type = 'newspaper' }: PaperViewerProps) {
    const [currentPage, setCurrentPage] = useState(0)
    const [zoom, setZoom] = useState(1)
    const [isFullscreen, setIsFullscreen] = useState(false)
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
    const [imgError, setImgError] = useState<Record<number, boolean>>({})
    const viewerRef = useRef<HTMLDivElement>(null)
    const thumbnailRefs = useRef<(HTMLButtonElement | null)[]>([])
    const [pageKey, setPageKey] = useState(0) // force remount iframe on page change

    const goToPage = useCallback(
        (page: number) => {
            if (page >= 0 && page < pages.length) {
                setCurrentPage(page)
                setPageKey(k => k + 1)
                setZoom(1) // reset zoom on page change
                setTimeout(() => {
                    thumbnailRefs.current[page]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                }, 100)
            }
        },
        [pages.length]
    )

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
    }, [currentPage, goToPage])

    // Fullscreen change listener
    useEffect(() => {
        const onChange = () => setIsFullscreen(!!document.fullscreenElement)
        document.addEventListener('fullscreenchange', onChange)
        return () => document.removeEventListener('fullscreenchange', onChange)
    }, [])

    const handleZoom = (delta: number) =>
        setZoom(prev => parseFloat(Math.max(0.5, Math.min(3, prev + delta)).toFixed(2)))

    const enterFullscreen = () => viewerRef.current?.requestFullscreen?.()
    const exitFullscreen = () => document.exitFullscreen?.()

    const handleDownload = () => {
        const page = pages[currentPage]
        const { url } = getPageDisplayUrl(page)
        const link = document.createElement('a')
        link.href = url
        link.download = `${issue.title}-page-${page.pageNumber}`
        link.target = '_blank'
        link.click()
    }

    const handleShare = async () => {
        const path = type === 'magazine' ? 'magazine' : 'epaper'
        const url = `${window.location.origin}/${path}/${issue.id}?page=${currentPage + 1}`
        if (navigator.share) {
            try { await navigator.share({ title: issue.title, text: `${issue.title} — Page ${currentPage + 1}`, url }) } catch { }
        } else {
            await navigator.clipboard.writeText(url)
        }
    }

    const current = pages[currentPage]
    const { url: displayUrl, isPdf } = current ? getPageDisplayUrl(current) : { url: '', isPdf: false }

    // thumbnail src — use thumbnail if available, else imageUrl only if it's not a pdf
    const getThumbnailSrc = (page: Page) => {
        if (page.thumbnailUrl) return page.thumbnailUrl
        if (!isPdfPage(page)) return page.imageUrl
        return null
    }

    const visibleChips = pages.length <= 15

    return (
        <ErrorBoundary>
            <div
                ref={viewerRef}
                className="w-full rounded-xl overflow-hidden shadow-xl"
                style={{ border: '1px solid #e5e7eb', fontFamily: "'Inter', sans-serif" }}
            >
                {/* ── TOOLBAR ───────────────────────────────────────── */}
                <div
                    style={{ background: '#1a1a1a', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', flexWrap: 'wrap', minHeight: 52 }}
                >
                    {/* Sidebar toggle + title */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        <button
                            onClick={() => setSidebarOpen(v => !v)}
                            title="Toggle page panel"
                            style={toolBtn()}
                            aria-label="Toggle sidebar"
                        >
                            <LayoutList size={16} />
                        </button>
                        <span
                            style={{ color: '#fff', fontWeight: 600, fontSize: 13, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                            title={issue.title}
                            className="hidden sm:block"
                        >
                            {issue.title}
                        </span>
                    </div>

                    {/* Page chips / nav */}
                    {visibleChips ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1, justifyContent: 'center', flexWrap: 'wrap', maxHeight: 40, overflow: 'hidden' }}>
                            {pages.map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => goToPage(i)}
                                    aria-label={`Go to page ${i + 1}`}
                                    aria-current={i === currentPage ? 'page' : undefined}
                                    style={{
                                        minWidth: 32, height: 32, padding: '0 8px', borderRadius: 6,
                                        fontSize: 13, fontWeight: 600, cursor: 'pointer', border: 'none',
                                        background: i === currentPage ? '#c41e3a' : 'rgba(255,255,255,0.10)',
                                        color: i === currentPage ? '#fff' : 'rgba(255,255,255,0.75)',
                                        transition: 'background 0.15s',
                                    }}
                                >
                                    {i + 1}
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, justifyContent: 'center' }}>
                            <button style={toolBtn()} disabled={currentPage === 0} onClick={() => goToPage(currentPage - 1)} aria-label="Prev">
                                <ChevronLeft size={16} />
                            </button>
                            <span style={{ color: '#fff', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}>
                                {currentPage + 1} / {pages.length}
                            </span>
                            <button style={toolBtn()} disabled={currentPage === pages.length - 1} onClick={() => goToPage(currentPage + 1)} aria-label="Next">
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    )}

                    {/* Right tools */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, marginLeft: 'auto' }}>
                        {!isPdf && (
                            <>
                                <button style={toolBtn()} onClick={() => handleZoom(-0.25)} disabled={zoom <= 0.5} title="Zoom out" aria-label="Zoom out">
                                    <ZoomOut size={15} />
                                </button>
                                <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, width: 36, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                                    {Math.round(zoom * 100)}%
                                </span>
                                <button style={toolBtn()} onClick={() => handleZoom(0.25)} disabled={zoom >= 3} title="Zoom in" aria-label="Zoom in">
                                    <ZoomIn size={15} />
                                </button>
                                <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.2)', margin: '0 4px' }} />
                            </>
                        )}
                        <button style={toolBtn()} onClick={handleDownload} title="Download" aria-label="Download">
                            <Download size={15} />
                        </button>
                        <button style={toolBtn()} onClick={handleShare} title="Share" aria-label="Share">
                            <Share2 size={15} />
                        </button>
                        <button
                            style={toolBtn(isFullscreen)}
                            onClick={isFullscreen ? exitFullscreen : enterFullscreen}
                            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                        >
                            {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
                        </button>
                    </div>
                </div>

                {/* ── BODY ─────────────────────────────────────────── */}
                <div style={{ display: 'flex', background: '#111', position: 'relative', minHeight: 500, height: '85vh' }}>

                    {/* Thumbnail sidebar — desktop */}
                    <div
                        className="hidden sm:flex"
                        style={{
                            flexDirection: 'column',
                            background: '#1e1e1e',
                            borderRight: '1px solid #333',
                            width: sidebarOpen ? 108 : 0,
                            minWidth: sidebarOpen ? 108 : 0,
                            overflow: sidebarOpen ? 'auto' : 'hidden',
                            height: '100%',
                            transition: 'width 0.25s ease, min-width 0.25s ease',
                            flexShrink: 0,
                        }}
                    >
                        <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {pages.map((page, i) => {
                                const thumbSrc = getThumbnailSrc(page)
                                const isActive = i === currentPage
                                return (
                                    <button
                                        key={page.id}
                                        ref={el => { thumbnailRefs.current[i] = el }}
                                        onClick={() => goToPage(i)}
                                        aria-label={`Page ${page.pageNumber}`}
                                        aria-current={isActive ? 'page' : undefined}
                                        style={{
                                            display: 'block', width: '100%', border: `2px solid ${isActive ? '#c41e3a' : 'transparent'}`,
                                            borderRadius: 6, overflow: 'hidden', background: '#2a2724',
                                            cursor: 'pointer', padding: 0, boxShadow: isActive ? '0 0 0 1px #c41e3a' : 'none',
                                            transition: 'border-color 0.15s',
                                        }}
                                    >
                                        {thumbSrc && !imgError[i] ? (
                                            <img
                                                src={thumbSrc}
                                                alt={`Page ${page.pageNumber}`}
                                                style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover', display: 'block' }}
                                                loading="lazy"
                                                decoding="async"
                                                onError={() => setImgError(prev => ({ ...prev, [i]: true }))}
                                            />
                                        ) : (
                                            <div style={{
                                                width: '100%', aspectRatio: '3/4', background: '#2a2724',
                                                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4,
                                            }}>
                                                <FileText size={20} color="rgba(255,255,255,0.3)" />
                                                <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11 }}>pg {page.pageNumber}</span>
                                            </div>
                                        )}
                                        <div style={{ textAlign: 'center', padding: '3px 0', fontSize: 10, color: isActive ? '#f87171' : 'rgba(255,255,255,0.45)', fontWeight: isActive ? 700 : 400 }}>
                                            {page.pageNumber}
                                        </div>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* Main viewer */}
                    <div style={{ flex: 1, minWidth: 0, position: 'relative', overflow: 'auto', height: '100%', padding: isPdf ? 0 : '16px 60px' }}>

                        {/* Prev arrow */}
                        {!isPdf && (
                            <button
                                onClick={() => goToPage(currentPage - 1)}
                                disabled={currentPage === 0}
                                aria-label="Previous page"
                                style={{
                                    position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)',
                                    zIndex: 20, width: 44, height: 76, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    background: 'rgba(196,30,58,0.85)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer',
                                    opacity: currentPage === 0 ? 0.2 : 1, transition: 'opacity 0.2s',
                                }}
                            >
                                <ChevronLeft size={24} />
                            </button>
                        )}

                        {/* Page content */}
                        {current && (
                            isPdf ? (
                                <iframe
                                    key={`pdf-${pageKey}`}
                                    src={`${displayUrl}#toolbar=1&navpanes=0&view=FitH`}
                                    style={{ width: '100%', height: '85vh', border: 'none', display: 'block', background: '#fff' }}
                                    title={`Page ${current.pageNumber}`}
                                    allow="fullscreen"
                                />
                            ) : (
                                <div
                                    key={`img-${pageKey}`}
                                    style={{
                                        transform: `scale(${zoom})`,
                                        transformOrigin: 'top center',
                                        transition: 'transform 0.2s ease',
                                        willChange: 'transform',
                                        display: 'block',
                                        width: '100%',
                                    }}
                                >
                                    <img
                                        src={current.imageUrl}
                                        alt={`Page ${current.pageNumber}`}
                                        style={{
                                            display: 'block',
                                            width: zoom <= 1 ? '100%' : 'auto',
                                            maxWidth: zoom <= 1 ? '100%' : 'none',
                                            height: 'auto',
                                            borderRadius: 6,
                                            boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
                                            cursor: zoom < 3 ? 'zoom-in' : 'zoom-out',
                                            margin: '0 auto',
                                        }}
                                        loading="eager"
                                        decoding="async"
                                        onClick={() => handleZoom(zoom < 3 ? 0.5 : -2.5)}
                                        onError={e => {
                                            const t = e.target as HTMLImageElement
                                            if (current.thumbnailUrl && t.src !== current.thumbnailUrl) {
                                                t.src = current.thumbnailUrl
                                            }
                                        }}
                                    />
                                </div>
                            )
                        )}

                        {/* Next arrow */}
                        {!isPdf && (
                            <button
                                onClick={() => goToPage(currentPage + 1)}
                                disabled={currentPage === pages.length - 1}
                                aria-label="Next page"
                                style={{
                                    position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                                    zIndex: 20, width: 44, height: 76, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    background: 'rgba(196,30,58,0.85)', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer',
                                    opacity: currentPage === pages.length - 1 ? 0.2 : 1, transition: 'opacity 0.2s',
                                }}
                            >
                                <ChevronRight size={24} />
                            </button>
                        )}
                    </div>
                </div>

                {/* ── MOBILE BOTTOM BAR ────────────────────────────── */}
                <div
                    className="sm:hidden"
                    style={{ background: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderTop: '1px solid rgba(255,255,255,0.1)' }}
                >
                    <button style={toolBtn()} disabled={currentPage === 0} onClick={() => goToPage(currentPage - 1)} aria-label="Prev">
                        <ChevronLeft size={20} />
                    </button>
                    <button
                        onClick={() => setMobileDrawerOpen(true)}
                        style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fff', fontSize: 13, fontWeight: 600, background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 8, padding: '6px 14px', cursor: 'pointer' }}
                    >
                        <LayoutList size={15} />
                        {currentPage + 1} / {pages.length}
                    </button>
                    <div style={{ display: 'flex', gap: 4 }}>
                        <button style={toolBtn()} onClick={handleDownload} aria-label="Download"><Download size={17} /></button>
                        <button style={toolBtn()} onClick={handleShare} aria-label="Share"><Share2 size={17} /></button>
                    </div>
                    <button style={toolBtn()} disabled={currentPage === pages.length - 1} onClick={() => goToPage(currentPage + 1)} aria-label="Next">
                        <ChevronRight size={20} />
                    </button>
                </div>
            </div>

            {/* ── MOBILE THUMBNAIL DRAWER ──────────────────────── */}
            {mobileDrawerOpen && (
                <div
                    style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.75)' }}
                    onClick={e => { if (e.target === e.currentTarget) setMobileDrawerOpen(false) }}
                >
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: '#1e1e1e', borderRadius: '16px 16px 0 0', maxHeight: '72vh', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                            <span style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>Select Page</span>
                            <button style={toolBtn()} onClick={() => setMobileDrawerOpen(false)} aria-label="Close"><X size={16} /></button>
                        </div>
                        <div style={{ overflowY: 'auto', padding: 12, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                            {pages.map((page, i) => {
                                const thumbSrc = getThumbnailSrc(page)
                                const isActive = i === currentPage
                                return (
                                    <button
                                        key={page.id}
                                        onClick={() => { goToPage(i); setMobileDrawerOpen(false) }}
                                        style={{
                                            display: 'block', border: `2px solid ${isActive ? '#c41e3a' : 'transparent'}`,
                                            borderRadius: 6, overflow: 'hidden', background: '#2a2724', cursor: 'pointer', padding: 0,
                                        }}
                                    >
                                        {thumbSrc ? (
                                            <img src={thumbSrc} alt={`Page ${page.pageNumber}`} style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover' }} loading="lazy" />
                                        ) : (
                                            <div style={{ width: '100%', aspectRatio: '3/4', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                                                <FileText size={22} color="rgba(255,255,255,0.3)" />
                                                <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11 }}>pg {page.pageNumber}</span>
                                            </div>
                                        )}
                                        <div style={{ textAlign: 'center', padding: '3px 0', fontSize: 11, color: isActive ? '#f87171' : 'rgba(255,255,255,0.5)' }}>{page.pageNumber}</div>
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                </div>
            )}
        </ErrorBoundary>
    )
}

// Helper for toolbar buttons
function toolBtn(active = false): React.CSSProperties {
    return {
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        width: 34, height: 34, borderRadius: 6, border: 'none',
        background: active ? '#c41e3a' : 'transparent',
        color: active ? '#fff' : 'rgba(255,255,255,0.8)',
        cursor: 'pointer', flexShrink: 0,
    }
}
