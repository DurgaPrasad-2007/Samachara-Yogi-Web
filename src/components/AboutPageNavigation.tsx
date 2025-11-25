'use client'

import { useState, useEffect } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { Menu, X, ChevronUp } from 'lucide-react'

interface Section {
  id: string
  label: string
  labelTelugu: string
}

const sections: Section[] = [
  { id: 'mission-vision', label: 'Mission & Vision', labelTelugu: 'లక్ష్యం & దృష్టి' },
  { id: 'values', label: 'Our Values', labelTelugu: 'మా విలువలు' },
  { id: 'founders', label: 'Our Founders', labelTelugu: 'మా స్థాపకులు' },
  { id: 'team', label: 'Our Team', labelTelugu: 'మా బృందం' },
  { id: 'timeline', label: 'Our Journey', labelTelugu: 'మా ప్రయాణం' },
  { id: 'milestones', label: 'Achievements', labelTelugu: 'సాధనలు' },
  { id: 'features', label: 'Features', labelTelugu: 'విశేషాలు' },
  { id: 'contact', label: 'Contact', labelTelugu: 'సంప్రదించండి' },
]

export function AboutPageNavigation() {
  const { language } = useLanguage()
  const [activeSection, setActiveSection] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [showBackToTop, setShowBackToTop] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      // Show/hide back to top button
      setShowBackToTop(window.scrollY > 500)

      // Find active section
      const scrollPosition = window.scrollY + 150
      
      for (let i = sections.length - 1; i >= 0; i--) {
        const element = document.getElementById(sections[i].id)
        if (element && element.offsetTop <= scrollPosition) {
          setActiveSection(sections[i].id)
          break
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll() // Initial check

    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id)
    if (element) {
      const headerOffset = 100
      const elementPosition = element.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      })
      setIsOpen(false)
    }
  }

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  const isTelugu = language === LanguageType.TELUGU

  return (
    <>
      {/* Mobile TOC Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="sm:hidden fixed bottom-20 right-6 z-40 p-3 bg-white rounded-full shadow-lg border border-gray-200 touch-manipulation min-h-[48px] min-w-[48px] flex items-center justify-center"
        aria-label="Table of contents"
      >
        {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile TOC Overlay */}
      {isOpen && (
        <div
          className="sm:hidden fixed inset-0 bg-black bg-opacity-50 z-30"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sticky Table of Contents */}
      <nav
        className={`fixed left-0 top-20 sm:top-24 w-64 bg-white border-r border-gray-200 shadow-lg z-30 h-[calc(100vh-5rem)] overflow-y-auto transform transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full sm:translate-x-0'
        }`}
      >
        <div className="p-4 border-b border-gray-200">
          <h3 className={`text-sm font-semibold uppercase tracking-wider ${isTelugu ? 'telugu' : ''}`} style={{ color: 'var(--warm-500)' }}>
            {isTelugu ? 'విషయ సూచిక' : 'Table of Contents'}
          </h3>
        </div>
        <ul className="p-2 space-y-1">
          {sections.map((section) => {
            const isActive = activeSection === section.id
            return (
              <li key={section.id}>
                <button
                  onClick={() => scrollToSection(section.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-all duration-200 text-sm font-sans touch-manipulation min-h-[40px] ${
                    isActive
                      ? 'bg-red-600 text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  } ${isTelugu ? 'telugu' : ''}`}
                >
                  {isTelugu ? section.labelTelugu : section.label}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Back to Top Button */}
      {showBackToTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 sm:right-8 z-40 p-3 bg-red-600 text-white rounded-full shadow-lg hover:bg-red-700 transition-all duration-300 hover:scale-110 touch-manipulation min-h-[48px] min-w-[48px] flex items-center justify-center"
          aria-label="Back to top"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
      )}
    </>
  )
}

