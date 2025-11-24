import Link from 'next/link'
import { getTodaysNewspaper, getThisMonthsMagazine, getRecentNewspapers } from '@/lib/queries'
import { Language as LanguageType } from '@/types/language'
import { Language as PrismaLanguage } from '@prisma/client'
import { getLanguage } from '@/lib/get-language'
import { Calendar, BookOpen, Download, Eye, Search, TrendingUp } from 'lucide-react'
import { format } from 'date-fns'
import { getImageWithFallback } from '@/lib/image-utils'
import { prisma } from '@/lib/prisma'
import { SafeImage } from '@/components/SafeImage'
import { logger } from '@/lib/logger'

function toPrismaLanguage(lang: LanguageType): PrismaLanguage {
  return lang === LanguageType.TELUGU ? PrismaLanguage.TELUGU : PrismaLanguage.ENGLISH
}

// Force dynamic rendering to ensure fresh data from database
export const dynamic = 'force-dynamic'
export const revalidate = 0 // No caching - always fetch fresh data

export default async function HomePage() {
  const lang = await getLanguage()
  const prismaLang = toPrismaLanguage(lang)
  
  // Fetch fresh data from database (no caching for dynamic content)
  let todaysEpaper = null
  let monthlyMagazine = null
  let recentIssues: any[] = []
  
  try {
    // Use Promise.allSettled to handle individual failures gracefully
    const results = await Promise.allSettled([
      getTodaysNewspaper(prismaLang),
      getThisMonthsMagazine(prismaLang),
      getRecentNewspapers(5, prismaLang),
    ])
    
    if (results[0].status === 'fulfilled' && results[0].value) {
      todaysEpaper = results[0].value
    } else if (results[0].status === 'rejected') {
      // Failed to fetch today's newspaper
    } else {
      // Check if there are any newspapers in the database at all
      try {
        const allNewspapers = await prisma.newspaperIssue.count()
        // No newspaper found for today
      } catch (err: any) {
        // No newspaper found for today
      }
    }
    
    if (results[1].status === 'fulfilled' && results[1].value) {
      monthlyMagazine = results[1].value
      // Log if showing DRAFT content (for debugging)
      if (monthlyMagazine.status === 'DRAFT') {
        logger.warn('Showing DRAFT magazine on homepage - should be PUBLISHED', {
          id: monthlyMagazine.id,
          title: monthlyMagazine.title,
        })
      }
    } else if (results[1].status === 'rejected') {
      logger.error('Failed to fetch monthly magazine', { 
        error: results[1].reason,
        language: prismaLang 
      })
    } else {
      // No magazine found for this month
    }
    
    if (results[2].status === 'fulfilled' && Array.isArray(results[2].value)) {
      recentIssues = results[2].value || []
      // Fetched recent issues
    } else if (results[2].status === 'rejected') {
      // Failed to fetch recent issues
    }
  } catch (error: any) {
    // Database connection error on homepage
    // Continue with empty data - page will still render
  }
  
  // Translations based on language
  const translations = {
    TELUGU: {
      title: 'సమాచార యోగి',
      subtitle: 'Your trusted source for Telugu news and magazines',
      todaysEpaper: 'నేటి ఈ-పేపర్',
      todaysEpaperSub: "Today's E-paper",
      monthlyMagazine: 'ఈ నెల మాగజైన్',
      monthlyMagazineSub: "This Month's Magazine",
      search: 'శోధించు',
      searchDesc: 'Search for historical issues by date, language, or type',
      searchIssues: 'Search Issues',
      recentIssues: 'ఇటీవలి సంచికలు',
      popularSections: 'జనాదరణ పొందిన విభాగాలు',
      noEpaper: 'No e-paper available for today',
      noMagazine: 'No magazine available for this month',
      view: 'View',
      download: 'Download',
    },
    ENGLISH: {
      title: 'Samachara Yogi',
      subtitle: 'Your trusted source for Telugu news and magazines',
      todaysEpaper: "Today's E-paper",
      todaysEpaperSub: "Today's E-paper",
      monthlyMagazine: "This Month's Magazine",
      monthlyMagazineSub: "This Month's Magazine",
      search: 'Search',
      searchDesc: 'Search for historical issues by date, language, or type',
      searchIssues: 'Search Issues',
      recentIssues: 'Recent Issues',
      popularSections: 'Popular Sections',
      noEpaper: 'No e-paper available for today',
      noMagazine: 'No magazine available for this month',
      view: 'View',
      download: 'Download',
    },
  }
  
  const t = translations[lang]

  // Generate Organization structured data for SEO
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'
  
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Samachara Yogi',
    alternateName: 'సమాచార యోగి',
    url: baseUrl,
    logo: `${baseUrl}/Samachara Yogi Logo copy.png`,
    description: 'Your trusted source for Telugu news and magazines. Read today\'s Telugu e-paper and monthly magazines online.',
    foundingDate: '2024',
    sameAs: [
      // Add social media profiles here when available
      // 'https://www.facebook.com/samacharayogi',
      // 'https://twitter.com/samacharayogi',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      availableLanguage: ['Telugu', 'English'],
    },
    areaServed: {
      '@type': 'Country',
      name: 'India',
    },
    publishingPrinciples: `${baseUrl}/about`,
  }

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Samachara Yogi',
    url: baseUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${baseUrl}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
    inLanguage: ['te', 'en'],
  }

  return (
    <>
      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      
      <div className="space-y-10 sm:space-y-16 px-4 sm:px-6 lg:px-8 py-8 sm:py-16">
        {/* Hero Section */}
        <section className="text-center py-12 sm:py-16 lg:py-20 animate-fade-in">
        <h1 className={`text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold mb-6 text-red-600 leading-tight ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {t.title}
        </h1>
        <p className="text-xl sm:text-2xl lg:text-3xl text-gray-600 mb-8 sm:mb-12 max-w-3xl mx-auto leading-relaxed animate-slide-up" style={{ animationDelay: '100ms' }}>
          {t.subtitle}
        </p>
      </section>

      {/* Today's E-paper & Monthly Magazine Cards */}
      <section className="grid md:grid-cols-2 gap-6 sm:gap-8 lg:gap-10">
        {/* Today's E-paper Card */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-all duration-500 hover:-translate-y-1 animate-slide-up border border-gray-100 group" style={{ animationDelay: '200ms' }}>
          <div className="bg-gradient-to-br from-red-600 to-red-700 p-6 sm:p-8 text-white shadow-2xl relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-black/10 to-transparent"></div>
            <div className="relative z-10">
              <div className="flex items-center gap-3 sm:gap-4 mb-3">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <Calendar className="w-6 h-6 sm:w-8 sm:h-8" />
                </div>
                <h2 className={`text-2xl sm:text-3xl lg:text-4xl font-bold text-white ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
                  {t.todaysEpaper}
                </h2>
              </div>
              <p className="text-base sm:text-lg text-white/90">{t.todaysEpaperSub}</p>
            </div>
          </div>
          <div className="p-6 sm:p-8">
            {todaysEpaper ? (
              <>
                <div className="mb-4">
                  <h3 className="text-lg sm:text-xl font-semibold mb-2">{todaysEpaper.title}</h3>
                  <p className="text-sm sm:text-base text-gray-600">
                    {format(new Date(todaysEpaper.date), 'MMMM dd, yyyy')}
                  </p>
                </div>
                {todaysEpaper.pages?.[0] && (
                  <div className="mb-4 rounded-lg overflow-hidden bg-gray-50 border border-gray-200 shadow-inner">
                    <SafeImage
                      src={getImageWithFallback(
                        todaysEpaper.pages[0].imageUrl,
                        todaysEpaper.pages[0].thumbnailUrl
                      )}
                      alt="E-paper preview"
                      className="w-full h-auto min-h-[200px] sm:min-h-[280px] object-contain"
                      loading="lazy"
                    />
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <Link
                    href={`/epaper/${todaysEpaper.id}`}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg hover:from-red-700 hover:to-red-800 transition-all duration-300 hover:scale-105 hover:shadow-lg touch-manipulation min-h-[44px] font-medium"
                  >
                    <Eye className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 group-hover:scale-110" />
                    <span className="text-sm sm:text-base">{t.view}</span>
                  </Link>
                  <button className="flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 border-2 border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-all duration-300 hover:scale-105 hover:shadow-md touch-manipulation min-h-[44px] font-medium">
                    <Download className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 hover:scale-110" />
                    <span className="text-sm sm:text-base">{t.download}</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center py-6 sm:py-8 text-gray-500">
                <BookOpen className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm sm:text-base">{t.noEpaper}</p>
              </div>
            )}
          </div>
        </div>

        {/* Monthly Magazine Card */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-all duration-500 hover:-translate-y-1 animate-slide-up border border-gray-100 group" style={{ animationDelay: '300ms' }}>
          <div className="bg-gradient-to-br from-orange-600 to-orange-700 p-6 sm:p-8 text-white shadow-2xl relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-black/10 to-transparent"></div>
            <div className="relative z-10">
              <div className="flex items-center gap-3 sm:gap-4 mb-3">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                  <BookOpen className="w-6 h-6 sm:w-8 sm:h-8" />
                </div>
                <h2 className={`text-2xl sm:text-3xl lg:text-4xl font-bold text-white ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
                  {t.monthlyMagazine}
                </h2>
              </div>
              <p className="text-base sm:text-lg text-white/90">{t.monthlyMagazineSub}</p>
            </div>
          </div>
          <div className="p-6 sm:p-8">
            {monthlyMagazine ? (
              <>
                <div className="mb-4">
                  <h3 className="text-lg sm:text-xl font-semibold mb-2">{monthlyMagazine.title}</h3>
                  <p className="text-sm sm:text-base text-gray-600">
                    {format(new Date(monthlyMagazine.year, monthlyMagazine.month - 1), 'MMMM yyyy')}
                  </p>
                </div>
                {(monthlyMagazine.featuredImage || monthlyMagazine.pages?.[0]) && (
                  <div className="mb-4 rounded-lg overflow-hidden bg-gray-50 border border-gray-200 shadow-inner">
                    <SafeImage
                      src={getImageWithFallback(
                        monthlyMagazine.featuredImage || monthlyMagazine.pages?.[0]?.imageUrl,
                        monthlyMagazine.pages?.[0]?.thumbnailUrl
                      )}
                      alt="Magazine cover"
                      className="w-full h-auto min-h-[200px] sm:min-h-[280px] object-contain"
                      loading="lazy"
                    />
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <Link
                    href={`/magazine/${monthlyMagazine.id}`}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-300 hover:scale-105 hover:shadow-lg touch-manipulation min-h-[44px] font-medium"
                  >
                    <Eye className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 group-hover:scale-110" />
                    <span className="text-sm sm:text-base">{t.view}</span>
                  </Link>
                  <button className="flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 border-2 border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-all duration-300 hover:scale-105 hover:shadow-md touch-manipulation min-h-[44px] font-medium">
                    <Download className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 hover:scale-110" />
                    <span className="text-sm sm:text-base">{t.download}</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center py-6 sm:py-8 text-gray-500">
                <BookOpen className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm sm:text-base">{t.noMagazine}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Search Section */}
      <section className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 lg:p-10 hover-lift transition-all duration-500 animate-slide-up border border-gray-100" style={{ animationDelay: '400ms' }}>
        <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="p-3 bg-red-600 rounded-xl">
            <Search className="w-6 h-6 sm:w-8 sm:h-8 text-white transition-transform duration-300" />
          </div>
          <h2 className={`text-2xl sm:text-3xl lg:text-4xl font-bold text-red-600 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
            {t.search}
          </h2>
        </div>
        <p className="text-lg sm:text-xl text-gray-600 mb-6 sm:mb-8 leading-relaxed">{t.searchDesc}</p>
        <Link
          href="/search"
          className="inline-flex items-center gap-3 px-6 sm:px-8 py-3 sm:py-4 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all duration-300 hover:scale-105 hover:shadow-xl touch-manipulation min-h-[48px] text-base sm:text-lg font-semibold"
        >
          <Search className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 group-hover:scale-110" />
          <span className="text-sm sm:text-base">{t.searchIssues}</span>
        </Link>
      </section>

      {/* Recent Issues */}
      {recentIssues && recentIssues.length > 0 && (
        <section className="animate-slide-up" style={{ animationDelay: '500ms' }}>
          <div className="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
            <div className="p-2 bg-red-600 rounded-lg">
              <TrendingUp className="w-6 h-6 sm:w-8 sm:h-8 text-white transition-transform duration-300" />
            </div>
            <h2 className={`text-2xl sm:text-3xl lg:text-4xl font-bold text-red-600 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
              {t.recentIssues}
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
            {recentIssues.map((issue, index) => (
              <Link
                key={issue.id}
                href={`/epaper/${issue.id}`}
                className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-500 hover-lift animate-scale-in border border-gray-100"
                style={{ animationDelay: `${600 + index * 50}ms` }}
              >
                {issue.pages?.[0] && (
                  <div className="aspect-[3/4] overflow-hidden bg-gray-50 border-b border-gray-200">
                    <SafeImage
                      src={getImageWithFallback(
                        issue.pages[0].imageUrl,
                        issue.pages[0].thumbnailUrl
                      )}
                      alt={issue.title}
                      className="w-full h-full object-contain"
                      loading="lazy"
                    />
                  </div>
                )}
                <div className="p-2 sm:p-3">
                  <h3 className="font-semibold text-xs sm:text-sm mb-1 line-clamp-2">{issue.title}</h3>
                  <p className="text-xs text-gray-500">
                    {format(new Date(issue.date), 'MMM dd, yyyy')}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

        {/* Popular Sections */}
        <section className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
        <h2 className={`text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-800 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {t.popularSections}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {['Politics', 'Local', 'Entertainment', 'Sports'].map(section => (
            <div
              key={section}
              className="p-3 sm:p-4 border border-gray-200 rounded-lg hover:border-red-500 transition-colors cursor-pointer touch-manipulation min-h-[80px] sm:min-h-[100px] flex flex-col justify-center"
            >
              <h3 className="font-semibold mb-1 sm:mb-2 text-sm sm:text-base">{section}</h3>
              <p className="text-xs sm:text-sm text-gray-600">Popular articles</p>
            </div>
          ))}
        </div>
        </section>
      </div>
    </>
  )
}
