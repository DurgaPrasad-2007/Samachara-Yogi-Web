'use client'

import React from 'react'

export interface CroppedSection {
  id: string
  x: number
  y: number
  width: number
  height: number
  label?: string
  shareSlug?: string
  imageUrl?: string | null
}

interface ClipOverlayProps {
  sections: CroppedSection[]
  pageWidth: number
  pageHeight: number
  onSectionClick: (section: CroppedSection) => void
}

/**
 * Invisible clickable hotspot overlay for previously created clips.
 * Does not show any red/solid color box over the newspaper so reading is completely unobstructed.
 * Clicking on the area pops up the previous clip.
 */
export function ClipOverlay({ sections, pageWidth, pageHeight, onSectionClick }: ClipOverlayProps) {
  if (!sections || sections.length === 0 || !pageWidth || !pageHeight) {
    return null
  }

  return (
    <div className="absolute inset-0 pointer-events-none z-20">
      {sections.map((section) => {
        // Percentage based positioning for exact coordinates at any zoom level or screen size
        const leftPercent = (section.x / pageWidth) * 100
        const topPercent = (section.y / pageHeight) * 100
        const widthPercent = (section.width / pageWidth) * 100
        const heightPercent = (section.height / pageHeight) * 100

        return (
          <div
            key={section.id}
            className="absolute pointer-events-auto cursor-pointer bg-transparent transition-opacity hover:bg-black/[0.03] active:bg-black/[0.06]"
            style={{
              left: `${leftPercent}%`,
              top: `${topPercent}%`,
              width: `${widthPercent}%`,
              height: `${heightPercent}%`,
            }}
            title={section.label ? `Click to view clip: ${section.label}` : 'Click to view clip'}
            onClick={(e) => {
              e.stopPropagation()
              onSectionClick(section)
            }}
          />
        )
      })}
    </div>
  )
}
