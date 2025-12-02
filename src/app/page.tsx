import Link from 'next/link'
import { getTodaysNewspaper, getThisMonthsMagazine, getRecentNewspapers } from '@/lib/queries'
import { Language as LanguageType } from '@/types/language'
import { Language as PrismaLanguage } from '@prisma/client'
import { getLanguage } from '@/lib/get-language'
import { Calendar, BookOpen, Download, Eye, Search, TrendingUp, Info, Users, Target, ArrowRight } from 'lucide-react'
import { format } from 'date-fns'
import { getImageWithFallback } from '@/lib/image-utils'
import { prisma } from '@/lib/prisma'
import { SafeImage } from '@/components/SafeImage'
import { logger } from '@/lib/logger'
import { TextAd } from '@/components/TextAd'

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
      aboutUs: 'మా గురించి',
      aboutUsSubtitle: 'తెలుగు సమాచారం యొక్క విశ్వసనీయ మూలం',
      aboutUsDesc: 'మేము తెలుగు ప్రజలకు అత్యుత్తమమైన ఈ-పేపర్ మరియు మాగజైన్ కంటెంట్‌ను అందిస్తాము. మా లక్ష్యం, విలువలు మరియు సంస్థ గురించి తెలుసుకోండి.',
      learnMore: 'మరింత తెలుసుకోండి',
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
      aboutUs: 'About Us',
      aboutUsSubtitle: 'Your trusted source for Telugu news and information',
      aboutUsDesc: 'We provide the best e-paper and magazine content to Telugu people. Learn about our mission, values, and organization.',
      learnMore: 'Learn More',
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
      
      <div className="space-y-12 sm:space-y-16 lg:space-y-20">
        {/* Modern Compact Hero Section */}
        <section className="relative text-center py-8 sm:py-12 lg:py-16 animate-fade-in -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 rounded-b-3xl overflow-hidden" style={{ 
          background: 'radial-gradient(ellipse at top left, rgba(196, 30, 58, 0.08) 0%, transparent 50%), radial-gradient(ellipse at bottom right, rgba(217, 119, 6, 0.12) 0%, transparent 50%), linear-gradient(135deg, #ffffff 0%, #fef9f3 30%, #fff8f0 60%, #fef3e7 100%)'
        }}>
          {/* Animated gradient background */}
          <div className="absolute inset-0 animate-gradient opacity-50" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-orange) 50%, var(--accent-red) 100%)', backgroundSize: '200% 200%' }} />
          
          {/* Floating particles effect */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-2 h-2 rounded-full animate-float" style={{ background: 'var(--accent-red)', opacity: 0.3, animationDelay: '0s', animationDuration: '3s' }} />
            <div className="absolute top-1/3 right-1/4 w-1.5 h-1.5 rounded-full animate-float" style={{ background: 'var(--accent-orange)', opacity: 0.4, animationDelay: '1s', animationDuration: '4s' }} />
            <div className="absolute bottom-1/4 left-1/3 w-2.5 h-2.5 rounded-full animate-float" style={{ background: 'var(--accent-red)', opacity: 0.25, animationDelay: '2s', animationDuration: '3.5s' }} />
            <div className="absolute top-1/2 right-1/3 w-1 h-1 rounded-full animate-float" style={{ background: 'var(--accent-orange)', opacity: 0.35, animationDelay: '0.5s', animationDuration: '4.5s' }} />
          </div>

          {/* Glassmorphism overlay - reduced opacity for better text visibility */}
          <div className="absolute inset-0" style={{ background: 'rgba(255, 255, 255, 0.2)', backdropFilter: 'blur(15px)', WebkitBackdropFilter: 'blur(15px)' }} />
          
          {/* Optimized decorative gradient pattern */}
          <div className="decorative-gradient opacity-15" />
          
          <div className="relative z-10">
            {/* Animated title with enhanced effects */}
            <h1 className={`text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold mb-4 leading-tight font-serif animate-bounce-in-gradient ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ 
              background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-orange) 50%, var(--accent-red) 100%)', 
              WebkitBackgroundClip: 'text', 
              WebkitTextFillColor: 'transparent', 
              backgroundClip: 'text',
              filter: 'drop-shadow(0 2px 8px rgba(196, 30, 58, 0.4)) drop-shadow(0 4px 12px rgba(217, 119, 6, 0.3))',
              textShadow: '0 0 20px rgba(196, 30, 58, 0.3)'
            }}>
              {t.title}
            </h1>
            
            {/* Animated subtitle with slide-up and fade */}
            <p className="text-base sm:text-lg lg:text-xl max-w-xl mx-auto leading-relaxed animate-slide-up-fade font-sans font-semibold" style={{ 
              animationDelay: '200ms', 
              color: 'var(--warm-900)',
              textShadow: '0 2px 4px rgba(255, 255, 255, 0.9), 0 1px 2px rgba(0, 0, 0, 0.1)'
            }}>
              {t.subtitle}
            </p>
            
            {/* Decorative accent line */}
            <div className="mt-4 mx-auto w-20 h-1 rounded-full animate-scale-in" style={{ 
              background: 'linear-gradient(90deg, var(--accent-red), var(--accent-orange))',
              animationDelay: '400ms'
            }} />
          </div>
        </section>

      {/* Text Ad - Top */}
      <div className="animate-slide-up" style={{ animationDelay: '100ms' }}>
        <TextAd />
      </div>

      {/* Today's E-paper & Monthly Magazine Cards */}
      <section className="grid md:grid-cols-2 gap-6 lg:gap-8">
        {/* Today's E-paper Card */}
        <div className="card-warm overflow-hidden animate-slide-up group self-start" style={{ animationDelay: '200ms' }}>
          {/* Card Header */}
          <div className="p-3 sm:p-4 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
            <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }} />
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(8px)' }}>
                  <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <div>
                  <h2 className={`text-lg sm:text-xl font-bold text-white font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
                    {t.todaysEpaper}
                  </h2>
                  <p className="text-xs text-white/80 font-sans">{t.todaysEpaperSub}</p>
                </div>
              </div>
              <span className="badge text-white text-xs px-2 py-1" style={{ background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(8px)' }}>
                {lang === LanguageType.TELUGU ? 'నేడు' : 'Today'}
              </span>
            </div>
          </div>
          {/* Card Content */}
          <div className="p-3 sm:p-4">
            {todaysEpaper ? (
              <>
                <div className="mb-3">
                  <h3 className="text-base font-semibold mb-1 font-serif" style={{ color: 'var(--heading)' }}>{todaysEpaper.title}</h3>
                  <p className="text-xs font-sans" style={{ color: 'var(--warm-500)' }}>
                    {format(new Date(todaysEpaper.date), 'MMMM dd, yyyy')}
                  </p>
                </div>
                {todaysEpaper.pages?.[0] && (
                  <div className="mb-4 rounded-xl overflow-hidden aspect-[4/5] relative" style={{ background: 'var(--warm-100)', border: '1px solid var(--warm-200)' }}>
                    <SafeImage
                      src={getImageWithFallback(
                        todaysEpaper.pages[0].imageUrl,
                        todaysEpaper.pages[0].thumbnailUrl
                      )}
                      alt="E-paper preview"
                      className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-2">
                  <Link
                    href={`/epaper/${todaysEpaper.id}`}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-white rounded-xl transition-all duration-300 hover:scale-[1.02] hover:shadow-warm-lg touch-manipulation min-h-[44px] font-sans font-medium text-sm"
                    style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}
                  >
                    <Eye className="w-4 h-4" />
                    <span>{t.view}</span>
                  </Link>
                  <button className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-300 hover:scale-[1.02] touch-manipulation min-h-[44px] font-sans font-medium text-sm" style={{ border: '1px solid var(--warm-300)', color: 'var(--warm-700)' }}>
                    <Download className="w-4 h-4" />
                    <span>{t.download}</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center py-8" style={{ color: 'var(--warm-500)' }}>
                <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="font-sans text-sm">{t.noEpaper}</p>
              </div>
            )}
          </div>
        </div>

        {/* Monthly Magazine Card */}
        <div className="card-warm overflow-hidden animate-slide-up group self-start" style={{ animationDelay: '300ms' }}>
          {/* Card Header */}
          <div className="p-3 sm:p-4 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, var(--accent-orange) 0%, #b45309 100%)' }}>
            <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }} />
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(8px)' }}>
                  <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <div>
                  <h2 className={`text-lg sm:text-xl font-bold text-white font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
                    {t.monthlyMagazine}
                  </h2>
                  <p className="text-xs text-white/80 font-sans">{t.monthlyMagazineSub}</p>
                </div>
              </div>
              <span className="badge text-white text-xs px-2 py-1" style={{ background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(8px)' }}>
                {lang === LanguageType.TELUGU ? 'ఈ నెల' : 'This Month'}
              </span>
            </div>
          </div>
          {/* Card Content */}
          <div className="p-3 sm:p-4">
            {monthlyMagazine ? (
              <>
                <div className="mb-3">
                  <h3 className="text-base font-semibold mb-1 font-serif" style={{ color: 'var(--heading)' }}>{monthlyMagazine.title}</h3>
                  <p className="text-xs font-sans" style={{ color: 'var(--warm-500)' }}>
                    {format(new Date(monthlyMagazine.year, monthlyMagazine.month - 1), 'MMMM yyyy')}
                  </p>
                </div>
                {(monthlyMagazine.featuredImage || monthlyMagazine.pages?.[0]) && (
                  <div className="mb-4 rounded-xl overflow-hidden aspect-[4/5] relative" style={{ background: 'var(--warm-100)', border: '1px solid var(--warm-200)' }}>
                    <SafeImage
                      src={getImageWithFallback(
                        monthlyMagazine.featuredImage || monthlyMagazine.pages?.[0]?.imageUrl,
                        monthlyMagazine.pages?.[0]?.thumbnailUrl
                      )}
                      alt="Magazine cover"
                      className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-2">
                  <Link
                    href={`/magazine/${monthlyMagazine.id}`}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-white rounded-xl transition-all duration-300 hover:scale-[1.02] hover:shadow-warm-lg touch-manipulation min-h-[44px] font-sans font-medium text-sm"
                    style={{ background: 'linear-gradient(135deg, var(--accent-orange) 0%, #b45309 100%)' }}
                  >
                    <Eye className="w-4 h-4" />
                    <span>{t.view}</span>
                  </Link>
                  <button className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-300 hover:scale-[1.02] touch-manipulation min-h-[44px] font-sans font-medium text-sm" style={{ border: '1px solid var(--warm-300)', color: 'var(--warm-700)' }}>
                    <Download className="w-4 h-4" />
                    <span>{t.download}</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center py-8" style={{ color: 'var(--warm-500)' }}>
                <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="font-sans text-sm">{t.noMagazine}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Text Ad - Middle */}
      <div className="animate-slide-up" style={{ animationDelay: '350ms' }}>
        <TextAd />
      </div>

      {/* Search Section */}
      <section className="card-warm p-6 sm:p-8 lg:p-10 animate-slide-up" style={{ animationDelay: '400ms' }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl flex-shrink-0" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
              <Search className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className={`text-xl sm:text-2xl font-bold mb-2 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                {t.search}
              </h2>
              <p className="text-sm sm:text-base font-sans readable-width" style={{ color: 'var(--warm-600)' }}>{t.searchDesc}</p>
            </div>
          </div>
          <Link
            href="/search"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-white rounded-xl transition-all duration-300 hover:scale-[1.02] hover:shadow-warm-lg touch-manipulation min-h-[48px] font-sans font-medium whitespace-nowrap"
            style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}
          >
            <Search className="w-4 h-4" />
            <span>{t.searchIssues}</span>
          </Link>
        </div>
      </section>

      {/* Recent Issues */}
      {recentIssues && recentIssues.length > 0 && (
        <section className="animate-slide-up" style={{ animationDelay: '500ms' }}>
          <div className="flex items-center gap-3 mb-6">
            <h2 className={`text-xl sm:text-2xl font-bold font-serif accent-underline ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.recentIssues}
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {recentIssues.map((issue, index) => (
              <Link
                key={issue.id}
                href={`/epaper/${issue.id}`}
                prefetch={true}
                className="card-warm overflow-hidden animate-scale-in group"
                style={{ animationDelay: `${600 + index * 50}ms` }}
              >
                {issue.pages?.[0] && (
                  <div className="aspect-[3/4] overflow-hidden" style={{ background: 'var(--warm-100)' }}>
                    <SafeImage
                      src={getImageWithFallback(
                        issue.pages[0].imageUrl,
                        issue.pages[0].thumbnailUrl
                      )}
                      alt={issue.title}
                      className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                )}
                <div className="p-3">
                  <h3 className="font-medium text-sm mb-1 line-clamp-2 font-sans group-hover:text-brand-red transition-colors" style={{ color: 'var(--heading)' }}>{issue.title}</h3>
                  <p className="text-xs font-sans" style={{ color: 'var(--warm-500)' }}>
                    {format(new Date(issue.date), 'MMM dd, yyyy')}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

        {/* Text Ad - Bottom */}
        <div className="animate-slide-up" style={{ animationDelay: '600ms' }}>
          <TextAd />
        </div>

        {/* Popular Sections */}
        <section className="card-warm p-5 sm:p-6">
          <h2 className={`text-lg sm:text-xl font-bold mb-5 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
            {t.popularSections}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {['Politics', 'Local', 'Entertainment', 'Sports'].map((section, index) => (
              <div
                key={section}
                className="p-4 rounded-xl transition-all duration-300 cursor-pointer touch-manipulation min-h-[80px] flex flex-col justify-center group popular-section-card"
                style={{ 
                  background: 'var(--warm-50)', 
                  border: '1px solid var(--warm-200)'
                }}
              >
                <h3 className="font-medium mb-1 text-sm font-sans group-hover:text-brand-red transition-colors" style={{ color: 'var(--heading)' }}>{section}</h3>
                <p className="text-xs font-sans" style={{ color: 'var(--warm-500)' }}>Popular articles</p>
              </div>
            ))}
          </div>
        </section>

        {/* About Us Teaser Section */}
        <section className="card-warm p-6 sm:p-8 lg:p-10 animate-fade-in" style={{ background: 'linear-gradient(135deg, var(--warm-100) 0%, var(--surface) 50%, var(--accent-orange-light) 100%)' }}>
          <div className="grid md:grid-cols-2 gap-6 lg:gap-8 items-center">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
                  <Info className="w-6 h-6 text-white" />
                </div>
                <h2 className={`text-2xl sm:text-3xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                  {t.aboutUs}
                </h2>
              </div>
              <p className="text-lg font-sans mb-3" style={{ color: 'var(--warm-700)' }}>
                {t.aboutUsSubtitle}
              </p>
              <p className="text-sm font-sans leading-relaxed mb-6" style={{ color: 'var(--warm-600)' }}>
                {t.aboutUsDesc}
              </p>
              <Link
                href="/about"
                prefetch={true}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 hover:shadow-lg touch-manipulation min-h-[48px]"
                style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)', color: 'white' }}
              >
                <span>{t.learnMore}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="card-warm p-4 text-center">
                <Target className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--accent-red)' }} />
                <h3 className={`text-sm font-semibold mb-1 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                  {lang === LanguageType.TELUGU ? 'మా లక్ష్యం' : 'Our Mission'}
                </h3>
                <p className="text-xs font-sans" style={{ color: 'var(--warm-600)' }}>
                  {lang === LanguageType.TELUGU ? 'అత్యుత్తమ కంటెంట్' : 'Best Content'}
                </p>
              </div>
              <div className="card-warm p-4 text-center">
                <Users className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--accent-orange)' }} />
                <h3 className={`text-sm font-semibold mb-1 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                  {lang === LanguageType.TELUGU ? 'మా సమాజం' : 'Our Community'}
                </h3>
                <p className="text-xs font-sans" style={{ color: 'var(--warm-600)' }}>
                  {lang === LanguageType.TELUGU ? 'వేలమంది పాఠకులు' : 'Thousands of Readers'}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
