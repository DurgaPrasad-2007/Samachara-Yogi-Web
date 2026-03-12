'use client'

interface CroppedSection {
    id: string
    x: number
    y: number
    width: number
    height: number
    label?: string
}

interface ClipOverlayProps {
    sections: CroppedSection[]
    pageWidth: number
    pageHeight: number
    onSectionClick: (section: CroppedSection) => void
}

export function ClipOverlay({ sections, pageWidth, pageHeight, onSectionClick }: ClipOverlayProps) {
    return (
        <div className="absolute inset-0" style={{ width: `${pageWidth}px`, height: `${pageHeight}px` }}>
            {sections.map((s) => (
                <button
                    key={s.id}
                    onClick={() => onSectionClick(s)}
                    className="absolute border-2 border-primary/60 bg-primary/10 transition-all hover:border-primary hover:bg-primary/20"
                    style={{
                        left: `${s.x}px`,
                        top: `${s.y}px`,
                        width: `${s.width}px`,
                        height: `${s.height}px`,
                    }}
                    title={s.label || 'Click to view & share this article'}
                >
                    <span className="absolute -top-5 left-0 rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground shadow">
                        {s.label || 'Article'}
                    </span>
                </button>
            ))}
        </div>
    )
}
