'use client'

import { useCallback, useEffect, useState } from 'react'
import { Share2, Trash2 } from 'lucide-react'
import { cropImageSection } from '@/lib/crop-image'

interface CroppedSection {
  id: string
  x: number
  y: number
  width: number
  height: number
  label?: string
  shareSlug: string
}

interface ClipOverlayProps {
  imageUrl: string
  sections: CroppedSection[]
  onShare: (section: CroppedSection) => void
  onDelete?: (id: string) => void
  isEditing?: boolean
  onDraw?: (section: Omit<CroppedSection, 'id' | 'shareSlug'>) => void
}

export function ClipOverlay({
  imageUrl,
  sections,
  onShare,
  onDelete,
  isEditing = false,
  onDraw,
}: ClipOverlayProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [drawing, setDrawing] = useState(false)
  const [startPos, setStartPos] = useState({ x: 0, y: 0 })
  const [currentRect, setCurrentRect] = useState<{
    x: number
    y: number
    width: number
    height: number
  } | null>(null)
  const [containerRect, setContainerRect] = useState<DOMRect | null>(null)
  const containerRef = useCallback((el: HTMLDivElement) => {
    if (el) setContainerRect(el.getBoundingClientRect())
  }, [])

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isEditing) return

    const rect = e.currentTarget.getBoundingClientRect()
    setStartPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    })
    setDrawing(true)
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!drawing || !isEditing) return

    const rect = e.currentTarget.getBoundingClientRect()
    const currentX = e.clientX - rect.left
    const currentY = e.clientY - rect.top

    setCurrentRect({
      x: Math.min(startPos.x, currentX),
      y: Math.min(startPos.y, currentY),
      width: Math.abs(currentX - startPos.x),
      height: Math.abs(currentY - startPos.y),
    })
  }

  const handleMouseUp = () => {
    if (drawing && currentRect && currentRect.width > 20 && currentRect.height > 20) {
      onDraw?.(currentRect)
      setCurrentRect(null)
    }
    setDrawing(false)
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full cursor-crosshair"
      style={{ pointerEvents: isEditing ? 'auto' : 'none' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Existing sections */}
      {sections.map((section) => (
        <div
          key={section.id}
          className={`absolute border-2 transition-all ${
            hoveredId === section.id ? 'border-yellow-400 bg-yellow-200/30' : 'border-blue-400 bg-blue-200/20'
          }`}
          style={{
            left: `${(section.x / (containerRect?.width || 1)) * 100}%`,
            top: `${(section.y / (containerRect?.height || 1)) * 100}%`,
            width: `${(section.width / (containerRect?.width || 1)) * 100}%`,
            height: `${(section.height / (containerRect?.height || 1)) * 100}%`,
          }}
          onMouseEnter={() => !isEditing && setHoveredId(section.id)}
          onMouseLeave={() => setHoveredId(null)}
        >
          {/* Label */}
          {section.label && (
            <div className="absolute top-0 left-0 bg-blue-600 text-white text-xs px-2 py-1 z-10">
              {section.label}
            </div>
          )}

          {/* Hover toolbar */}
          {hoveredId === section.id && !isEditing && (
            <div className="absolute top-0 right-0 flex gap-1 p-1 bg-white shadow-lg rounded-bl">
              <button
                onClick={() => onShare(section)}
                className="p-1 hover:bg-blue-100 rounded"
                title="Share this clip"
              >
                <Share2 size={16} className="text-blue-600" />
              </button>
              {onDelete && (
                <button
                  onClick={() => onDelete(section.id)}
                  className="p-1 hover:bg-red-100 rounded"
                  title="Delete this clip"
                >
                  <Trash2 size={16} className="text-red-600" />
                </button>
              )}
            </div>
          )}
        </div>
      ))}

      {/* Drawing preview */}
      {currentRect && (
        <div
          className="absolute border-2 border-dashed border-green-500 bg-green-200/30 pointer-events-none"
          style={{
            left: `${currentRect.x}px`,
            top: `${currentRect.y}px`,
            width: `${currentRect.width}px`,
            height: `${currentRect.height}px`,
          }}
        />
      )}
    </div>
  )
}
