'use client'

import { useState, useEffect } from 'react'
import { Copy, Share2, Download } from 'lucide-react'
import toast from 'react-hot-toast'

interface CroppedSection {
    id: string
    x: number
    y: number
    width: number
    height: number
    label?: string
}

interface ShareDialogProps {
    section: CroppedSection
    issue: { id: string; title: string }
    type: 'magazine' | 'epaper'
    pageImageUrl: string
    onClose: () => void
}

/** Crop an image section using Canvas API */
async function cropImageSection(
    imageUrl: string,
    x: number,
    y: number,
    width: number,
    height: number
): Promise<string> {
    return new Promise((resolve) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'

        img.onload = () => {
            const canvas = document.createElement('canvas')
            canvas.width = width
            canvas.height = height

            const ctx = canvas.getContext('2d')
            if (ctx) {
                ctx.drawImage(img, x, y, width, height, 0, 0, width, height)
                const dataUrl = canvas.toDataURL('image/jpeg', 0.95)
                resolve(dataUrl)
            } else {
                resolve(imageUrl)
            }
        }

        img.onerror = () => {
            resolve(imageUrl)
        }

        img.src = imageUrl
    })
}

/** Download a cropped image section */
function downloadCroppedImage(imageDataUrl: string, filename: string): void {
    const link = document.createElement('a')
    link.href = imageDataUrl
    link.download = filename.endsWith('.jpg') ? filename : `${filename}.jpg`
    link.click()
}

export function ShareDialog({ section, issue, type, pageImageUrl, onClose }: ShareDialogProps) {
    const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/${type}/${issue.id}?clip=${section.id}`
    const [croppedImage, setCroppedImage] = useState<string | null>(null)

    useEffect(() => {
        cropImageSection(pageImageUrl, section.x, section.y, section.width, section.height)
            .then(setCroppedImage)
            .catch(() => setCroppedImage(pageImageUrl))
    }, [pageImageUrl, section])

    const copyLink = () => {
        navigator.clipboard.writeText(shareUrl)
        toast.success('Link copied!')
    }

    const handleDownload = () => {
        if (!croppedImage) return
        downloadCroppedImage(croppedImage, `${section.label || 'article'}.jpg`)
    }

    const shareWhatsApp = () =>
        window.open(
            `https://wa.me/?text=${encodeURIComponent(`Check out this article from ${issue.title}: ${shareUrl}`)}`,
            '_blank'
        )

    const shareFacebook = () =>
        window.open(
            `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
            '_blank'
        )

    const shareTwitter = () =>
        window.open(
            `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`Article from ${issue.title}`)}`,
            '_blank'
        )

    return (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-background rounded-lg shadow-lg max-w-lg w-full max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="sticky top-0 border-b bg-background p-4 flex items-center justify-between">
                    <h2 className="font-semibold flex items-center gap-2">
                        <Share2 className="h-4 w-4" />
                        {section.label || 'Article'} — Share
                    </h2>
                    <button onClick={onClose} className="text-foreground/50 hover:text-foreground">
                        ✕
                    </button>
                </div>

                {/* Content */}
                <div className="p-4 space-y-4">
                    {/* Preview image */}
                    {croppedImage ? (
                        <img src={croppedImage} alt={section.label || 'Article clip'} className="w-full rounded-lg border shadow" />
                    ) : (
                        <div className="flex h-48 items-center justify-center rounded-lg border bg-foreground/5">
                            <p className="text-sm text-foreground/50">Cropping section...</p>
                        </div>
                    )}

                    {/* Info */}
                    <div className="text-sm text-foreground/60">
                        <span className="font-medium text-foreground">{issue.title}</span> • {section.label || 'Article'}
                    </div>

                    {/* Share link */}
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={shareUrl}
                            readOnly
                            className="flex-1 px-3 py-2 text-xs border rounded bg-foreground/5"
                        />
                        <button
                            onClick={copyLink}
                            className="p-2 border rounded hover:bg-foreground/10 transition"
                            title="Copy link"
                        >
                            <Copy className="h-4 w-4" />
                        </button>
                        <button
                            onClick={handleDownload}
                            className="p-2 border rounded hover:bg-foreground/10 transition"
                            title="Download"
                        >
                            <Download className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Social buttons */}
                    <div className="grid grid-cols-3 gap-2">
                        <button
                            onClick={shareWhatsApp}
                            className="px-3 py-2 text-sm font-medium border rounded hover:bg-foreground/10 transition"
                        >
                            WhatsApp
                        </button>
                        <button
                            onClick={shareFacebook}
                            className="px-3 py-2 text-sm font-medium border rounded hover:bg-foreground/10 transition"
                        >
                            Facebook
                        </button>
                        <button
                            onClick={shareTwitter}
                            className="px-3 py-2 text-sm font-medium border rounded hover:bg-foreground/10 transition"
                        >
                            Twitter / X
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
