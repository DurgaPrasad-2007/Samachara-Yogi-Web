# On-page Metadata, i18n, Core Web Vitals and Google Discover for a Next.js 14 bilingual (Telugu + English) e-paper site (2026)

## Next.js 14 Metadata API best practices

### Takeaway
Set `metadataBase` once in the root layout. Use `title.template`, and use `generateMetadata` per issue/page to output a canonical, `alternates.languages`, Open Graph (`type: 'article'` with publishedTime) and Twitter `summary_large_image`. Put `max-image-preview:large` in `robots`, move viewport/themeColor into `generateViewport`, and use `opengraph-image.tsx` (1200x630) as the fallback when there's no real page image.

### Cited Findings
- `metadata` and `generateMetadata` work only in Server Components. A segment can't export both. `generateMetadata` receives `params`, `searchParams` (page only), and a `parent` promise, so it can extend parent OG images instead of replacing them. `fetch` calls are memoized across generateMetadata, layouts and pages, and React `cache` covers non-fetch DB calls. `notFound()` and `redirect()` can be called inside generateMetadata. — [Next.js 14 generateMetadata](https://nextjs.org/docs/14/app/api-reference/functions/generate-metadata)
- If `metadataBase` isn't set, it falls back to `VERCEL_URL` or `http://localhost:PORT`, which leaves preview or localhost URLs in canonical/OG tags. The docs recommend computing it from an env var. Relative URL fields resolve against it, and an absolute URL in a field overrides it. — [same](https://nextjs.org/docs/14/app/api-reference/functions/generate-metadata)
- `alternates: { canonical, languages: { 'en-US': '/en-US', ... } }` outputs `<link rel="canonical">` and `<link rel="alternate" hreflang>`. `alternates.types` can declare RSS feeds. — [same](https://nextjs.org/docs/14/app/api-reference/functions/generate-metadata)
- `robots.googleBot` supports `'max-image-preview': 'large'`, `'max-snippet': -1` and `'max-video-preview': -1`. These render as a `<meta name="googlebot">` tag. — [same](https://nextjs.org/docs/14/app/api-reference/functions/generate-metadata)
- `openGraph` supports `type: 'article'`, `publishedTime`, `authors`, `locale`, `siteName`, and images with width/height/alt. Images must be absolute URLs, or relative URLs resolved through metadataBase. `twitter.card: 'summary_large_image'` is supported. — [same](https://nextjs.org/docs/14/app/api-reference/functions/generate-metadata)
- `viewport` and `themeColor` inside `metadata` are deprecated. Use the `viewport` export or `generateViewport` instead. — [same](https://nextjs.org/docs/14/app/api-reference/functions/generate-metadata)
- `title.template` (e.g. `'%s | Site'`) applies only to child segments and needs `title.default`. Use `title.absolute` to skip the template. — [same](https://nextjs.org/docs/14/app/api-reference/functions/generate-metadata)
- Preload/preconnect hints aren't part of the Metadata API. Use `ReactDOM.preload` and `ReactDOM.preconnect` from a client component. next/font and next/image add their own hints. — [same](https://nextjs.org/docs/14/app/api-reference/functions/generate-metadata)
- `opengraph-image.tsx` and `twitter-image.tsx` default-export a function that returns `ImageResponse` from `next/og`. You can export `alt`, `size` (example 1200x630) and `contentType`. The function receives route `params`. Output is statically generated and cached unless it uses dynamic functions or uncached data. `runtime` can be `nodejs` (default) or `edge`, and you can load custom fonts as ArrayBuffers (example uses a .ttf). — [Next.js 14 opengraph-image](https://nextjs.org/docs/14/app/api-reference/file-conventions/metadata/opengraph-image)

### Inferences
- Telugu text in an `ImageResponse` needs a bundled Telugu font (e.g. Noto Sans Telugu as .ttf/.otf) passed in `fonts`. Without it the glyphs render as boxes. For issue pages, the real scanned page image (≥1200px wide) is a better og:image than a generated card. Keep `opengraph-image.tsx` as the fallback for section and home pages.
- Set `metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL)` in `app/layout.tsx`, and fail the build if the variable is missing.

### Gaps
- I didn't check the 2026 Next.js 15/16 docs. Under v15+, `params` in generateMetadata is a Promise, which matters for any upgrade.
- The OG font-size and bundle limits weren't on the v14 page I fetched.

## hreflang and language strategy (cookie/header vs separate URLs; Telugu)

### Takeaway
Switching languages by cookie or header on the same URL is risky for SEO. Google recommends a separate URL per language, because Googlebot usually crawls without `Accept-Language` and may never see the other version. Use `/te/...` and `/en/...` (or a `?lang=` parameter as a weaker fallback) with reciprocal, self-referencing hreflang (`te`, `en`) plus `x-default`. The cookie should only remember the user's choice and suggest a link, never swap content or force a redirect.

### Cited Findings
- "Google recommends using different URLs for each language version of a page" instead of cookies or browser settings. If you vary content or reroute by language settings, "Google might not find and crawl all your variations". Googlebot usually sends requests without `Accept-Language`. — [Google: Managing multi-regional and multilingual sites](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites)
- Google identifies page language from visible content, not from `lang` attributes or the URL. Keep content and navigation in one language per page. — [same](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites)
- Avoid automatically redirecting users by language. Link to the other language versions instead. — [same](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites)
- hreflang rules: each version must list itself and every other version. If two pages don't point at each other, "the tags will be ignored". Codes must be ISO 639-1 language codes, optionally with an ISO 3166-1 Alpha-2 region. `x-default` is the fallback when no language matches and suits a language-selector page. HTML link tags, HTTP Link headers and sitemaps are equivalent, so pick one. — [Google: Localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions)

### Inferences
- `te` is the ISO 639-1 code for Telugu. Use `hreflang="te"` or `te-IN`, and set `<html lang="te">` on Telugu pages (`lang="en"` on English ones). The `lang` attribute isn't a Google ranking signal according to the doc above, but it drives screen-reader pronunciation, font selection and hyphenation.
- In Next.js 14, an `app/[lang]/...` segment plus middleware can redirect `/` to the cookie's language only on the bare root. The root then acts as x-default. Generate `alternates.languages: { te: '/te/...', en: '/en/...', 'x-default': '/...' }` in generateMetadata, with canonical pointing to each language's own URL, not the other language.
- An e-paper issue whose page images exist in only one language (e.g. a Telugu newspaper) isn't really translated content. Don't add hreflang between unrelated issues. Only the UI chrome changes, so canonical should be a single URL and hreflang applies only where translated equivalents exist.

### Gaps
- Google's page above doesn't state an x-default rule specifically for cookie-based setups.

## Core Web Vitals 2026 and Next.js techniques for image-heavy viewers

### Takeaway
Core Web Vitals are still LCP ≤2.5s, INP ≤200ms and CLS ≤0.1, measured at p75 of field data separately for mobile and desktop. On an e-paper viewer the first page image is the LCP element. Give it `priority` and a correct `sizes`, lazy-load the rest, set explicit width/height (or an aspect-ratio box) so nothing shifts, and keep zoom and page-flip handlers light for INP.

### Cited Findings
- The three Core Web Vitals are LCP (good ≤2.5s), INP (good ≤200ms) and CLS (good ≤0.1), assessed at the 75th percentile and segmented by mobile and desktop. — [web.dev Web Vitals](https://web.dev/articles/vitals)
- INP: good ≤200ms, needs improvement 200–500ms, poor >500ms. It replaced FID and measures every click, tap and key interaction. — [web.dev INP](https://web.dev/articles/inp)
- next/image `priority` preloads the image and turns off lazy loading. Use it on the LCP image, and on more than one if the LCP element differs by viewport, but only for above-the-fold images. — [Next.js 14 Image](https://nextjs.org/docs/14/app/api-reference/components/image)
- `sizes` controls which srcset candidate gets downloaded. Without it, a `fill` image defaults to 100vw. The docs' example notes that an image shown at 33vw but served without `sizes` can download about 9x the bytes. — [same](https://nextjs.org/docs/14/app/api-reference/components/image)
- `loading="eager"` "will normally hurt performance", so use `priority` instead. `fetchPriority="high"` can be passed through to the `<img>` (the docs mention it explicitly). — [same](https://nextjs.org/docs/14/app/api-reference/components/image)
- `formats: ['image/avif','image/webp']` enables AVIF, which is about 20% smaller but about 20% slower to encode the first time. External sources need `remotePatterns`. A custom `loaderFile` lets a CDN (e.g. Cloudflare) do the resizing. The upstream `Cache-Control` max-age and `minimumCacheTTL` set the cache lifetime, whichever is larger. If you self-host behind a CDN, forward the `Accept` header. — [same](https://nextjs.org/docs/14/app/api-reference/components/image)
- `placeholder="blur"` needs `blurDataURL` for dynamic images. Width and height (or `fill` inside a sized parent) prevent layout shift. — [same](https://nextjs.org/docs/14/app/api-reference/components/image)

### Inferences
- In this project, page images sit on R2 behind a custom domain. A custom `loaderFile` pointing at Cloudflare Image Resizing, or images pre-generated at a few widths at upload time, avoids re-optimizing through Vercel's `/_next/image`. Store each page's intrinsic width and height in the DB so `<Image width height>` reserves the right space and avoids CLS.
- In a viewer, render only the current page plus or minus one, virtualize the rest, and keep pinch-zoom and flip logic in CSS transforms or `requestAnimationFrame` so INP stays low. Use `next/font` with a Telugu subset (e.g. Noto Sans Telugu) and `display: swap` to avoid font-driven CLS and render delay.
- Wrap slow data, such as the issue list or related issues, in `<Suspense>` so the shell and LCP image stream first.

### Gaps
- I didn't confirm whether Google changed any CWV thresholds in 2026. The web.dev pages I fetched still show 2.5s/200ms/0.1. LCP poor (>4s) and CLS poor (>0.25) come from long-standing web.dev guidance, but I didn't re-verify them in this session.

## Google Discover requirements (images, robots, E-E-A-T, 2026 changes)

### Takeaway
Discover needs no special markup, only an indexed, policy-compliant page. The large-card requirements are an image ≥1200px wide, more than 300K pixels, ideally 16:9, plus `max-image-preview:large` and a representative og:image or schema image (not the logo). Since Discover's first dedicated core update (Feb 2026), clickbait is penalized and topic expertise and local relevance carry more weight. Clear author, publisher and NewsArticle markup supports those signals.

### Cited Findings
- No special tags or structured data are required. Large images must be "at least 1200 px wide", have "more than 300,000 total pixels" and a 16x9 aspect ratio, and be enabled by `max-image-preview:large` (or AMP). Specify the image via schema.org or `og:image`. Avoid logos and text-heavy images. — [Google: Get on Discover](https://developers.google.com/search/docs/appearance/google-discover)
- Titles should capture the essence of the content, with no clickbait, sensationalism or withheld information. Content should be people-first, timely or uniquely insightful, and the page should give a good overall experience. — [same](https://developers.google.com/search/docs/appearance/google-discover)
- NewsArticle has no required properties. Recommended ones are `headline`, `image` (multiple high-res images at 16x9, 4x3 and 1x1, each at least 50K pixels), `datePublished` and `dateModified` with timezone, and `author`. Use `Person` or `Organization` with `url` or `sameAs`, list every author separately, and keep only the name in `author.name`. — [Google: Article structured data](https://developers.google.com/search/docs/appearance/structured-data/article)
- The February 2026 Discover core update started 5 Feb 2026 for US English users and was Google's first Discover-specific core update. Reports say it penalizes clickbait, favors local or in-country publishers, and rewards topic-level expertise. Google gave no new specific guidance beyond its standard core-update advice and the Get on Discover page. These are third-party reports: [ppc.land](https://ppc.land/googles-discover-feed-gets-a-content-shakeup-targeting-clickbait-and-boosting-local-news/), [TechWyse](https://www.techwyse.com/news/industry-news/google-february-core-update-discover-feed-2026), [WrittenlyHub](https://www.writtenlyhub.com/news/google-february-2026-discover-core-update-clickbait-local)

### Inferences
- An e-paper page that is only a scanned image has almost no indexable text, which weakens indexing and Discover eligibility. Add an HTML headline and summary (or OCR text) in Telugu or English to each issue or clipping page, plus NewsArticle JSON-LD with `publisher` (NewsMediaOrganization with logo), `author`, dates and a 16:9 crop of the page image of at least 1200px.
- Pair `robots.googleBot['max-image-preview'] = 'large'` in the root layout metadata with an `openGraph.images` entry sized 1200x675 (16:9).
- E-E-A-T doesn't appear on the Discover page itself. It enters through Google's helpful-content and core-update guidance, so add About, Contact, editorial-policy and author pages linked from the Organization schema (`sameAs`).

### Gaps
- I found no Google-official statement on the specific ranking factors in the 2026 Discover update. The traffic figures in third-party coverage aren't independently verified.
- Whether Discover regional rollout covers India or Telugu-language feeds in 2026 wasn't confirmed.
