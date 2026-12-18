'use client'

import { useState } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { Search, Calendar, FileText, BookOpen, Newspaper, Loader2, X, Filter, Globe } from 'lucide-react'
import { format } from 'date-fns'
import Link from 'next/link'

interface SearchResult {
  id: string
  title: string
  date?: string | Date
  month?: number
  year?: number
  type: 'newspaper' | 'magazine'
  thumbnailUrl?: string | null
  language: string
}

export default function SearchPage() {
  const { language: currentLanguage } = useLanguage()
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [language, setLanguage] = useState('')
  const [type, setType] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasSearched, setHasSearched] = useState(false)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    
    setLoading(true)
    setError(null)
    setHasSearched(true)

    try {
      const params = new URLSearchParams()
      if (dateFrom) params.append('dateFrom', dateFrom)
      if (dateTo) params.append('dateTo', dateTo)
      if (language) params.append('language', language)
      if (type) params.append('type', type)
      params.append('page', '1')
      params.append('limit', '50')

      const res = await fetch(`/api/search?${params.toString()}`)
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        throw new Error(errorData.error || `Search failed (${res.status}). Please try again.`)
      }

      const data = await res.json()
      // API returns { data: [...], pagination: {...} } format
      const searchResults = Array.isArray(data.data) ? data.data : []
      setResults(searchResults)
      
      if (searchResults.length === 0 && !error) {
        // No error but no results - this is valid
      }
    } catch (error: any) {
      console.error('Search error:', error)
      setError(error.message || 'An error occurred while searching. Please try again.')
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  const clearSearch = () => {
    setDateFrom('')
    setDateTo('')
    setLanguage('')
    setType('')
    setResults([])
    setError(null)
    setHasSearched(false)
  }

  const translations = {
    TELUGU: {
      title: 'శోధించు',
      subtitle: 'Search for historical issues by date, language, or type',
      language: 'భాష',
      type: 'రకం',
      dateFrom: 'తేదీ నుండి',
      dateTo: 'తేదీ వరకు',
      allLanguages: 'అన్ని భాషలు',
      allTypes: 'అన్ని రకాలు',
      search: 'శోధించు',
      searching: 'శోధిస్తోంది...',
      clear: 'తొలగించు',
      searchResults: 'శోధన ఫలితాలు',
      noResults: 'ఫలితాలు కనుగొనబడలేదు. మీ శోధన ప్రమాణాలను సర్దుబాటు చేయండి.',
      view: 'చూడండి',
      newspaper: 'వార్తాపత్రిక',
      magazine: 'మాగజైన్',
      startSearch: 'Start searching to find issues',
    },
    ENGLISH: {
      title: 'Search',
      subtitle: 'Search for historical issues by date, language, or type',
      language: 'Language',
      type: 'Type',
      dateFrom: 'Date From',
      dateTo: 'Date To',
      allLanguages: 'All Languages',
      allTypes: 'All Types',
      search: 'Search',
      searching: 'Searching...',
      clear: 'Clear',
      searchResults: 'Search Results',
      noResults: 'No results found. Try adjusting your search criteria.',
      view: 'View',
      newspaper: 'Newspaper',
      magazine: 'Magazine',
      startSearch: 'Start searching to find issues',
    },
  }

  const t = translations[currentLanguage]

  // Count active filters
  const activeFilters = [language, type, dateFrom, dateTo].filter(Boolean).length

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="animate-fade-in">
        <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 font-serif ${currentLanguage === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
          <span className="accent-underline">{t.title}</span>
        </h1>
        <p className={`text-base sm:text-lg font-sans ${currentLanguage === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>{t.subtitle}</p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="card-warm p-5 sm:p-6 space-y-5 animate-slide-up">
        {/* Filter Header */}
        <div className="flex items-center gap-2 pb-3" style={{ borderBottom: '1px solid var(--warm-200)' }}>
          <Filter className="w-5 h-5" style={{ color: 'var(--accent-red)' }} />
          <span className="font-sans font-medium" style={{ color: 'var(--heading)' }}>
            {currentLanguage === LanguageType.TELUGU ? 'ఫిల్టర్లు' : 'Filters'}
          </span>
          {activeFilters > 0 && (
            <span className="badge badge-red ml-2">{activeFilters} active</span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Language */}
          <div>
            <label className="block text-sm font-medium mb-2 font-sans" style={{ color: 'var(--warm-700)' }}>{t.language}</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-4 py-3 rounded-xl font-sans text-sm transition-all duration-200 focus:outline-none"
              style={{ 
                border: '1px solid var(--warm-300)', 
                background: 'var(--surface)',
                color: 'var(--warm-700)'
              }}
            >
              <option value="">{t.allLanguages}</option>
              <option value="TELUGU">Telugu</option>
              <option value="ENGLISH">English</option>
            </select>
          </div>

          {/* Type */}
          <div>
            <label className="block text-sm font-medium mb-2 font-sans" style={{ color: 'var(--warm-700)' }}>{t.type}</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-4 py-3 rounded-xl font-sans text-sm transition-all duration-200 focus:outline-none"
              style={{ 
                border: '1px solid var(--warm-300)', 
                background: 'var(--surface)',
                color: 'var(--warm-700)'
              }}
            >
              <option value="">{t.allTypes}</option>
              <option value="newspaper">{t.newspaper}</option>
              <option value="magazine">{t.magazine}</option>
            </select>
          </div>

          {/* Date From */}
          <div>
            <label className="block text-sm font-medium mb-2 font-sans" style={{ color: 'var(--warm-700)' }}>{t.dateFrom}</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-4 py-3 rounded-xl font-sans text-sm transition-all duration-200 focus:outline-none"
              style={{ 
                border: '1px solid var(--warm-300)', 
                background: 'var(--surface)',
                color: 'var(--warm-700)'
              }}
            />
          </div>

          {/* Date To */}
          <div>
            <label className="block text-sm font-medium mb-2 font-sans" style={{ color: 'var(--warm-700)' }}>{t.dateTo}</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-4 py-3 rounded-xl font-sans text-sm transition-all duration-200 focus:outline-none"
              style={{ 
                border: '1px solid var(--warm-300)', 
                background: 'var(--surface)',
                color: 'var(--warm-700)'
              }}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-3" style={{ borderTop: '1px solid var(--warm-200)' }}>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 sm:flex-initial px-8 py-3 text-white rounded-xl font-sans font-medium flex items-center justify-center gap-2 transition-all duration-300 hover:scale-[1.02] hover:shadow-warm-lg disabled:opacity-50 disabled:cursor-not-allowed min-h-[48px]"
            style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{t.searching}</span>
              </>
            ) : (
              <>
                <Search className="w-5 h-5" />
                <span>{t.search}</span>
              </>
            )}
          </button>
          {(hasSearched || dateFrom || dateTo || language || type) && (
            <button
              type="button"
              onClick={clearSearch}
              className="px-6 py-3 rounded-xl font-sans font-medium flex items-center justify-center gap-2 transition-all duration-300 hover:scale-[1.02] min-h-[48px]"
              style={{ border: '1px solid var(--warm-300)', color: 'var(--warm-700)' }}
            >
              <X className="w-5 h-5" />
              <span>{t.clear}</span>
            </button>
          )}
        </div>
      </form>

      {/* Error Message */}
      {error && (
        <div className="p-4 rounded-xl flex items-center gap-3 animate-fade-in" style={{ background: 'rgba(196, 30, 58, 0.08)', border: '1px solid rgba(196, 30, 58, 0.2)' }}>
          <div className="flex-shrink-0">
            <X className="w-5 h-5" style={{ color: 'var(--accent-red)' }} />
          </div>
          <p className="font-sans text-sm" style={{ color: 'var(--accent-red)' }}>{error}</p>
        </div>
      )}

      {/* Search Results */}
      {hasSearched && !loading && results.length > 0 && (
        <div className="space-y-5 animate-fade-in">
          <div className="flex items-center justify-between">
            <h2 className={`text-xl font-bold font-serif ${currentLanguage === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.searchResults} <span style={{ color: 'var(--warm-500)' }}>({results.length})</span>
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            {results.map((result, index) => (
              <Link
                key={result.id}
                href={result.type === 'newspaper' ? `/epaper/${result.id}` : `/magazine/${result.id}`}
                prefetch={true}
                className="card-warm overflow-hidden animate-scale-in group"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Thumbnail */}
                <div
                  className={`${result.type === 'magazine' ? 'aspect-[4/3] bg-warm-50' : 'aspect-[3/4] bg-warm-100'} overflow-hidden relative`}
                >
                  {result.thumbnailUrl ? (
                    <img
                      src={result.thumbnailUrl}
                      alt={result.title}
                      className={`w-full h-full ${result.type === 'magazine' ? 'object-contain' : 'object-cover object-top'} transition-transform duration-500 group-hover:scale-105`}
                      loading="lazy"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement
                        target.style.display = 'none'
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      {result.type === 'newspaper' ? (
                        <Newspaper className="w-14 h-14" style={{ color: 'var(--warm-400)' }} />
                      ) : (
                        <BookOpen className="w-14 h-14" style={{ color: 'var(--warm-400)' }} />
                      )}
                    </div>
                  )}
                  {/* Type Badge */}
                  <div className="absolute top-3 left-3">
                    <span className={`badge ${result.type === 'newspaper' ? 'badge-red' : 'badge-orange'} flex items-center gap-1`}>
                      {result.type === 'newspaper' ? <Newspaper className="w-3 h-3" /> : <BookOpen className="w-3 h-3" />}
                      {result.type === 'newspaper' ? t.newspaper : t.magazine}
                    </span>
                  </div>
                  {/* Language Badge */}
                  <div className="absolute top-3 right-3">
                    <span className="badge flex items-center gap-1" style={{ background: 'rgba(255,255,255,0.9)', color: 'var(--warm-600)' }}>
                      <Globe className="w-3 h-3" />
                      {result.language === 'TELUGU' ? 'తెలుగు' : 'EN'}
                    </span>
                  </div>
                </div>
                
                {/* Card Content */}
                <div className="p-4">
                  <h3 className={`font-semibold text-sm mb-2 line-clamp-2 font-sans transition-colors duration-300 group-hover:text-brand-red ${currentLanguage === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                    {result.title}
                  </h3>
                  <div className="flex items-center gap-2 text-xs font-sans" style={{ color: 'var(--warm-500)' }}>
                    <Calendar className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">
                      {result.date
                        ? format(new Date(result.date), 'MMM dd, yyyy')
                        : result.month && result.year
                        ? format(new Date(result.year, result.month - 1), 'MMMM yyyy')
                        : 'N/A'}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* No Results */}
      {hasSearched && !loading && results.length === 0 && !error && (
        <div className="text-center py-16 card-warm animate-fade-in">
          <FileText className="w-14 h-14 mx-auto mb-4" style={{ color: 'var(--warm-400)' }} />
          <p className={`mb-3 font-sans ${currentLanguage === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>{t.noResults}</p>
          <button
            onClick={clearSearch}
            className="font-sans font-medium text-sm transition-colors hover:underline"
            style={{ color: 'var(--accent-red)' }}
          >
            {t.clear}
          </button>
        </div>
      )}

      {/* Initial State */}
      {!hasSearched && !loading && (
        <div className="text-center py-16 card-warm animate-fade-in">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center" style={{ background: 'var(--warm-100)' }}>
            <Search className="w-8 h-8" style={{ color: 'var(--warm-400)' }} />
          </div>
          <p className={`font-sans ${currentLanguage === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>{t.startSearch}</p>
        </div>
      )}
    </div>
  )
}
