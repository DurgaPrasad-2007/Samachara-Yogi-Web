import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Language as PrismaLanguage } from '@prisma/client'
import { BookOpen, Calendar } from 'lucide-react'
import { format } from 'date-fns'
import { withPrismaRetry } from '@/lib/prisma-helper'

// Force dynamic rendering for fresh data
export const dynamic = 'force-dynamic'
export const revalidate = 0

function toPrismaLanguage(lang: LanguageType): PrismaLanguage {
  return lang === LanguageType.TELUGU ? PrismaLanguage.TELUGU : PrismaLanguage.ENGLISH
}

async function getMagazines(lang: LanguageType) {
  try {
    const prismaLang = toPrismaLanguage(lang)
    
    // First try PUBLISHED with current language
    let published = await withPrismaRetry(() =>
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

  // If no PUBLISHED in current language, try any language PUBLISHED
  if (published.length === 0) {
    published = await withPrismaRetry(() =>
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

  // If we have PUBLISHED, return them
  if (published.length > 0) {
    return published
  }

  // Fallback to DRAFT (current language first, then any language)
  let drafts = await withPrismaRetry(() =>
    prisma.magazineIssue.findMany({
      where: {
        status: 'DRAFT',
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

  // If no DRAFT in current language, try any language DRAFT
  if (drafts.length === 0) {
    drafts = await withPrismaRetry(() =>
      prisma.magazineIssue.findMany({
        where: {
          status: 'DRAFT',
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

    return drafts
  } catch (error: any) {
    // Return empty array on any error
    console.error('Error in getMagazines:', error)
    return []
  }
}

export default async function MagazinesPage() {
  const lang = await getLanguage()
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
      title: 'మాగజైన్‌లు',
      subtitle: 'Browse monthly magazines',
      noMagazine: 'No magazines available yet.',
      issue: 'Issue',
    },
    ENGLISH: {
      title: 'Magazines',
      subtitle: 'Browse monthly magazines',
      noMagazine: 'No magazines available yet.',
      issue: 'Issue',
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

      {magazines.length === 0 ? (
        <div className="text-center py-16 sm:py-20 bg-white rounded-2xl shadow-xl animate-fade-in border border-gray-100">
          <BookOpen className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-6 text-gray-400 animate-float" />
          <p className="text-lg sm:text-xl text-gray-600">{t.noMagazine}</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
          {magazines.map((magazine, index) => (
            <Link
              key={magazine.id}
              href={`/magazine/${magazine.id}`}
              className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-all duration-500 hover-lift animate-scale-in group border border-gray-100"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {magazine.featuredImage ? (
                <div className="aspect-[3/4] overflow-hidden">
                  <img
                    src={magazine.featuredImage}
                    alt={magazine.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    loading="lazy"
                  />
                </div>
              ) : magazine.pages[0]?.thumbnailUrl ? (
                <div className="aspect-[3/4] overflow-hidden">
                  <img
                    src={magazine.pages[0].thumbnailUrl}
                    alt={magazine.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    loading="lazy"
                  />
                </div>
              ) : (
                <div className="aspect-[3/4] bg-gray-200 flex items-center justify-center">
                  <BookOpen className="w-16 h-16 text-gray-400 transition-transform duration-300 group-hover:scale-110" />
                </div>
              )}
              <div className="p-4">
                <h3 className="font-semibold mb-2 line-clamp-2 group-hover:text-red-600 transition-colors duration-300">{magazine.title}</h3>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
                  <span>
                    {format(new Date(magazine.year, magazine.month - 1), 'MMMM yyyy')}
                  </span>
                </div>
                {magazine.issueNumber && (
                  <p className="text-xs text-gray-500 mt-1">
                    {t.issue} {magazine.issueNumber}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

