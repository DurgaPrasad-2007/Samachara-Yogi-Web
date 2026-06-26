'use client'

import React, { useState, useRef, useEffect } from 'react'
import { X, Check } from 'lucide-react'

interface UserSnipperOverlayProps {
  imageRef: React.RefObject<HTMLImageElement>
  onDrawComplete: (rect: { x: number; y: number; width: number; height: number }) => void
  onCancel: () => void
}

export function UserSnipperOverlay({ imageRef, onDrawComplete, onCancel }: UserSnipperOverlayProps) {
  const [isDrawing, setIsDrawing] = useState(false)
  const [isAdjusting, setIsAdjusting] = useState(false)
  const [startPos, setStartPos] = useState({ x: 0, y: 0 })
  const [currentRect, setCurrentRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null)
  const [activeHandle, setActiveHandle] = useState<string | null>(null)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  
  const overlayRef = useRef<HTMLDivElement>(null)

  // Prevent browser touch gestures (like scrolling/zooming) when dragging/adjusting on mobile
  useEffect(() => {
    const handleTouchMovePrevent = (e: TouchEvent) => {
      if (isDrawing || activeHandle) {
        e.preventDefault()
      }
    }

    const element = overlayRef.current
    if (element) {
      element.addEventListener('touchmove', handleTouchMovePrevent, { passive: false })
    }

    return () => {
      if (element) {
        element.removeEventListener('touchmove', handleTouchMovePrevent)
      }
    }
  }, [isDrawing, activeHandle])

  const getCoordinates = (clientX: number, clientY: number, containerRect: DOMRect) => {
    const x = Math.max(0, Math.min(clientX - containerRect.left, containerRect.width))
    const y = Math.max(0, Math.min(clientY - containerRect.top, containerRect.height))
    return { x, y }
  }

  // Unified Move/Resize Handler
  const handleMove = (clientX: number, clientY: number) => {
    if (!overlayRef.current || !currentRect) return
    const containerRect = overlayRef.current.getBoundingClientRect()
    const pos = getCoordinates(clientX, clientY, containerRect)

    if (isDrawing) {
      const x = Math.min(startPos.x, pos.x)
      const y = Math.min(startPos.y, pos.y)
      const width = Math.abs(pos.x - startPos.x)
      const height = Math.abs(pos.y - startPos.y)
      setCurrentRect({ x, y, width, height })
      return
    }

    if (!activeHandle) return

    let { x, y, width, height } = currentRect
    const right = x + width
    const bottom = y + height
    const minSize = 25 // Minimum size to prevent box collapse

    if (activeHandle === 'move') {
      const nextX = Math.max(0, Math.min(clientX - containerRect.left - dragOffset.x, containerRect.width - width))
      const nextY = Math.max(0, Math.min(clientY - containerRect.top - dragOffset.y, containerRect.height - height))
      setCurrentRect({ ...currentRect, x: nextX, y: nextY })
      return
    }

    if (activeHandle === 'nw') {
      const newX = Math.min(pos.x, right - minSize)
      const newY = Math.min(pos.y, bottom - minSize)
      setCurrentRect({
        x: newX,
        y: newY,
        width: right - newX,
        height: bottom - newY
      })
    } else if (activeHandle === 'ne') {
      const newRight = Math.max(pos.x, x + minSize)
      const newY = Math.min(pos.y, bottom - minSize)
      setCurrentRect({
        x,
        y: newY,
        width: newRight - x,
        height: bottom - newY
      })
    } else if (activeHandle === 'sw') {
      const newX = Math.min(pos.x, right - minSize)
      const newBottom = Math.max(pos.y, y + minSize)
      setCurrentRect({
        x: newX,
        y,
        width: right - newX,
        height: newBottom - y
      })
    } else if (activeHandle === 'se') {
      const newRight = Math.max(pos.x, x + minSize)
      const newBottom = Math.max(pos.y, y + minSize)
      setCurrentRect({
        x,
        y,
        width: newRight - x,
        height: newBottom - y
      })
    }
  }

  // Mouse Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return // Left click only
    if (isAdjusting) {
      setIsAdjusting(false)
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const pos = getCoordinates(e.clientX, e.clientY, rect)
    
    setStartPos(pos)
    setIsDrawing(true)
    setCurrentRect({ x: pos.x, y: pos.y, width: 0, height: 0 })
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    handleMove(e.clientX, e.clientY)
  }

  const handleMouseUp = () => {
    if (isDrawing) {
      setIsDrawing(false)
      if (currentRect && currentRect.width >= 15 && currentRect.height >= 15) {
        setIsAdjusting(true)
      } else {
        setCurrentRect(null)
        setIsAdjusting(false)
      }
    } else if (activeHandle) {
      setActiveHandle(null)
    }
  }

  // Touch Handlers
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return
    if (isAdjusting) {
      setIsAdjusting(false)
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const touch = e.touches[0]
    const pos = getCoordinates(touch.clientX, touch.clientY, rect)

    setStartPos(pos)
    setIsDrawing(true)
    setCurrentRect({ x: pos.x, y: pos.y, width: 0, height: 0 })
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return
    handleMove(e.touches[0].clientX, e.touches[0].clientY)
  }

  const handleTouchEnd = () => {
    if (isDrawing) {
      setIsDrawing(false)
      if (currentRect && currentRect.width >= 15 && currentRect.height >= 15) {
        setIsAdjusting(true)
      } else {
        setCurrentRect(null)
        setIsAdjusting(false)
      }
    } else if (activeHandle) {
      setActiveHandle(null)
    }
  }

  // Box Dragger Handlers (to move the entire crop selection)
  const handleBoxMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    if (!currentRect || !overlayRef.current) return
    const containerRect = overlayRef.current.getBoundingClientRect()
    const clickX = e.clientX - containerRect.left
    const clickY = e.clientY - containerRect.top
    
    setDragOffset({
      x: clickX - currentRect.x,
      y: clickY - currentRect.y
    })
    setActiveHandle('move')
  }

  const handleBoxTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation()
    if (e.touches.length !== 1 || !currentRect || !overlayRef.current) return
    const containerRect = overlayRef.current.getBoundingClientRect()
    const touch = e.touches[0]
    const clickX = touch.clientX - containerRect.left
    const clickY = touch.clientY - containerRect.top
    
    setDragOffset({
      x: clickX - currentRect.x,
      y: clickY - currentRect.y
    })
    setActiveHandle('move')
  }

  const processDrawComplete = () => {
    if (!currentRect || !imageRef.current || !overlayRef.current) {
      setCurrentRect(null)
      setIsAdjusting(false)
      return
    }

    const img = imageRef.current
    const overlay = overlayRef.current
    
    const displayedWidth = overlay.clientWidth
    const displayedHeight = overlay.clientHeight
    const naturalWidth = img.naturalWidth
    const naturalHeight = img.naturalHeight

    const scaleX = naturalWidth / displayedWidth
    const scaleY = naturalHeight / displayedHeight

    // Translate DOM coordinates to original high-res image dimensions
    const originalRect = {
      x: currentRect.x * scaleX,
      y: currentRect.y * scaleY,
      width: currentRect.width * scaleX,
      height: currentRect.height * scaleY,
    }

    onDrawComplete(originalRect)
    setCurrentRect(null)
    setIsAdjusting(false)
  }

  // Calculate dynamic floating action buttons position (ensure they never render off-screen)
  const overlayHeight = overlayRef.current?.clientHeight || 0
  const renderAbove = currentRect && (currentRect.y + currentRect.height + 60 > overlayHeight)
  const buttonsPositionStyle = currentRect
    ? renderAbove
      ? { top: `${Math.max(10, currentRect.y - 50)}px`, left: `${currentRect.x + currentRect.width / 2}px` }
      : { top: `${currentRect.y + currentRect.height + 12}px`, left: `${currentRect.x + currentRect.width / 2}px` }
    : { top: '0px', left: '0px' }

  return (
    <div
      ref={overlayRef}
      className="absolute inset-0 z-30 select-none cursor-crosshair bg-black/15 animate-fade-in overflow-hidden"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Visual Instruction Hint */}
      {!isAdjusting && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-black/75 text-white text-xs px-3.5 py-2 rounded-full pointer-events-none font-medium shadow shadow-black/40 animate-fade-in z-40">
          Drag to crop article clip
        </div>
      )}

      {/* Dimmed mask backdrop + cutout */}
      {currentRect && (
        <div
          className="absolute border-2 border-red-600 bg-black/0 ring-[9999px] ring-black/45 pointer-events-none"
          style={{
            left: `${currentRect.x}px`,
            top: `${currentRect.y}px`,
            width: `${currentRect.width}px`,
            height: `${currentRect.height}px`,
          }}
        />
      )}

      {/* Interactive Crop Box overlay */}
      {currentRect && (
        <div
          className="absolute cursor-move select-none touch-none"
          style={{
            left: `${currentRect.x}px`,
            top: `${currentRect.y}px`,
            width: `${currentRect.width}px`,
            height: `${currentRect.height}px`,
          }}
          onMouseDown={handleBoxMouseDown}
          onTouchStart={handleBoxTouchStart}
        >
          {/* Inner dashed guideline */}
          <div className="absolute inset-0 border border-dashed border-white/60 pointer-events-none" />

          {/* Corner handles styled for finger touches */}
          {isAdjusting && (
            <>
              {/* Northwest (Top-Left) */}
              <div 
                className="absolute w-8 h-8 -left-4 -top-4 flex items-center justify-center cursor-nwse-resize z-50 touch-none group"
                onMouseDown={(e) => { e.stopPropagation(); setActiveHandle('nw'); }}
                onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); setActiveHandle('nw'); }}
              >
                <div className="w-3.5 h-3.5 bg-red-600 rounded-full border-2 border-white shadow-md active:scale-125 transition-transform" />
              </div>

              {/* Northeast (Top-Right) */}
              <div 
                className="absolute w-8 h-8 -right-4 -top-4 flex items-center justify-center cursor-nesw-resize z-50 touch-none"
                onMouseDown={(e) => { e.stopPropagation(); setActiveHandle('ne'); }}
                onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); setActiveHandle('ne'); }}
              >
                <div className="w-3.5 h-3.5 bg-red-600 rounded-full border-2 border-white shadow-md active:scale-125 transition-transform" />
              </div>

              {/* Southwest (Bottom-Left) */}
              <div 
                className="absolute w-8 h-8 -left-4 -bottom-4 flex items-center justify-center cursor-nesw-resize z-50 touch-none"
                onMouseDown={(e) => { e.stopPropagation(); setActiveHandle('sw'); }}
                onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); setActiveHandle('sw'); }}
              >
                <div className="w-3.5 h-3.5 bg-red-600 rounded-full border-2 border-white shadow-md active:scale-125 transition-transform" />
              </div>

              {/* Southeast (Bottom-Right) */}
              <div 
                className="absolute w-8 h-8 -right-4 -bottom-4 flex items-center justify-center cursor-nwse-resize z-50 touch-none"
                onMouseDown={(e) => { e.stopPropagation(); setActiveHandle('se'); }}
                onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); setActiveHandle('se'); }}
              >
                <div className="w-3.5 h-3.5 bg-red-600 rounded-full border-2 border-white shadow-md active:scale-125 transition-transform" />
              </div>
            </>
          )}

          {/* Dimension indicator */}
          <div className="absolute top-2 left-2 bg-red-600/90 text-white font-mono text-[9px] px-1.5 py-0.5 rounded shadow pointer-events-none">
            {Math.round(currentRect.width)} x {Math.round(currentRect.height)}
          </div>
        </div>
      )}

      {/* Floating Action Controls */}
      {isAdjusting && currentRect && (
        <div 
          className="absolute z-40 flex items-center gap-2 p-1.5 bg-white rounded-full shadow-2xl border border-gray-200 animate-scale-in"
          style={{
            ...buttonsPositionStyle,
            transform: 'translateX(-50%)',
          }}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              setCurrentRect(null)
              setIsAdjusting(false)
            }}
            className="flex items-center justify-center p-2 rounded-full text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors touch-manipulation min-h-[36px] min-w-[36px]"
            title="Reset Snippet"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="w-px h-5 bg-gray-200" />
          <button
            onClick={processDrawComplete}
            className="flex items-center justify-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-full font-semibold text-xs transition shadow-sm hover:shadow hover:scale-105 active:scale-95 touch-manipulation min-h-[36px]"
            title="Confirm Crop"
          >
            <Check className="w-3.5 h-3.5" />
            Confirm
          </button>
        </div>
      )}

      {/* Exit Snipping Mode Floating Button (if not currently drawing/adjusting) */}
      {!currentRect && (
        <button
          onClick={onCancel}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-gray-800/95 hover:bg-gray-900 text-white font-semibold text-xs px-4 py-2.5 rounded-full shadow-lg transition active:scale-95 z-40 flex items-center gap-1.5"
        >
          <X className="w-3.5 h-3.5" />
          Cancel Snipping
        </button>
      )}
    </div>
  )
}
