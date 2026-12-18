import type { Metadata } from 'next'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Language as PrismaLanguage } from '@prisma/client'
import { BookOpen, Calendar, Globe, ArrowRight, Search, Eye } from 'lucide-react'
import { format } from 'date-fns'
import { withPrismaRetry } from '@/lib/prisma-helper'
import { getMaskedMediaUrl } from '@/lib/media-url'

export const metadata: Metadata = {
  title: 'Telugu Magazine - Monthly Issues Online',
  description: 'Read Samachara Yogi monthly Telugu magazine issues online, with every past edition archived.',
  alternates: { canonical: '/magazine' },
}


// Force dynamic rendering for fresh data
export const dynamic = 'force-dynamic'
export const revalidate = 0

function toPrismaLanguage(lang: LanguageType): PrismaLanguage {
  return lang === LanguageType.TELUGU ? PrismaLanguage.TELUGU : PrismaLanguage.ENGLISH
}

async function getMagazines(lang: LanguageType) {
  try {
    const prismaLang = toPrismaLanguage(lang)

    // First try to fetch magazines in the selected language
    let magazines = await withPrismaRetry(() =>
      prisma.magazineIssue.findMany({
        where: {
          status: 'PUBLISHED',
          language: prismaLang,
        },
        orderBy: [
          { year: 'desc' },
          { month: 'desc' },
        ],
        select: {
          id: true,
          title: true,
          month: true,
          year: true,
          issueNumber: true,
          featuredImage: true,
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

    // If no magazines found in selected language, fallback to any available language
    if (magazines.length === 0) {
      magazines = await withPrismaRetry(() =>
        prisma.magazineIssue.findMany({
          where: {
            status: 'PUBLISHED',
          },
          orderBy: [
            { year: 'desc' },
            { month: 'desc' },
          ],
          select: {
            id: true,
            title: true,
            month: true,
            year: true,
            issueNumber: true,
            featuredImage: true,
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

    return magazines
  } catch (error: any) {
    // Return empty array on any error
    console.error('Error in getMagazines:', error)
    return []
  }
}

const PAGE_SIZE = 12

export default async function MagazinesPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }> | { page?: string }
}) {
  const lang = await getLanguage()
  const resolvedSearchParams = await Promise.resolve(searchParams ?? {})
  const currentPage = Math.max(1, parseInt(resolvedSearchParams.page || '1', 10) || 1)
  let magazines: any[] = []

  try {
    magazines = await getMagazines(lang)
  } catch (error: any) {
    // Log error but don't crash the page
    console.error('Failed to fetch magazines:', error)
    magazines = []
  }

  const translations = {
    TELUGU: {
      eyebrow: 'నెలవారీ జర్నల్',
      title: 'మాగజైన్‌లు',
      subtitle: 'నెలవారీ మాగజైన్‌లను బ్రౌజ్ చేయండి',
      noMagazine: 'ఇంకా మాగజైన్‌లు అందుబాటులో లేవు.',
      issue: 'సంచిక',
      latestBadge: 'తాజా సంచిక',
      readLatest: 'తాజా మాగజైన్ చదవండి',
      readIssue: 'సంచిక చదవండి',
      searchArchive: 'ఆర్కైవ్ శోధించండి',
      editionsLabel: 'సంచికలు',
      previous: 'మునుపటి',
      next: 'తరువాతి',
      pageLabel: 'పేజీ',
    },
    ENGLISH: {
      eyebrow: 'Monthly Journal',
      title: 'Magazines',
      subtitle: 'Browse our collection of monthly magazines',
      noMagazine: 'No magazines available yet.',
      issue: 'Issue',
      latestBadge: 'Latest Issue',
      readLatest: 'Read Latest Issue',
      readIssue: 'Read Magazine',
      searchArchive: 'Search Archive',
      editionsLabel: 'issues',
      previous: 'Previous',
      next: 'Next',
      pageLabel: 'Page',
    },
  }

  const t = translations[lang]
  const langClass = lang === LanguageType.TELUGU ? 'telugu' : ''
  const spotlight = currentPage === 1 && magazines.length > 0 ? magazines[0] : null
  const archivePool = currentPage === 1 ? magazines.slice(1) : magazines
  const totalPages = Math.max(1, Math.ceil(archivePool.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedMagazines = archivePool.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const getCoverSrc = (mag: any) =>
    mag.featuredImage
      ? getMaskedMediaUrl(mag.featuredImage) || ''
      : mag.pages[0]?.thumbnailUrl
      ? getMaskedMediaUrl(mag.pages[0].thumbnailUrl) || ''
      : ''

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Editorial Header */}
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
            {magazines.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-sans font-semibold bg-warm-100 text-warm-700 border border-warm-200">
                {magazines.length} {t.editionsLabel}
              </span>
            )}
          </div>
          <p className={`text-base sm:text-lg font-sans mt-2 ${langClass}`} style={{ color: 'var(--text-secondary)' }}>
            {t.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {magazines.length > 0 && (
            <Link
              href={`/magazine/${magazines[0].id}`}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-warm-900 hover:bg-warm-800 text-white font-sans text-sm font-semibold transition-colors min-h-[44px] ${langClass}`}
            >
              <Eye className="w-4 h-4" aria-hidden="true" />
              <span>{t.readLatest}</span>
            </Link>
          )}
          <Link
            href="/search"
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-warm-100 text-warm-800 border border-warm-300 font-sans text-sm font-semibold transition-colors min-h-[44px] ${langClass}`}
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{t.searchArchive}</span>
          </Link>
        </div>
      </div>

      {magazines.length === 0 ? (
        <div className="text-center py-16 sm:py-20 card-warm animate-fade-in">
          <BookOpen className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-5 animate-float" style={{ color: 'var(--warm-400)' }} />
          <p className={`text-base sm:text-lg font-sans ${langClass}`} style={{ color: 'var(--warm-600)' }}>{t.noMagazine}</p>
        </div>
      ) : (
        <>
          {/* Latest Issue Spotlight (Natural Aspect Ratio, Zero Cropping) */}
          {spotlight && (
            <section aria-label={t.latestBadge} className="bg-white border border-warm-200 rounded-2xl shadow-warm overflow-hidden">
              <div className="h-1 w-full bg-warm-900" aria-hidden="true" />
              <div className="flex flex-col md:flex-row gap-6 sm:gap-8 p-5 sm:p-6 items-center">
                <Link
                  href={`/magazine/${spotlight.id}`}
                  className="w-full md:w-80 lg:w-96 flex-shrink-0 rounded-xl overflow-hidden border border-warm-200 bg-warm-50 block group"
                >
                  {getCoverSrc(spotlight) ? (
                    <img
                      src={getCoverSrc(spotlight)}
                      alt={spotlight.title}
                      className="w-full h-auto object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="aspect-[4/3] w-full flex items-center justify-center">
                      <BookOpen className="w-12 h-12 text-warm-400" />
                    </div>
                  )}
                </Link>
                <div className="flex-1 min-w-0 space-y-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider bg-warm-900 text-white">
                      {t.latestBadge}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-warm-600">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      {format(new Date(spotlight.year, spotlight.month - 1), 'MMMM yyyy')}
                    </span>
                    {spotlight.issueNumber && (
                      <span className="text-xs font-sans font-medium text-warm-500">
                        {t.issue} {spotlight.issueNumber}
                      </span>
                    )}
                  </div>
                  <h2 className={`text-2xl sm:text-3xl font-bold font-serif ${langClass}`} style={{ color: 'var(--heading)' }}>
                    {spotlight.title}
                  </h2>
                  <div className="pt-1">
                    <Link
                      href={`/magazine/${spotlight.id}`}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-warm-900 hover:bg-warm-800 text-white font-sans text-sm font-semibold transition-colors min-h-[44px] ${langClass}`}
                    >
                      <span>{t.readIssue}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 3-Column Natural-Aspect Magazine Grid (Zero Side Cropping) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
            {paginatedMagazines.map((magazine) => {
              const coverSrc = getCoverSrc(magazine)
              return (
                <Link
                  key={magazine.id}
                  href={`/magazine/${magazine.id}`}
                  className="bg-white border border-warm-200 rounded-xl shadow-sm hover:shadow-warm overflow-hidden transition-all duration-200 hover:-translate-y-0.5 group"
                >
                  <div className="overflow-hidden relative bg-warm-50 border-b border-warm-100">
                    {coverSrc ? (
                      <img
                        src={coverSrc}
                        alt={magazine.title}
                        className="w-full h-auto object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                        loading="lazy"
                      />
                    ) : (
                      <div className="aspect-[4/3] w-full flex items-center justify-center">
                        <BookOpen className="w-12 h-12 text-warm-400" />
                      </div>
                    )}
                    <div className="absolute top-2.5 right-2.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold bg-warm-900/85 text-white inline-flex items-center gap-1">
                        <Globe className="w-2.5 h-2.5" aria-hidden="true" />
                        {magazine.language === 'TELUGU' ? 'తెలుగు' : 'EN'}
                      </span>
                    </div>
                  </div>

                  <div className="p-4">
                    <h3 className={`font-semibold text-base mb-1.5 line-clamp-2 font-serif transition-colors duration-200 group-hover:text-brand-red ${langClass}`} style={{ color: 'var(--heading)' }}>
                      {magazine.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs font-sans" style={{ color: 'var(--text-secondary)' }}>
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{format(new Date(magazine.year, magazine.month - 1), 'MMMM yyyy')}</span>
                      {magazine.issueNumber && (
                        <>
                          <span>•</span>
                          <span>{t.issue} {magazine.issueNumber}</span>
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav aria-label="Magazine archive pagination" className="flex items-center justify-center gap-3 pt-4">
              {safePage > 1 ? (
                <Link
                  href={`/magazine?page=${safePage - 1}`}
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
                  href={`/magazine?page=${safePage + 1}`}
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

