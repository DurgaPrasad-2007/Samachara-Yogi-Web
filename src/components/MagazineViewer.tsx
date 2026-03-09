'use client'

import { PaperViewer } from './PaperViewer'

interface Page {
  id: string
  pageNumber: number
  imageUrl: string
  thumbnailUrl: string | null
  pdfUrl: string | null
}

interface Issue {
  id: string
  title: string
  date: Date
}

export function MagazineViewer({ issue, pages }: { issue: Issue; pages: Page[] }) {
  return <PaperViewer issue={issue} pages={pages} type="magazine" />
}
