'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Share2, X } from 'lucide-react'

interface UserSnipperOverlayProps {
  imageRef: React.RefObject<HTMLImageElement | null>
  onDrawComplete: (rect: { x: number; y: number; width: number; height: number }) => void
  onCancel: () => void
}

type HandleType = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'move' | null

export function UserSnipperOverlay({ imageRef, onDrawComplete, onCancel }: UserSnipperOverlayProps) {
  const [currentRect, setCurrentRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null)
  const [activeHandle, setActiveHandle] = useState<HandleType>(null)
  const [initialBoxOnDrag, setInitialBoxOnDrag] = useState<{ x: number; y: number; width: number; height: number } | null>(null)
  const [initialPointerPos, setInitialPointerPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 })

  const overlayRef = useRef<HTMLDivElement>(null)

  // Ensure crop box initializes immediately on mount and updates on container resize
  useEffect(() => {
    const initBox = () => {
      const el = overlayRef.current || imageRef.current
      if (el) {
        const clientWidth = el.clientWidth || 400
        const clientHeight = el.clientHeight || 600
        if (clientWidth > 50 && clientHeight > 50) {
          const boxWidth = Math.round(clientWidth * 0.72)
          const boxHeight = Math.round(clientHeight * 0.42)
          const boxX = Math.round((clientWidth - boxWidth) / 2)
          const boxY = Math.round(clientHeight * 0.16)
          setCurrentRect((prev) => prev || {
            x: Math.max(10, boxX),
            y: Math.max(10, boxY),
            width: boxWidth,
            height: boxHeight,
          })
        }
      }
    }

    // Try immediately and after short tick to ensure DOM dimensions are ready
    initBox()
    const timer = setTimeout(initBox, 50)
    const timer2 = setTimeout(initBox, 200)

    window.addEventListener('resize', initBox)
    return () => {
      clearTimeout(timer)
      clearTimeout(timer2)
      window.removeEventListener('resize', initBox)
    }
  }, [imageRef])

  // Prevent background touch-scrolling while adjusting crop on mobile
  useEffect(() => {
    const handleTouchMovePrevent = (e: TouchEvent) => {
      e.preventDefault()
    }

    const el = overlayRef.current
    if (el) {
      el.addEventListener('touchmove', handleTouchMovePrevent, { passive: false })
    }

    return () => {
      if (el) {
        el.removeEventListener('touchmove', handleTouchMovePrevent)
      }
    }
  }, [])

  const getRelativeCoordinates = useCallback((clientX: number, clientY: number) => {
    if (!overlayRef.current) return { x: 0, y: 0, containerWidth: 0, containerHeight: 0 }
    const rect = overlayRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width))
    const y = Math.max(0, Math.min(clientY - rect.top, rect.height))
    return { x, y, containerWidth: rect.width, containerHeight: rect.height }
  }, [])

  // Universal move & resize logic
  const handlePointerMove = useCallback((clientX: number, clientY: number) => {
    if (!overlayRef.current || !activeHandle || !currentRect || !initialBoxOnDrag) return
    const { containerWidth, containerHeight } = getRelativeCoordinates(clientX, clientY)

    const minSize = 30
    const deltaX = clientX - initialPointerPos.x
    const deltaY = clientY - initialPointerPos.y

    // Moving the whole crop box
    if (activeHandle === 'move') {
      const nextX = Math.max(0, Math.min(initialBoxOnDrag.x + deltaX, containerWidth - initialBoxOnDrag.width))
      const nextY = Math.max(0, Math.min(initialBoxOnDrag.y + deltaY, containerHeight - initialBoxOnDrag.height))
      setCurrentRect({
        ...currentRect,
        x: nextX,
        y: nextY,
      })
      return
    }

    const { x: boxX, y: boxY, width: boxW, height: boxH } = initialBoxOnDrag
    const right = boxX + boxW
    const bottom = boxY + boxH

    // NW (Top-Left)
    if (activeHandle === 'nw') {
      const newX = Math.min(boxX + deltaX, right - minSize)
      const newY = Math.min(boxY + deltaY, bottom - minSize)
      const boundedX = Math.max(0, newX)
      const boundedY = Math.max(0, newY)
      setCurrentRect({
        x: boundedX,
        y: boundedY,
        width: right - boundedX,
        height: bottom - boundedY,
      })
    }
    // N (Top-Center)
    else if (activeHandle === 'n') {
      const newY = Math.min(boxY + deltaY, bottom - minSize)
      const boundedY = Math.max(0, newY)
      setCurrentRect({
        ...currentRect,
        y: boundedY,
        height: bottom - boundedY,
      })
    }
    // NE (Top-Right)
    else if (activeHandle === 'ne') {
      const newY = Math.min(boxY + deltaY, bottom - minSize)
      const boundedY = Math.max(0, newY)
      const newRight = Math.min(containerWidth, Math.max(boxX + minSize, right + deltaX))
      setCurrentRect({
        x: boxX,
        y: boundedY,
        width: newRight - boxX,
        height: bottom - boundedY,
      })
    }
    // E (Middle-Right)
    else if (activeHandle === 'e') {
      const newRight = Math.min(containerWidth, Math.max(boxX + minSize, right + deltaX))
      setCurrentRect({
        ...currentRect,
        width: newRight - boxX,
      })
    }
    // SE (Bottom-Right)
    else if (activeHandle === 'se') {
      const newRight = Math.min(containerWidth, Math.max(boxX + minSize, right + deltaX))
      const newBottom = Math.min(containerHeight, Math.max(boxY + minSize, bottom + deltaY))
      setCurrentRect({
        x: boxX,
        y: boxY,
        width: newRight - boxX,
        height: newBottom - boxY,
      })
    }
    // S (Bottom-Center)
    else if (activeHandle === 's') {
      const newBottom = Math.min(containerHeight, Math.max(boxY + minSize, bottom + deltaY))
      setCurrentRect({
        ...currentRect,
        height: newBottom - boxY,
      })
    }
    // SW (Bottom-Left)
    else if (activeHandle === 'sw') {
      const newX = Math.min(boxX + deltaX, right - minSize)
      const boundedX = Math.max(0, newX)
      const newBottom = Math.min(containerHeight, Math.max(boxY + minSize, bottom + deltaY))
      setCurrentRect({
        x: boundedX,
        y: boxY,
        width: right - boundedX,
        height: newBottom - boxY,
      })
    }
    // W (Middle-Left)
    else if (activeHandle === 'w') {
      const newX = Math.min(boxX + deltaX, right - minSize)
      const boundedX = Math.max(0, newX)
      setCurrentRect({
        ...currentRect,
        x: boundedX,
        width: right - boundedX,
      })
    }
  }, [activeHandle, currentRect, getRelativeCoordinates, initialBoxOnDrag, initialPointerPos])

  // Start dragging a handle or the move area
  const handleStartHandle = (e: React.MouseEvent | React.TouchEvent, handle: HandleType) => {
    e.stopPropagation()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    
    if (currentRect) {
      setInitialBoxOnDrag({ ...currentRect })
      setInitialPointerPos({ x: clientX, y: clientY })
      setActiveHandle(handle)
    }
  }

  // Pointer Up
  const handlePointerUp = () => {
    setActiveHandle(null)
    setInitialBoxOnDrag(null)
  }

  // Final confirmation: converts DOM coordinates to original full image coordinates
  const handleConfirm = () => {
    if (!currentRect || !imageRef.current || !overlayRef.current) {
      return
    }

    const img = imageRef.current
    const overlay = overlayRef.current

    const displayedWidth = overlay.clientWidth || 1
    const displayedHeight = overlay.clientHeight || 1
    const naturalWidth = img.naturalWidth || displayedWidth
    const naturalHeight = img.naturalHeight || displayedHeight

    const scaleX = naturalWidth / displayedWidth
    const scaleY = naturalHeight / displayedHeight

    const originalRect = {
      x: Math.round(currentRect.x * scaleX),
      y: Math.round(currentRect.y * scaleY),
      width: Math.round(currentRect.width * scaleX),
      height: Math.round(currentRect.height * scaleY),
    }

    onDrawComplete(originalRect)
  }

  return (
    <div
      ref={overlayRef}
      className="absolute inset-0 z-30 select-none cursor-default overflow-hidden touch-none"
      onMouseMove={(e) => handlePointerMove(e.clientX, e.clientY)}
      onMouseUp={handlePointerUp}
      onMouseLeave={handlePointerUp}
      onTouchMove={(e) => {
        if (e.touches.length === 1) {
          handlePointerMove(e.touches[0].clientX, e.touches[0].clientY)
        }
      }}
      onTouchEnd={handlePointerUp}
    >
      {/* Dimmed backdrop mask around the crop box */}
      <div 
        className="absolute inset-0 bg-black/50 transition-opacity pointer-events-none"
        style={{
          clipPath: currentRect 
            ? `polygon(
                0% 0%, 0% 100%, 
                ${currentRect.x}px 100%, 
                ${currentRect.x}px ${currentRect.y}px, 
                ${currentRect.x + currentRect.width}px ${currentRect.y}px, 
                ${currentRect.x + currentRect.width}px ${currentRect.y + currentRect.height}px, 
                ${currentRect.x}px ${currentRect.y + currentRect.height}px, 
                ${currentRect.x}px 100%, 
                100% 100%, 100% 0%
              )`
            : undefined
        }}
      />

      {/* Active Crop Box (Solid Blue Border, 8 Square Handles, Top-Left Share/Cancel) */}
      {currentRect && (
        <div
          className="absolute cursor-move select-none touch-none"
          style={{
            left: `${currentRect.x}px`,
            top: `${currentRect.y}px`,
            width: `${currentRect.width}px`,
            height: `${currentRect.height}px`,
          }}
          onMouseDown={(e) => handleStartHandle(e, 'move')}
          onTouchStart={(e) => handleStartHandle(e, 'move')}
        >
          {/* Solid Blue Border Outline */}
          <div className="absolute inset-0 border-2 border-[#0099ff] bg-transparent shadow-[0_0_0_1px_rgba(255,255,255,0.4)] pointer-events-none" />

          {/* Top-Left Action Pill: Share + Cancel (Matching Reference) */}
          <div
            className="absolute -top-9 left-0 flex items-center gap-1.5 z-50 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            {/* Share Button */}
            <button
              onClick={handleConfirm}
              className="flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-gray-100 text-gray-900 text-xs font-bold rounded shadow-md border border-gray-300 transition active:scale-95 cursor-pointer"
              title="Share / Create Clip"
            >
              <Share2 size={13} className="text-gray-800" />
              <span>Share</span>
            </button>

            {/* Cancel Button */}
            <button
              onClick={onCancel}
              className="flex items-center gap-1 px-3 py-1 bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-bold rounded shadow-md transition active:scale-95 cursor-pointer"
              title="Cancel Clipping"
            >
              <X size={13} />
              <span>Cancel</span>
            </button>
          </div>

          {/* 8 Solid Square Crop Handles (Matching Reference) */}
          {/* Top-Left (NW) */}
          <div
            className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-[#0099ff] border-2 border-white rounded-[1px] cursor-nwse-resize z-50 shadow hover:scale-125 transition-transform"
            onMouseDown={(e) => handleStartHandle(e, 'nw')}
            onTouchStart={(e) => handleStartHandle(e, 'nw')}
          />
          {/* Top-Center (N) */}
          <div
            className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-[#0099ff] border-2 border-white rounded-[1px] cursor-ns-resize z-50 shadow hover:scale-125 transition-transform"
            onMouseDown={(e) => handleStartHandle(e, 'n')}
            onTouchStart={(e) => handleStartHandle(e, 'n')}
          />
          {/* Top-Right (NE) */}
          <div
            className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-[#0099ff] border-2 border-white rounded-[1px] cursor-nesw-resize z-50 shadow hover:scale-125 transition-transform"
            onMouseDown={(e) => handleStartHandle(e, 'ne')}
            onTouchStart={(e) => handleStartHandle(e, 'ne')}
          />
          {/* Middle-Right (E) */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -right-1.5 w-3.5 h-3.5 bg-[#0099ff] border-2 border-white rounded-[1px] cursor-ew-resize z-50 shadow hover:scale-125 transition-transform"
            onMouseDown={(e) => handleStartHandle(e, 'e')}
            onTouchStart={(e) => handleStartHandle(e, 'e')}
          />
          {/* Bottom-Right (SE) */}
          <div
            className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-[#0099ff] border-2 border-white rounded-[1px] cursor-nwse-resize z-50 shadow hover:scale-125 transition-transform"
            onMouseDown={(e) => handleStartHandle(e, 'se')}
            onTouchStart={(e) => handleStartHandle(e, 'se')}
          />
          {/* Bottom-Center (S) */}
          <div
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-[#0099ff] border-2 border-white rounded-[1px] cursor-ns-resize z-50 shadow hover:scale-125 transition-transform"
            onMouseDown={(e) => handleStartHandle(e, 's')}
            onTouchStart={(e) => handleStartHandle(e, 's')}
          />
          {/* Bottom-Left (SW) */}
          <div
            className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-[#0099ff] border-2 border-white rounded-[1px] cursor-nesw-resize z-50 shadow hover:scale-125 transition-transform"
            onMouseDown={(e) => handleStartHandle(e, 'sw')}
            onTouchStart={(e) => handleStartHandle(e, 'sw')}
          />
          {/* Middle-Left (W) */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -left-1.5 w-3.5 h-3.5 bg-[#0099ff] border-2 border-white rounded-[1px] cursor-ew-resize z-50 shadow hover:scale-125 transition-transform"
            onMouseDown={(e) => handleStartHandle(e, 'w')}
            onTouchStart={(e) => handleStartHandle(e, 'w')}
          />
        </div>
      )}
    </div>
  )
}
