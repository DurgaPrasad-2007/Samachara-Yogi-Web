'use client'

import { useState } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { Search, Calendar, FileText, BookOpen, Newspaper, Loader2, X } from 'lucide-react'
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="text-center sm:text-left">
        <h1 className={`text-3xl sm:text-4xl font-bold mb-2 text-gray-800 ${currentLanguage === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {t.title}
        </h1>
        <p className="text-gray-600">{t.subtitle}</p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="bg-white rounded-xl shadow-lg p-4 sm:p-6 space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Language */}
          <div>
            <label className="block text-sm font-medium mb-2">{t.language}</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent bg-white"
            >
              <option value="">{t.allLanguages}</option>
              <option value="TELUGU">Telugu</option>
              <option value="ENGLISH">English</option>
            </select>
          </div>

          {/* Type */}
          <div>
            <label className="block text-sm font-medium mb-2">{t.type}</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent bg-white"
            >
              <option value="">{t.allTypes}</option>
              <option value="newspaper">{t.newspaper}</option>
              <option value="magazine">{t.magazine}</option>
            </select>
          </div>

          {/* Date From */}
          <div>
            <label className="block text-sm font-medium mb-2">{t.dateFrom}</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent bg-white"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="block text-sm font-medium mb-2">{t.dateTo}</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent bg-white"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 sm:flex-initial px-8 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center justify-center gap-2"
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
              className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium flex items-center justify-center gap-2"
            >
              <X className="w-5 h-5" />
              <span>{t.clear}</span>
            </button>
          )}
        </div>
      </form>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <div className="flex-shrink-0">
            <X className="w-5 h-5 text-red-600" />
          </div>
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Search Results */}
      {hasSearched && !loading && results.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">
              {t.searchResults} <span className="text-gray-500">({results.length})</span>
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {results.map((result) => (
              <Link
                key={result.id}
                href={result.type === 'newspaper' ? `/epaper/${result.id}` : `/magazine/${result.id}`}
                className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-all hover:-translate-y-1"
              >
                {result.thumbnailUrl ? (
                  <div className="aspect-[3/4] overflow-hidden bg-gray-100">
                    <img
                      src={result.thumbnailUrl}
                      alt={result.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      onError={(e) => {
                        // Hide image on error, show placeholder
                        const target = e.target as HTMLImageElement
                        target.style.display = 'none'
                        const parent = target.parentElement
                        if (parent) {
                          parent.innerHTML = `
                            <div class="aspect-[3/4] bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                              ${result.type === 'newspaper' 
                                ? '<svg class="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"></path></svg>'
                                : '<svg class="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>'}
                            </div>
                          `
                        }
                      }}
                    />
                  </div>
                ) : (
                  <div className="aspect-[3/4] bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                    {result.type === 'newspaper' ? (
                      <Newspaper className="w-16 h-16 text-gray-400" />
                    ) : (
                      <BookOpen className="w-16 h-16 text-gray-400" />
                    )}
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-start gap-2 mb-2">
                    {result.type === 'newspaper' ? (
                      <Newspaper className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <BookOpen className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                    )}
                    <h3 className="font-semibold text-sm line-clamp-2 flex-1">{result.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-600 mb-2">
                    <Calendar className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">
                      {result.date
                        ? format(new Date(result.date), 'MMM dd, yyyy')
                        : result.month && result.year
                        ? format(new Date(result.year, result.month - 1), 'MMMM yyyy')
                        : 'N/A'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-700">
                      {result.language}
                    </span>
                    <span className="text-xs text-red-600 font-medium hover:underline">
                      {t.view} →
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
        <div className="text-center py-12 bg-white rounded-xl shadow-lg">
          <FileText className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-600 mb-2">{t.noResults}</p>
          <button
            onClick={clearSearch}
            className="text-red-600 hover:text-red-700 font-medium text-sm"
          >
            {t.clear}
          </button>
        </div>
      )}

      {/* Initial State */}
      {!hasSearched && !loading && (
        <div className="text-center py-12 bg-white rounded-xl shadow-lg">
          <Search className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-600">{t.startSearch}</p>
        </div>
      )}
    </div>
  )
}
