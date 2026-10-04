const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.samacharayogi.in'

export function GET() {
  const body = `# Samachara Yogi

> Telugu daily e-paper and monthly magazine, published online. Every issue is available to read page by page.

## Main sections
- [Daily e-paper](${baseUrl}/epaper): archive of daily Telugu newspaper issues
- [Monthly magazine](${baseUrl}/magazine): archive of monthly Telugu magazine issues
- [Search](${baseUrl}/search): search the archive
- [About](${baseUrl}/about): who we are
- [Contact](${baseUrl}/contact)

## Machine-readable
- [Sitemap](${baseUrl}/sitemap.xml)
- [News sitemap](${baseUrl}/sitemap-news.xml)
`
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
