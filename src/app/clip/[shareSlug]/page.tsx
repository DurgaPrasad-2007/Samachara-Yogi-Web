import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { DynamicClipViewer } from '@/components/reader/DynamicClipViewer'

interface ClipPageProps {
  params: Promise<{ shareSlug: string }>
}

export async function generateMetadata({ params }: ClipPageProps): Promise<Metadata> {
  const { shareSlug } = await params

  const section = await prisma.croppedSection.findUnique({
    where: { shareSlug },
    select: {
      label: true,
      page: {
        select: {
          issue: {
            select: {
              title: true,
              date: true,
            },
          },
          magazineIssue: {
            select: {
              title: true,
            },
          },
        },
      },
    },
  })

  if (!section) {
    return {
      title: 'Clip not found',
    }
  }

  const title = section.label || 'Article Clip'
  const publicationTitle = section.page.issue?.title || section.page.magazineIssue?.title || 'Unknown Publication'
  const description = `${title} from ${publicationTitle}`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
    },
  }
}

export default async function ClipPage({ params }: ClipPageProps) {
  const { shareSlug } = await params

  const section = await prisma.croppedSection.findUnique({
    where: { shareSlug },
    select: {
      id: true,
      x: true,
      y: true,
      width: true,
      height: true,
      label: true,
      shareSlug: true,
      imageUrl: true,
      createdAt: true,
      page: {
        select: {
          id: true,
          pageNumber: true,
          imageUrl: true,
          pdfUrl: true,
          issue: {
            select: {
              id: true,
              title: true,
              date: true,
            },
          },
          magazineIssue: {
            select: {
              id: true,
              title: true,
              month: true,
              year: true,
            },
          },
        },
      },
    },
  })

  if (!section) {
    notFound()
  }

  const isMagazine = !!section.page.magazineIssue
  const publication = isMagazine ? section.page.magazineIssue : section.page.issue

  if (!publication) {
    notFound()
  }

  const publicationTitle = publication.title
  const dateLabel = isMagazine 
    ? `${(publication as any).month} ${(publication as any).year}`
    : new Date((publication as any).date).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })

  const fullPublicationUrl = isMagazine
    ? `/magazine/${publication.id}`
    : `/epaper/${publication.id}`

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'
  const finalShareUrl = `${baseUrl}/clip/${shareSlug}`

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-between">
      <div>
        {/* Header Banner */}
        <div className="bg-white border-b shadow-sm">
          <div className="max-w-4xl mx-auto px-4 py-4 sm:py-5 flex items-center justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-800">{publicationTitle}</h1>
              <p className="text-gray-500 text-xs sm:text-sm mt-0.5">{dateLabel}</p>
            </div>
            <a
              href="/"
              className="text-xs font-semibold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100/70 px-3.5 py-2 rounded-xl transition"
            >
              Go to Home
            </a>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="bg-white rounded-2xl shadow-md border overflow-hidden">
            {/* Header info */}
            <div className="p-6 border-b bg-gray-50/50">
              <span className="text-[10px] font-bold tracking-wider text-red-600 uppercase">
                {isMagazine ? 'Magazine clipping' : 'E-paper clipping'}
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-gray-800 mt-1">
                {section.label || 'Article Clip'}
              </h2>
              <p className="text-gray-500 text-xs sm:text-sm mt-1">
                From page {section.page.pageNumber} of the publication
              </p>
            </div>

            {/* Dynamic Interactive Clip Viewer */}
            <div className="bg-gray-100 p-4 sm:p-8 flex justify-center items-center w-full min-h-[300px]">
              <DynamicClipViewer
                pageImageUrl={section.page.imageUrl}
                rect={{
                  x: section.x,
                  y: section.y,
                  width: section.width,
                  height: section.height,
                }}
                label={section.label}
                croppedImageUrl={section.imageUrl}
              />
            </div>

            {/* Metadata Table */}
            <div className="p-6 border-t bg-gray-50/50">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Clip Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div className="border-b sm:border-none pb-2 sm:pb-0">
                  <p className="text-xs text-gray-400 font-medium">Source Publication</p>
                  <p className="font-semibold text-gray-700 mt-0.5">{publicationTitle}</p>
                </div>
                <div className="border-b sm:border-none pb-2 sm:pb-0">
                  <p className="text-xs text-gray-400 font-medium">Publication Date</p>
                  <p className="font-semibold text-gray-700 mt-0.5">{dateLabel}</p>
                </div>
                <div className="border-b sm:border-none pb-2 sm:pb-0">
                  <p className="text-xs text-gray-400 font-medium">Page Number</p>
                  <p className="font-semibold text-gray-700 mt-0.5">Page {section.page.pageNumber}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 font-medium">Unique Share Link</p>
                  <p className="font-mono text-xs text-blue-600 break-all select-all font-medium mt-0.5">
                    {finalShareUrl}
                  </p>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="p-6 border-t flex flex-col sm:flex-row gap-3 bg-white">
              <a
                href={fullPublicationUrl}
                className="flex-1 px-5 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-center font-semibold transition text-sm shadow-sm"
              >
                Read Full Publication
              </a>
              <a
                href={isMagazine ? '/magazine' : '/epaper'}
                className="px-5 py-3 border hover:bg-gray-50 text-gray-700 rounded-xl text-center font-semibold transition text-sm"
              >
                Browse Other Issues
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
