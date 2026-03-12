import { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { SafeImage } from '@/components/SafeImage'
import { Footer } from '@/components/Footer'

/* eslint-disable @next/next/no-img-element */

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
  const description = `${title} from ${section.page.issue?.title || 'Unknown Publication'}`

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
        },
      },
    },
  })

  if (!section) {
    notFound()
  }

  if (!section.page.issue) {
    notFound()
  }

  const issue = section.page.issue

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold">{issue.title}</h1>
          <p className="text-gray-600 text-sm">
            {new Date(issue.date).toLocaleDateString('en-IN', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {/* Clip Title */}
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold">{section.label || 'Article Clip'}</h2>
            <p className="text-gray-600 text-sm mt-1">
              From {issue.title} • Page {section.page.pageNumber}
            </p>
          </div>

          {/* Clip Image */}
          <div className="bg-gray-100 p-6 flex justify-center">
            {section.imageUrl ? (
              <img
                src={section.imageUrl}
                alt={section.label || 'Shared clip'}
                className="max-h-96 rounded border"
              />
            ) : (
              <div className="w-full bg-gray-200 rounded flex items-center justify-center p-8 text-center">
                <div>
                  <p className="text-gray-500 mb-4">Full page image not available</p>
                  <a
                    href={`/epaper/${issue.id}`}
                    className="inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    View Full Newspaper
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Metadata */}
          <div className="p-6 border-t bg-gray-50">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-600">Publication</p>
                <p className="font-medium">{issue.title}</p>
              </div>
              <div>
                <p className="text-gray-600">Date</p>
                <p className="font-medium">{new Date(issue.date).toLocaleDateString('en-IN')}</p>
              </div>
              {/* Section dimensions */}
              <div>
                <p className="text-gray-600">Region</p>
                <p className="font-medium">N/A</p>
              </div>
              <div>
                <p className="text-gray-600">Share Link</p>
                <p className="font-medium text-blue-600 break-all text-xs">
                  {typeof window !== 'undefined' && `${window.location.origin}/clip/${shareSlug}`}
                </p>
              </div>
            </div>
          </div>

          {/* Action */}
          <div className="p-6 flex gap-3">
            <a
              href={`/epaper/${issue.id}`}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-center font-medium transition"
            >
              View Full Publication
            </a>
            <button
              onClick={() => window.history.back()}
              className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-100 transition"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  )
}
