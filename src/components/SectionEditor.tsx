'use client'

/* eslint-disable @next/next/no-img-element */
import { useState, useCallback } from 'react'
import { X, Plus } from 'lucide-react'
import { ClipOverlay } from '@/components/ClipOverlay'
import { slugify } from '@/lib/generate-slug'

interface DrawnSection {
  x: number
  y: number
  width: number
  height: number
  label?: string
}

interface SectionEditorProps {
  imageUrl: string
  onSave: (sections: (DrawnSection & { label: string })[]) => Promise<void>
  existingSections?: (DrawnSection & { id: string; shareSlug: string })[]
}

export function SectionEditor({ imageUrl, onSave, existingSections = [] }: SectionEditorProps) {
  const [sections, setSections] = useState<
    (DrawnSection & { tempId: string; shareSlug?: string; id?: string })[]
  >(
    existingSections.map((s) => ({
      ...s,
      tempId: s.id,
      shareSlug: s.shareSlug,
    }))
  )
  const [currentLabel, setCurrentLabel] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const handleDraw = (rect: { x: number; y: number; width: number; height: number; label?: string }) => {
    const tempId = `temp-${Date.now()}`
    setSections([...sections, { ...rect, tempId, label: currentLabel || rect.label }])
    setCurrentLabel('')
  }

  const handleDelete = (tempId: string) => {
    setSections(sections.filter((s) => s.tempId !== tempId))
  }

  const handleShare = (section: { id: string; x: number; y: number; width: number; height: number; label?: string; shareSlug: string }) => {
    // Create slug from label or generate random
    const slug = section.label ? slugify(section.label) : `clip-${Date.now()}`
    // In real implementation, would open share dialog after saving
    console.log('Would share:', section, 'with slug:', slug)
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const sectionsToSave = sections
        .filter((s) => !s.id) // Only save new sections
        .map((s) => ({
          x: s.x,
          y: s.y,
          width: s.width,
          height: s.height,
          label: s.label || 'Untitled',
        }))

      if (sectionsToSave.length === 0) {
        alert('No new sections to save')
        return
      }

      await onSave(sectionsToSave)
      alert('Sections saved successfully!')
    } catch (error) {
      console.error('Failed to save sections:', error)
      alert('Failed to save sections')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-900">
          Draw rectangles on the image to define article regions. Add optional labels to describe each section.
        </p>
      </div>

      {/* Label Input */}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Optional label for next section"
          value={currentLabel}
          onChange={(e) => setCurrentLabel(e.target.value)}
          className="flex-1 px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <span className="text-sm text-gray-500 whitespace-nowrap self-center">
          Draw on image →
        </span>
      </div>

      {/* Image with Overlay */}
      <div className="relative bg-gray-100 rounded-lg overflow-hidden">
        <img src={imageUrl} alt="Page for editing" className="w-full h-auto block" />
        <ClipOverlay
          imageUrl={imageUrl}
          sections={sections.map((s) => ({
            id: s.tempId,
            x: s.x,
            y: s.y,
            width: s.width,
            height: s.height,
            label: s.label,
            shareSlug: s.shareSlug || '',
          }))}
          onShare={handleShare}
          onDelete={handleDelete}
          isEditing={true}
          onDraw={handleDraw}
        />
      </div>

      {/* Sections List */}
      {sections.length > 0 && (
        <div className="border rounded-lg p-4">
          <h3 className="font-semibold mb-3">Drawn Sections ({sections.length})</h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {sections.map((section) => (
              <div key={section.tempId} className="flex gap-2 p-2 bg-gray-50 rounded text-sm items-center">
                <div className="flex-1">
                  <p className="font-medium">
                    {section.label || 'Untitled'} {section.id && '(saved)'}
                  </p>
                  <p className="text-gray-500 text-xs">
                    {Math.round(section.width)} × {Math.round(section.height)}px
                  </p>
                </div>
                {!section.id && (
                  <button
                    onClick={() => handleDelete(section.tempId)}
                    className="p-1 hover:bg-red-100 rounded transition"
                  >
                    <X size={16} className="text-red-600" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Save Button */}
      <button
        onClick={handleSave}
        disabled={isSaving || sections.filter((s) => !s.id).length === 0}
        className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
      >
        <Plus size={18} />
        {isSaving ? 'Saving...' : 'Save Sections'}
      </button>
    </div>
  )
}
