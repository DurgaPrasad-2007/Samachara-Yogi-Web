import type { Metadata } from 'next'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Language as PrismaLanguage } from '@prisma/client'
import { Newspaper, Calendar, Globe, ArrowRight, Search, Eye } from 'lucide-react'
import { format } from 'date-fns'
import { withPrismaRetry } from '@/lib/prisma-helper'
import { getMaskedMediaUrl } from '@/lib/media-url'

export const metadata: Metadata = {
  title: 'Telugu E-paper - Read Daily Newspaper Online',
  description: 'Browse and read every daily Samachara Yogi Telugu e-paper issue online, page by page, free.',
  alternates: { canonical: '/epaper' },
}


// Force dynamic rendering for fresh data
export const dynamic = 'force-dynamic'
export const revalidate = 0

function toPrismaLanguage(lang: LanguageType): PrismaLanguage {
  return lang === LanguageType.TELUGU ? PrismaLanguage.TELUGU : PrismaLanguage.ENGLISH
}

async function getEpapers(lang: LanguageType) {
  try {
    const prismaLang = toPrismaLanguage(lang)
    
    // First try to fetch epapers in the selected language
    let epapers = await withPrismaRetry(() =>
      prisma.newspaperIssue.findMany({
      where: {
        status: 'PUBLISHED',
        language: prismaLang,
      },
      orderBy: { date: 'desc' },
      select: {
        id: true,
        title: true,
        date: true,
        language: true,
        status: true,
        pages: {
          take: 1,
          orderBy: { pageNumber: 'asc' },
          select: {
            thumbnailUrl: true,
            imageUrl: true,
          },
        },
      },
      take: 100,
    })
  )
    
    // If no epapers found in selected language, fallback to any available language
    if (epapers.length === 0) {
      epapers = await withPrismaRetry(() =>
        prisma.newspaperIssue.findMany({
          where: {
            status: 'PUBLISHED',
          },
          orderBy: { date: 'desc' },
          select: {
            id: true,
            title: true,
            date: true,
            language: true,
            status: true,
            pages: {
              take: 1,
              orderBy: { pageNumber: 'asc' },
              select: {
                thumbnailUrl: true,
                imageUrl: true,
              },
            },
          },
          take: 100,
        })
      )
    }
    
    return epapers
  } catch (error: any) {
    // Return empty array on any error
    console.error('Error in getEpapers:', error)
    return []
  }
}

const PAGE_SIZE = 16

