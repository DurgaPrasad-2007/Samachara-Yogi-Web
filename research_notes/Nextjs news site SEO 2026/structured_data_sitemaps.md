# Structured Data, Sitemaps and Crawl Control for a Telugu + English E-paper Site (Next.js 14 App Router), as of Nov 2026

## Which schema.org types does Google support and recommend, with which properties, and what has been deprecated?

### Takeaway
Use `NewsArticle` for clipped articles, `Organization` (the most specific subtype, here `NewsMediaOrganization`) on the home or about page, and `BreadcrumbList` on issue and page views. Google's Article markup has no required properties. `Periodical`/`PublicationIssue` and `WebSite` (other than for site names) do not produce any Google rich result. Deprecations from 2024 to 2026 include the sitelinks search box, breadcrumbs in mobile results, FAQ rich results, and seven niche types.

### Cited Findings
- Article markup has **no required properties**. The recommended ones are `author` (with `name` and `url`), `datePublished`, `dateModified`, `headline` and `image`. The type must be `Article`, `NewsArticle` or `BlogPosting`. — [Google: Article structured data](https://developers.google.com/search/docs/appearance/structured-data/article)
- Article images should represent the article, not a logo. They must be crawlable and indexable, and Google wants several high-resolution images (at least 50K pixels, width × height) in 16x9, 4x3 and 1x1 ratios. — [Google: Article](https://developers.google.com/search/docs/appearance/structured-data/article)
- Authors: one `author` entry per author, `Person` or `Organization`, with a `url` or `sameAs`, and only the name in `author.name`. Dates are ISO 8601 with a timezone; without one, Google uses Googlebot's timezone. — [Google: Article](https://developers.google.com/search/docs/appearance/structured-data/article)
- Organization markup has no required properties. Recommended: `name`, `alternateName`, `url`, `logo`, `sameAs`, `address`, `contactPoint`, and others. The logo must be at least 112x112px, crawlable, and look right on white. Put the markup on the home or about page, not on every page, and use "the most specific schema.org subtype". The page does not mention `NewsMediaOrganization` by name. — [Google: Organization](https://developers.google.com/search/docs/appearance/structured-data/organization)
- Google's current search gallery lists Article, Breadcrumb, Image metadata, Organization, Speakable, Subscription and paywalled content, and Video, among others. `Periodical`/`PublicationIssue` are not on the list. — [Google: Search gallery](https://developers.google.com/search/docs/appearance/structured-data/search-gallery)
- Paywall markup requires `isAccessibleForFree: false`. `hasPart` is recommended: a `WebPageElement` with `isAccessibleForFree` and a `.class`-only `cssSelector`. — [Google: Paywalled content](https://developers.google.com/search/docs/appearance/structured-data/paywalled-content)
- **DEPRECATED: Sitelinks search box** (the `WebSite` + `SearchAction` markup). Retired from Nov 21, 2024 and its docs were removed. Leaving the markup in place does no harm. — [SEJ](https://searchenginejournal.com/google-removes-sitelinks-search-box-documentation/533973); [Koozai](https://www.koozai.com/blog/search-marketing/farewell-to-the-google-sitelinks-search-box-what-you-need-to-know/amp/)
- **DEPRECATED (display only): Breadcrumbs in mobile results.** Announced Jan 23, 2025; mobile results show only the domain. Desktop still shows breadcrumbs, and the BreadcrumbList feature is still listed in the gallery. — [Search Engine Land](https://searchengineland.com/google-no-longer-shows-breadcrumbs-in-mobile-search-results-snippets-451079); [SEJ](https://www.searchenginejournal.com/google-drops-breadcrumbs-from-mobile-search-results/538091/)
- **DEPRECATED (June 12, 2025):** Book Actions, Course Info, ClaimReview, Estimated Salary, Learning Video, Special Announcement and Vehicle Listing. They were removed from Search Console and the Rich Results Test from about Sept 2025, and Google says rankings are not affected. — [Google Search Central blog, 2025-06-12](https://developers.google.com/search/blog/2025/06/simplifying-search-results)
- **DEPRECATED: FAQ rich results** stopped appearing around May 7, 2026. The FAQPage markup is still valid for understanding the page. Search Console and Rich Results Test support were scheduled to be removed in June 2026, and API support in Aug 2026. — secondary sources: [Search Engine Land](https://searchengineland.com/google-to-no-longer-support-faq-rich-results-476957), [TechWyse](https://www.techwyse.com/news/ai-search/google-faq-rich-results-deprecated-2026). HowTo rich results were already deprecated in 2023 (same sources).

### Inferences
- **Clipped article page:** `NewsArticle` with `headline`, `datePublished`, `dateModified`, `image` (the clip image, ideally in 3 ratios), `author`, `publisher` (pointing to the org by `@id`), `inLanguage` ("te" or "en"), and `isPartOf` pointing to the issue.
- **Issue and page views:** no Google rich result exists for these. `PublicationIssue` (with `issueNumber`, `datePublished`, `isPartOf: Periodical`/`Newspaper`) can still be added for semantics and for other engines, at no cost. Pair it with `BreadcrumbList` (Home > Newspaper > Date > Page N) and an `ImageObject` for each page.
- **WebSite markup:** keep a `WebSite` with `name`/`alternateName` on the home page for site names. Do not add a `SearchAction`.
- In Next.js 14, render JSON-LD as `<script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(data)}} />` inside the server component page. This is the pattern Next.js documents; it was not re-fetched here. Escape `<` in the JSON to prevent XSS.

### Gaps
- I did not fetch Google's own FAQ deprecation page; the dates come from secondary sources.
- I found no Google statement on how `NewsMediaOrganization`-specific properties (`masthead`, `ethicsPolicy`, and so on) are used.
- I did not fetch the Google "site names" doc to confirm the current WebSite requirements.

## Google News sitemaps, regular and image sitemaps, and generating them in Next.js 14

### Takeaway
A news sitemap may only list articles first published in the last 2 days, with at most 1,000 `<news:news>` entries. Next.js 14's `MetadataRoute.Sitemap` type has no news or image fields, so news and image sitemaps need a route handler that returns raw XML. Google ignores `priority` and `changefreq` and uses `lastmod` only when it is accurate.

### Cited Findings
- **News sitemap rules:**
  - Include only articles "created in the last two days"; drop older URLs or their `<news:news>` blocks. An empty news sitemap may trigger a warning but does no harm.
  - At most 1,000 `<news:news>` per sitemap, and one per `<url>`.
  - Required tags: `<news:publication>` (containing `<news:name>`, which must match the name on news.google.com without anything in parentheses, and `<news:language>`, an ISO 639 2- or 3-letter code), `<news:publication_date>` (original first publish time in W3C format), and `<news:title>` (no author, publication name or date in it).
  - [Google: News sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap)
- **General sitemaps:** limited to 50MB uncompressed or 50,000 URLs, with a sitemap index for more. `lastmod` is used only if "consistently and verifiably accurate". `priority` and `changefreq` are ignored. Submit through Search Console, the API, a `Sitemap:` line in robots.txt, or WebSub. — [Google: Build a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- **Image sitemaps:** only `<image:image>` and `<image:loc>` are used, with up to 1,000 images per `<url>`. **DEPRECATED (2022):** `image:caption`, `image:title`, `image:geo_location` and `image:license`. Images may sit on another domain (such as a CDN), but that host must be verified in Search Console and its robots.txt must not block the images. — [Google: Image sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps)
- **Next.js 14 `app/sitemap.ts`:**
  - Returns `MetadataRoute.Sitemap`, which in the v14 docs has only `url`, `lastModified`, `changeFrequency` and `priority`.
  - Split sitemaps by nesting `sitemap.ts` in route segments or with `generateSitemaps()`. Production output lives at `/.../sitemap/[id].xml`.
  - [Next.js 14 sitemap docs](https://nextjs.org/docs/14/app/api-reference/file-conventions/metadata/sitemap)

### Inferences
- Recommended layout:
  - `app/sitemap.ts` for static pages, the issue archive and issue landing pages.
  - `app/news-sitemap.xml/route.ts`, a GET handler that queries clips and articles where `publishedAt > now - 48h` (`LIMIT 1000`), builds XML with `xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"`, returns `Content-Type: application/xml`, and sets `export const revalidate = 300` or so.
  - `app/image-sitemap.xml/route.ts` for page images. Use public R2/CDN URLs, verify the media domain in Search Console, and keep its robots.txt open to images.
  - List every sitemap in `app/robots.ts` under `sitemap: [...]`.
- `<news:language>`: use `te` for Telugu and `en` for English, matching each article's language. If the Telugu and English editions appear as separate publications in Google News, `<news:name>` must match each one exactly.
- Page-image viewers (one URL per issue page) belong in the regular or image sitemap, not the news sitemap, which is for articles.
- Use the article's original publish time for `lastmod`, plus real edits. Do not set it to `new Date()` on every request.

### Gaps
- The v14 docs show no `images`, `videos` or `alternates` fields on the Sitemap type. These were added in a later Next.js version (exact version not verified), so assume they are unavailable in 14 and use a route handler instead.
- I did not confirm whether Google News inclusion still needs Publisher Center steps in 2026.

## robots.txt, noindex for admin pages, and paginated page-image viewers

### Takeaway
Do not block admin pages in robots.txt if you also rely on noindex; block them or noindex them, and authenticate them either way. Give each viewer page its own crawlable URL and its own self-canonical, linked with plain `<a href>`. rel=next/prev no longer does anything for Google.

### Cited Findings
- A noindexed page "must not be blocked by a robots.txt file", or Googlebot never sees the rule. `X-Robots-Tag: noindex` works for non-HTML files such as PDFs and images. Google ignores noindex placed in robots.txt. — [Google: Block indexing](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
- Google no longer uses `rel="next"`/`rel="prev"`. Each paginated page needs a unique URL (`?page=n` or a path, never `#`) and its own canonical, not the first page's. Use noindex or robots.txt only for sorted or filtered variants. — [Google: Pagination](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading)

### Inferences
- `app/robots.ts`: `rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/admin/'] }], sitemap: [...]`. Because admin is behind JWT auth, blocking it in robots.txt is enough. If you want admin URLs removed from the index for certain, drop `/admin/` from robots.txt and instead add `export const metadata = { robots: { index: false, follow: false } }` in `app/admin/layout.tsx`, or send an `X-Robots-Tag` header from middleware.
- `/api/media/*`: if images are served through this proxy, which the project memory says it does for ORB/CORS, a robots.txt `Disallow: /api/` blocks Google Images from fetching them. Allow `/api/media/`, or point image sitemaps and `og:image` at the CDN URLs.
- Viewer pages: use `/newspaper/[date]/page/[n]`, each self-canonical, with server-rendered prev/next `<a>` links and the image in a real `<img>`, not a CSS background.
- Set `alternates.languages` (hreflang) only if the Telugu and English editions are translations of each other. Separate editions with different content should not cross-reference.

### Gaps
- None material.

## Making image-only e-paper pages indexable: alt text, OCR or text alternatives, thin-content risk

### Takeaway
Google's docs never say it OCRs text inside images for web ranking. Image-only pages are effectively thin content, so ship real HTML text (OCR'd or editor-written headlines and summaries) beside the images.

### Cited Findings
- Alt text is "the most important attribute" for image metadata. Google combines it with computer vision and the surrounding page text, captions and titles. Images in CSS `background-image` are not indexed; use `<img>` or `<picture>`. Descriptive filenames give only "very light clues". — [Google: Image SEO](https://developers.google.com/search/docs/appearance/google-images)
- The image SEO doc does not say Google reads text inside images for indexing. It points to alt text, captions and nearby text instead. — [Google: Image SEO](https://developers.google.com/search/docs/appearance/google-images)

### Inferences
- For each page view, server-render:
  - an H1 such as "Samachara Yogi – 4 Nov 2026 – Page 3"
  - a list of the article headlines on that page, each linking to its clip page
  - an alt text of about 1 sentence
  - optionally the OCR text, in an expandable section that is visible to users, not hidden
- Telugu OCR exists (for example Tesseract `tel` and Google Cloud Vision), but expect errors. Have editors correct headlines at minimum.
- Clipped articles with real text are the main indexable unit; give them `NewsArticle` markup and put them in the news sitemap.
- Pages without text (ads, full-page photos): consider `noindex, follow` so they do not dilute site quality. This is a judgement call; Google has no specific rule for e-papers.

### Gaps
- I found no official Google guidance specific to e-paper or replica editions, or on OCR use in ranking.
- I did not fetch Google's helpful-content and thin-content docs in this pass.
