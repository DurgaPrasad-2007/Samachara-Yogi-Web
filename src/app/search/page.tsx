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
  date?: string
  month?: number
  year?: number
  type: 'newspaper' | 'magazine'
  thumbnailUrl?: string
  language: string
}

export default function SearchPage() {
  const { language: currentLanguage } = useLanguage()
  const [searchTerm, setSearchTerm] = useState('')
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
      if (searchTerm.trim()) params.append('q', searchTerm.trim())
      if (dateFrom) params.append('dateFrom', dateFrom)
      if (dateTo) params.append('dateTo', dateTo)
      if (language) params.append('language', language)
      if (type) params.append('type', type)
      params.append('page', '1')
      params.append('limit', '50')

      const res = await fetch(`/api/search?${params.toString()}`)
      
      if (!res.ok) {
        throw new Error('Search failed. Please try again.')
      }

      const data = await res.json()
      setResults(data.results || [])
    } catch (error: any) {
      setError(error.message || 'An error occurred while searching')
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  const clearSearch = () => {
    setSearchTerm('')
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
      subtitle: 'Search for historical issues by title, date, language, or type',
      searchTerm: 'శోధన పదం',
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
      subtitle: 'Search for historical issues by title, date, language, or type',
      searchTerm: 'Search Term',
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
        <h1 className={`text-3xl sm:text-4xl font-bold mb-2 text-gray-900 ${currentLanguage === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {t.title}
        </h1>
        <p className="text-gray-600">{t.subtitle}</p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="bg-white rounded-xl shadow-lg p-4 sm:p-6 space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Search Term */}
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-sm font-medium mb-2">{t.searchTerm}</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent bg-white"
                placeholder={currentLanguage === LanguageType.TELUGU ? 'శీర్షిక ద్వారా శోధించు...' : 'Search by title...'}
              />
            </div>
          </div>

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
          {(hasSearched || searchTerm || dateFrom || dateTo || language || type) && (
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
                    <Calendar className="w-3 h-3" />
                    <span>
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
            {t.clear} {t.searchTerm.toLowerCase()}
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