export default async function EpapersPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }> | { page?: string }
}) {
  const lang = await getLanguage()
  const resolvedSearchParams = await Promise.resolve(searchParams ?? {})
  const currentPage = Math.max(1, parseInt(resolvedSearchParams.page || '1', 10) || 1)
  let epapers: any[] = []
  
  try {
    epapers = await getEpapers(lang)
  } catch (error: any) {
    // Log error but don't crash the page
    console.error('Failed to fetch epapers:', error)
    epapers = []
  }

  const translations = {
    TELUGU: {
      eyebrow: 'రోజువారీ ఆర్కైవ్',
      title: 'ఈ-పేపర్‌లు',
      subtitle: 'రోజువారీ ఈ-పేపర్‌లను బ్రౌజ్ చేయండి',
      noEpaper: 'ఇంకా ఈ-పేపర్‌లు అందుబాటులో లేవు.',
      latestBadge: 'తాజా సంచిక',
      readToday: 'నేటి సంచిక చదవండి',
      searchArchive: 'ఆర్కైవ్ శోధించండి',
      editionsLabel: 'సంచికలు',
      previous: 'మునుపటి',
      next: 'తరువాతి',
      pageLabel: 'పేజీ',
    },
    ENGLISH: {
      eyebrow: 'Daily Archive',
      title: 'E-papers',
      subtitle: 'Browse our daily newspaper editions',
      noEpaper: 'No e-papers available yet.',
      latestBadge: 'Latest Edition',
      readToday: 'Read Today’s Edition',
      searchArchive: 'Search Archive',
      editionsLabel: 'editions',
      previous: 'Previous',
      next: 'Next',
      pageLabel: 'Page',
    },
  }

  const t = translations[lang]
  const langClass = lang === LanguageType.TELUGU ? 'telugu' : ''
  const spotlight = currentPage === 1 && epapers.length > 0 ? epapers[0] : null
  const archivePool = currentPage === 1 ? epapers.slice(1) : epapers
  const totalPages = Math.max(1, Math.ceil(archivePool.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedEpapers = archivePool.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Editorial Archive Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 border-b border-warm-200 pb-6 animate-fade-in">
        <div>
          <span
            className={`block text-xs font-semibold uppercase tracking-[0.1em] font-sans mb-1.5 ${langClass}`}
            style={{ color: 'var(--accent-red)' }}
          >
            {t.eyebrow}
          </span>
          <div className="flex items-baseline gap-3 flex-wrap">
            <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-bold font-serif ${langClass}`} style={{ color: 'var(--heading)' }}>
              {t.title}
            </h1>
            {epapers.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-sans font-semibold bg-warm-100 text-warm-700 border border-warm-200">
                {epapers.length} {t.editionsLabel}
              </span>
            )}
          </div>
          <p className={`text-base sm:text-lg font-sans mt-2 ${langClass}`} style={{ color: 'var(--text-secondary)' }}>
            {t.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/e/today"
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white font-sans text-sm font-semibold transition-colors min-h-[44px] ${langClass}`}
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>{t.readToday}</span>
          </Link>
          <Link
            href="/search"
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-warm-100 text-warm-800 border border-warm-300 font-sans text-sm font-semibold transition-colors min-h-[44px] ${langClass}`}
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{t.searchArchive}</span>
          </Link>
        </div>
      </div>

      {epapers.length === 0 ? (
        <div className="text-center py-16 sm:py-20 card-warm animate-fade-in">
          <Newspaper className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-5 animate-float" style={{ color: 'var(--warm-400)' }} />
          <p className={`text-base sm:text-lg font-sans ${langClass}`} style={{ color: 'var(--warm-600)' }}>{t.noEpaper}</p>
        </div>
      ) : (
        <>
          {/* Latest Edition Spotlight */}
          {spotlight && (
            <section aria-label={t.latestBadge} className="bg-white border border-warm-200 rounded-2xl shadow-warm overflow-hidden">
              <div className="h-1 w-full bg-brand-red" aria-hidden="true" />
              <div className="flex flex-col md:flex-row gap-6 sm:gap-8 p-5 sm:p-6 items-center">
                <Link
                  href={`/epaper/${spotlight.id}`}
                  className="w-full md:w-56 lg:w-64 flex-shrink-0 aspect-[3/4] rounded-xl overflow-hidden border border-warm-200 bg-warm-100 block group"
                >
                  {spotlight.pages[0]?.thumbnailUrl || spotlight.pages[0]?.imageUrl ? (
                    <img
                      src={getMaskedMediaUrl(spotlight.pages[0].thumbnailUrl || spotlight.pages[0].imageUrl) || ''}
                      alt={spotlight.title}
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Newspaper className="w-12 h-12 text-warm-400" />
                    </div>
                  )}
                </Link>
                <div className="flex-1 min-w-0 space-y-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider bg-brand-red text-white">
                      {t.latestBadge}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-warm-600">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      {format(new Date(spotlight.date), 'MMMM dd, yyyy')}
                    </span>
                  </div>
                  <h2 className={`text-2xl sm:text-3xl font-bold font-serif ${langClass}`} style={{ color: 'var(--heading)' }}>
                    {spotlight.title}
                  </h2>
                  <div className="pt-1">
                    <Link
                      href={`/epaper/${spotlight.id}`}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white font-sans text-sm font-semibold transition-colors min-h-[44px] ${langClass}`}
                    >
                      <span>{t.readToday}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 4-Column Archive Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {paginatedEpapers.map((epaper, index) => (
              <Link
                key={epaper.id}
                href={`/epaper/${epaper.id}`}
                prefetch={true}
                className="bg-white border border-warm-200 rounded-xl shadow-sm hover:shadow-warm overflow-hidden transition-all duration-200 hover:-translate-y-0.5 group"
                style={{ animationDelay: `${index * 30}ms` }}
              >
                <div className="aspect-[3/4] overflow-hidden relative bg-warm-100">
                  {epaper.pages[0]?.thumbnailUrl || epaper.pages[0]?.imageUrl ? (
                    <img
                      src={getMaskedMediaUrl(epaper.pages[0].thumbnailUrl || epaper.pages[0].imageUrl) || ''}
                      alt={epaper.title}
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Newspaper className="w-12 h-12 text-warm-400" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold bg-warm-900/85 text-white inline-flex items-center gap-1">
                      <Globe className="w-2.5 h-2.5" aria-hidden="true" />
                      {epaper.language === 'TELUGU' ? 'తెలుగు' : 'EN'}
                    </span>
                  </div>
                </div>
                <div className="p-3.5">
                  <h3 className={`font-semibold text-sm mb-1.5 line-clamp-2 font-serif transition-colors duration-200 group-hover:text-brand-red ${langClass}`} style={{ color: 'var(--heading)' }}>
                    {epaper.title}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs font-sans" style={{ color: 'var(--text-secondary)' }}>
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{format(new Date(epaper.date), 'MMM dd, yyyy')}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav aria-label="Archive pagination" className="flex items-center justify-center gap-3 pt-4">
              {safePage > 1 ? (
                <Link
                  href={`/epaper?page=${safePage - 1}`}
                  className="px-4 py-2 rounded-xl border border-warm-300 bg-white hover:bg-warm-100 text-sm font-sans font-semibold text-warm-800 min-h-[44px] inline-flex items-center"
                >
                  {t.previous}
                </Link>
              ) : (
                <span className="px-4 py-2 rounded-xl border border-warm-200 bg-warm-50 text-sm font-sans font-medium text-warm-400 min-h-[44px] inline-flex items-center">
                  {t.previous}
                </span>
              )}
              <span className="text-sm font-sans font-medium text-warm-700 px-2">
                {t.pageLabel} {safePage} / {totalPages}
              </span>
              {safePage < totalPages ? (
                <Link
                  href={`/epaper?page=${safePage + 1}`}
                  className="px-4 py-2 rounded-xl border border-warm-300 bg-white hover:bg-warm-100 text-sm font-sans font-semibold text-warm-800 min-h-[44px] inline-flex items-center"
                >
                  {t.next}
                </Link>
              ) : (
                <span className="px-4 py-2 rounded-xl border border-warm-200 bg-warm-50 text-sm font-sans font-medium text-warm-400 min-h-[44px] inline-flex items-center">
                  {t.next}
                </span>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  )
}

