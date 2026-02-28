import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Language as PrismaLanguage } from '@/generated/prisma/client'
import { BookOpen, Calendar, Globe } from 'lucide-react'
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
      subtitle: 'నెలవారీ మాగజైన్‌లను బ్రౌజ్ చేయండి',
      noMagazine: 'ఇంకా మాగజైన్‌లు అందుబాటులో లేవు.',
      issue: 'సంచిక',
    },
    ENGLISH: {
      title: 'Magazines',
      subtitle: 'Browse our collection of monthly magazines',
      noMagazine: 'No magazines available yet.',
      issue: 'Issue',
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

      {magazines.length === 0 ? (
        <div className="text-center py-16 sm:py-20 card-warm animate-fade-in">
          <BookOpen className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-5 animate-float" style={{ color: 'var(--warm-400)' }} />
          <p className={`text-base sm:text-lg font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>{t.noMagazine}</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
          {magazines.map((magazine, index) => (
            <Link
              key={magazine.id}
              href={`/magazine/${magazine.id}`}
              className="card-warm overflow-hidden animate-scale-in group"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {/* Cover Image */}
              <div className="aspect-[3/4] overflow-hidden relative" style={{ background: 'var(--warm-100)' }}>
                {magazine.featuredImage ? (
                  <img
                    src={magazine.featuredImage}
                    alt={magazine.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : magazine.pages[0]?.thumbnailUrl ? (
                  <img
                    src={magazine.pages[0].thumbnailUrl}
                    alt={magazine.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BookOpen className="w-14 h-14 transition-transform duration-300 group-hover:scale-110" style={{ color: 'var(--warm-400)' }} />
                  </div>
                )}
                {/* Language Badge */}
                <div className="absolute top-3 right-3">
                  <span className="badge badge-orange flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    {magazine.language === 'TELUGU' ? 'తెలుగు' : 'EN'}
                  </span>
                </div>
              </div>
              
              {/* Card Content */}
              <div className="p-4">
                <h3 className={`font-semibold mb-2 line-clamp-2 font-serif transition-colors duration-300 group-hover:text-brand-red ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                  {magazine.title}
                </h3>
                <div className="flex items-center gap-2 text-sm font-sans" style={{ color: 'var(--warm-500)' }}>
                  <Calendar className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
                  <span>
                    {format(new Date(magazine.year, magazine.month - 1), 'MMMM yyyy')}
                  </span>
                </div>
                {magazine.issueNumber && (
                  <p className={`text-xs mt-1.5 font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-400)' }}>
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

