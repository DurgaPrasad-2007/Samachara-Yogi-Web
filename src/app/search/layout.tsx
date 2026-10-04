import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Search Telugu E-paper & Magazine Archive',
  description: 'Search the Samachara Yogi Telugu e-paper and magazine archive.',
  alternates: { canonical: '/search' },
}

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return children
}
