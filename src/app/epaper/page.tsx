import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Language as PrismaLanguage } from '@prisma/client'
import { Newspaper, Calendar } from 'lucide-react'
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
      subtitle: 'Browse daily e-papers',
      noEpaper: 'No e-papers available yet.',
    },
    ENGLISH: {
      title: 'E-papers',
      subtitle: 'Browse daily e-papers',
      noEpaper: 'No e-papers available yet.',
    },
  }

  const t = translations[lang]

  return (
    <div className="space-y-8 sm:space-y-12">
      <div className="animate-fade-in">
        <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-4 text-red-600 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {t.title}
        </h1>
        <p className="text-xl sm:text-2xl text-gray-600 animate-slide-up leading-relaxed" style={{ animationDelay: '100ms' }}>{t.subtitle}</p>
      </div>

      {epapers.length === 0 ? (
        <div className="text-center py-16 sm:py-20 bg-white rounded-2xl shadow-xl animate-fade-in border border-gray-100">
          <Newspaper className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-6 text-gray-400 animate-float" />
          <p className="text-lg sm:text-xl text-gray-600">{t.noEpaper}</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-5 sm:gap-6">
          {epapers.map((epaper, index) => (
            <Link
              key={epaper.id}
              href={`/epaper/${epaper.id}`}
              className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-500 hover-lift animate-scale-in group border border-gray-100"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {epaper.pages[0]?.thumbnailUrl ? (
                <div className="aspect-[3/4] overflow-hidden">
                  <img
                    src={epaper.pages[0].thumbnailUrl}
                    alt={epaper.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    loading="lazy"
                  />
                </div>
              ) : (
                <div className="aspect-[3/4] bg-gray-200 flex items-center justify-center">
                  <Newspaper className="w-16 h-16 text-gray-400 transition-transform duration-300 group-hover:scale-110" />
                </div>
              )}
              <div className="p-3">
                <h3 className="font-semibold text-sm mb-1 line-clamp-2 group-hover:text-red-600 transition-colors duration-300">{epaper.title}</h3>
                <div className="flex items-center gap-2 text-xs text-gray-600">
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

