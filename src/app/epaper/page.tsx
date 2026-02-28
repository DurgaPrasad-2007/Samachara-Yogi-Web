import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Language as PrismaLanguage } from '@/generated/prisma/client'
import { Newspaper, Calendar, Globe } from 'lucide-react'
import { format } from 'date-fns'
import { withPrismaRetry } from '@/lib/prisma-helper'

// Force dynamic rendering for fresh data
export const dynamic = 'force-dynamic'
export const revalidate = 0

function toPrismaLanguage(lang: LanguageType): PrismaLanguage {
  return lang === LanguageType.TELUGU ? PrismaLanguage.TELUGU : PrismaLanguage.ENGLISH
}

async function getEpapers(lang: LanguageType) {
  try {
    const prismaLang = toPrismaLanguage(lang)
    
    // First try PUBLISHED with current language
    let published = await withPrismaRetry(() =>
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

  // If no PUBLISHED in current language, try any language PUBLISHED
  if (published.length === 0) {
    published = await withPrismaRetry(() =>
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

  // If we have PUBLISHED, return them
  if (published.length > 0) {
    return published
  }

  // Fallback to DRAFT (current language first, then any language)
  let drafts = await withPrismaRetry(() =>
    prisma.newspaperIssue.findMany({
      where: {
        status: 'DRAFT',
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

  // If no DRAFT in current language, try any language DRAFT
  if (drafts.length === 0) {
    drafts = await withPrismaRetry(() =>
      prisma.newspaperIssue.findMany({
        where: {
          status: 'DRAFT',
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

    return drafts
  } catch (error: any) {
    // Return empty array on any error
    console.error('Error in getEpapers:', error)
    return []
  }
}

export default async function EpapersPage() {
  const lang = await getLanguage()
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
      title: 'ఈ-పేపర్‌లు',
      subtitle: 'రోజువారీ ఈ-పేపర్‌లను బ్రౌజ్ చేయండి',
      noEpaper: 'ఇంకా ఈ-పేపర్‌లు అందుబాటులో లేవు.',
    },
    ENGLISH: {
      title: 'E-papers',
      subtitle: 'Browse our daily newspaper editions',
      noEpaper: 'No e-papers available yet.',
    },
  }

  const t = translations[lang]

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Header */}
      <div className="animate-fade-in">
        <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
          <span className="accent-underline">{t.title}</span>
        </h1>
        <p className={`text-base sm:text-lg font-sans animate-slide-up ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ animationDelay: '100ms', color: 'var(--warm-600)' }}>{t.subtitle}</p>
      </div>

      {epapers.length === 0 ? (
        <div className="text-center py-16 sm:py-20 card-warm animate-fade-in">
          <Newspaper className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-5 animate-float" style={{ color: 'var(--warm-400)' }} />
          <p className={`text-base sm:text-lg font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>{t.noEpaper}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
          {epapers.map((epaper, index) => (
            <Link
              key={epaper.id}
              href={`/epaper/${epaper.id}`}
              prefetch={true}
              className="card-warm overflow-hidden animate-scale-in group"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {/* Cover Image */}
              <div className="aspect-[3/4] overflow-hidden relative" style={{ background: 'var(--warm-100)' }}>
                {epaper.pages[0]?.thumbnailUrl ? (
                  <img
                    src={epaper.pages[0].thumbnailUrl}
                    alt={epaper.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Newspaper className="w-12 h-12 transition-transform duration-300 group-hover:scale-110" style={{ color: 'var(--warm-400)' }} />
                  </div>
                )}
                {/* Language Badge */}
                <div className="absolute top-2 right-2">
                  <span className="badge badge-red flex items-center gap-1 text-[10px] px-2 py-0.5">
                    <Globe className="w-2.5 h-2.5" />
                    {epaper.language === 'TELUGU' ? 'తెలుగు' : 'EN'}
                  </span>
                </div>
              </div>
              
              {/* Card Content */}
              <div className="p-3">
                <h3 className={`font-medium text-sm mb-1 line-clamp-2 font-sans transition-colors duration-300 group-hover:text-brand-red ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                  {epaper.title}
                </h3>
                <div className="flex items-center gap-1.5 text-xs font-sans" style={{ color: 'var(--warm-500)' }}>
                  <Calendar className="w-3 h-3 transition-transform duration-300 group-hover:scale-110" />
                  <span>{format(new Date(epaper.date), 'MMM dd, yyyy')}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

