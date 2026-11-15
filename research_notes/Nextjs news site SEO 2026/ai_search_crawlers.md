# AI Search Visibility and LLM Crawler Control for News Publishers (as of Nov 2026)

## User-agent tokens and the recommended robots.txt split

### Takeaway
Every major vendor now splits its crawlers into separate tokens for training, search indexing and user-initiated fetches, and each token works on its own. A publisher can block training (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, Bytespider, Meta-ExternalAgent) and still allow the search and retrieval bots (Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot, Applebot) without losing AI-search visibility, with one exception: Google AI Overviews and AI Mode cannot be separated from Google Search.

### Cited Findings
- **OpenAI**:
  - OAI-SearchBot surfaces sites in ChatGPT search. Blocking it hides the site from ChatGPT search answers, although the site may still appear as a navigational link. Changes take about 24h. — [OpenAI bots](https://developers.openai.com/api/docs/bots)
  - GPTBot crawls for foundation-model training. Disallowing it signals that the content should not be used for training. — [OpenAI bots](https://developers.openai.com/api/docs/bots)
  - ChatGPT-User makes user-initiated visits (including Custom GPTs and GPT Actions). robots.txt rules "may not apply" to it, and it does not determine search inclusion. — [OpenAI bots](https://developers.openai.com/api/docs/bots)
  - OAI-AdsBot visits only pages submitted as ChatGPT ads, and its data is not used for training. — [OpenAI bots](https://developers.openai.com/api/docs/bots)
  - OpenAI states that each setting is independent, so a site can allow OAI-SearchBot and disallow GPTBot. — [OpenAI bots](https://developers.openai.com/api/docs/bots)
- **Anthropic**:
  - ClaudeBot collects content for training. — [Anthropic support](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler)
  - Claude-SearchBot indexes for search, and blocking it may reduce visibility in Claude's search answers. — [Anthropic support](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler)
  - Claude-User makes user-initiated fetches. — [Anthropic support](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler)
  - Anthropic says to use robots.txt on each subdomain, and that IP blocking is not a reliable way to opt out. — [Anthropic support](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler)
- **Google**:
  - Google-Extended is a robots.txt token only, with no user agent of its own. It controls Gemini training and grounding in Gemini Apps and in Vertex AI Grounding with Google Search. It does not affect inclusion in Google Search and is not a ranking signal. — [Google common crawlers](https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers)
  - AI Overviews and AI Mode are governed by Googlebot and the normal Search preview controls (`nosnippet`, `data-nosnippet`, `max-snippet`, `noindex`). Google-Extended is the control for "other Google systems". — [Google AI features](https://developers.google.com/search/docs/appearance/ai-features)
- **Perplexity**:
  - PerplexityBot surfaces and links sites in Perplexity search, and Perplexity says it is not used to train foundation models. Perplexity recommends allowing it and its published IP ranges. — [Perplexity bots](https://docs.perplexity.ai/guides/bots)
  - Perplexity-User handles user-initiated fetches and "generally ignores robots.txt". Changes take up to 24h. — [Perplexity bots](https://docs.perplexity.ai/guides/bots)
- **Apple**:
  - Applebot crawls for Spotlight, Siri and Safari. Its crawled data may also be used to train Apple's models and to ground AI answers, and `nosnippet` or paywall markup excludes content from AI answers. — [Apple support](https://support.apple.com/en-us/119829)
  - Applebot-Extended does not crawl. Disallowing it opts content out of training Apple's generative models without affecting search. — [Apple support](https://support.apple.com/en-us/119829)
- **Meta**:
  - Meta-ExternalAgent is Meta's AI crawler. Robots.txt changes can take up to 24h to apply. — [Meta web crawlers](https://developers.facebook.com/documentation/sharing/webmasters/web-crawlers)
  - Meta-ExternalFetcher may bypass robots.txt for user-requested fetches. — [Meta web crawlers](https://developers.facebook.com/documentation/sharing/webmasters/web-crawlers)
  - Third parties disagree on whether Meta-ExternalAgent complies. Knownagents reports 99.7% compliance — [Knownagents](https://knownagents.com/agents/meta-externalagent). DataDome lists it as not respecting robots.txt — [DataDome](https://datadome.co/bots/meta-externalagent/).
- **Bytespider (ByteDance)**:
  - Its compliance is disputed. ByteDance says it honors Disallow. A 2024 Fortune report and later bot monitors say it requested disallowed paths anyway. — [PPC Land](https://ppc.land/bytespider/); [Trakkr](https://www.trakkr.ai/bots/bytespider)
- **Enforcement**:
  - Industry guidance is to treat robots.txt as a signal and to enforce blocks at the CDN or WAF by user agent. — [Playwire](https://www.playwire.com/blog/how-to-block-meta-ai-from-accessing-your-website-content)
  - Cloudflare also states that robots.txt compliance is voluntary. — [Cloudflare managed robots.txt](https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/index.md)

### Inferences
- A recommended `robots.txt` for this site (Next.js `app/robots.ts` can emit it):
  ```
  # Search / retrieval: ALLOW
  User-agent: Googlebot
  User-agent: Bingbot
  User-agent: OAI-SearchBot
  User-agent: ChatGPT-User
  User-agent: Claude-SearchBot
  User-agent: Claude-User
  User-agent: PerplexityBot
  User-agent: Perplexity-User
  User-agent: Applebot
  Allow: /

  # Training: BLOCK
  User-agent: GPTBot
  User-agent: ClaudeBot
  User-agent: Google-Extended
  User-agent: Applebot-Extended
  User-agent: CCBot
  User-agent: Bytespider
  User-agent: Meta-ExternalAgent
  Disallow: /

  User-agent: *
  Allow: /
  Disallow: /admin/
  Disallow: /api/
  ```
  Keep `/api/media/` allowed if page images should be indexable.
- Blocking Google-Extended has a trade-off. It also removes grounding in Gemini Apps, so a publisher that wants to be cited in Gemini Apps may prefer to allow it.
- Bytespider and Meta-ExternalAgent should also be blocked through Cloudflare (AI Crawl Control or a WAF rule), because their compliance with robots.txt is disputed.

### Gaps
- I did not fetch CCBot's (Common Crawl) primary documentation. It is widely documented to honor robots.txt, but that claim is unverified here.
- I did not verify a Bingbot or Copilot-specific AI token. Copilot appears to rely on the Bing index, and Bing's controls are standard robots.txt plus `nosnippet` and `noarchive` (source not fetched).

## llms.txt status and adoption

### Takeaway
llms.txt is still only a proposal, and no major AI platform has confirmed that it uses the file. Google explicitly says it is not needed. It costs almost nothing to add, but the benefit appears negligible, so it is low priority.

### Cited Findings
- Google says AI Overviews and AI Mode need no new machine-readable files, AI text files or special markup. — [Google AI features](https://developers.google.com/search/docs/appearance/ai-features)
- Google says llms.txt "won't negatively or positively impact" Search visibility, and a note added on 15 June 2026 says llms.txt files are not required. — [Pulse.bot summary](https://www.pulse.bot/ai/news/google-search-team-does-not-endorse-llmstxt-files-93eb1858-d888-467e-a1ad-a312ea10ecb5/) (secondary source)
- Adoption grew about 8.8x, but Ahrefs found that 97% of llms.txt files received zero AI requests in May 2026. — [PPC Land](https://ppc.land/llms-txt-adoption-rises-8-8x-but-97-of-files-get-zero-ai-requests/)
- As of 2026, no major platform (OpenAI, Google, Anthropic, Meta, Perplexity) had confirmed that it reads llms.txt. — [Zeli](https://zeli.app/story/49351232); [Gupta, "meta keywords of 2026"](https://guptadeepak.com/llms-txt-meta-keywords-2026/)

### Inferences
- The site can skip llms.txt, or add a static `public/llms.txt` in about five minutes if wanted. Effort is better spent on robots.txt, sitemaps and HTML text.

### Gaps
- I did not fetch Google's primary statement on llms.txt. The quote above comes from a secondary summary.

## Content and structure signals for AI citation

### Takeaway
For Google, AI Overviews and AI Mode eligibility is simply being indexed and eligible for a snippet, so standard SEO and text-based content are what matter. Across the other engines, studies point to freshness, crawlable text and clear structure. Evidence that schema directly increases citations is weak.

### Cited Findings
- Google's requirements:
  - There are "no additional requirements" to appear in AI Overviews or AI Mode. The page must be indexed and snippet-eligible. — [Google AI features](https://developers.google.com/search/docs/appearance/ai-features)
  - Google's advice is to keep important content in text form, use internal links and give a good page experience. No special schema is needed, and structured data should match the visible text. — [Google AI features](https://developers.google.com/search/docs/appearance/ai-features)
- Freshness (Ahrefs study of about 17M citations): ChatGPT cites the freshest pages, while AI Overviews cite pages about 16 days older on average, slightly older than organic results. — [Ahrefs](https://ahrefs.com/blog/do-ai-assistants-prefer-to-cite-fresh-content)
- AirOps claims pages not updated quarterly are 3x more likely to lose citations. The method is unverified. — [AirOps](https://www.airops.com/blog/what-makes-url-appear-llm-citations)
- Ranking and citation are decoupled: a 2025 Chatoptic study reported a correlation of only 0.034 between Google rank and ChatGPT visibility. — [Stackmatix](https://www.stackmatix.com/blog/ai-overview-citation-analysis) (secondary source)
- Claims about the effect of structured data and tables (+44%, +47%) come from vendor roundups without a clear primary study. — [dev.to roundup](https://dev.to/watsonfoglift/what-actually-makes-ai-search-engines-cite-your-website-the-research-data-4d82)
- Citation patterns shift quickly. In one 8-week window, AI Mode mentions rose 22.5% while ChatGPT mentions fell 28.4%. — [Something Inc](https://somethinginc.com/blog/2026-ai-citation-data-review/)

### Inferences
- Implications for an e-paper:
  - Page scans and PDFs are invisible as text. Each issue or article needs a server-rendered HTML text version with a headline, byline and date.
  - Add NewsArticle JSON-LD with `datePublished`, `dateModified`, `author` and `inLanguage` (`te` or `en`), plus `hreflang` alternates for Telugu and English versions. Google's existing News guidance supports this, though it is not AI-specific.
  - Keep sitemaps fresh (including a news sitemap) and make sure the CDN does not block Googlebot or Bingbot.
- Author pages and an organization "About" page are E-E-A-T hygiene. I found no direct citation study isolating authorship.

### Gaps
- I found no rigorous primary study on Telugu-language or Indic AI citation.
- I found no primary evidence that authorship markup affects AI citation.

## Cloudflare AI Crawl Control, Content Signals and Pay Per Crawl

### Takeaway
AI Crawl Control (monitoring, plus allow/block per crawler) is available on all plans, including Free. Pay Per Crawl, which uses HTTP 402 with Cloudflare as Merchant of Record, is still in closed beta. Managed robots.txt adds `Content-Signal: search=yes, ai-train=no`.

### Cited Findings
- **Pay Per Crawl**:
  - It is in closed beta, joined by signup or through an Enterprise account executive. — [Cloudflare docs](https://developers.cloudflare.com/ai-crawl-control/features/pay-per-crawl/what-is-pay-per-crawl/)
  - The site sets a price per zone. A crawler either sends payment intent and gets a 200, or gets a 402 with the pricing. Cloudflare is Merchant of Record, and a WAF or Bot Management block overrides the charge. — [Cloudflare docs](https://developers.cloudflare.com/ai-crawl-control/features/pay-per-crawl/what-is-pay-per-crawl/)
- AI Crawl Control monitoring and management are reported as available on all plans, and the payment feature was still closed beta as of August 2026. — [Beancount blog](https://beancount.io/blog/2026/08/05/cloudflare-pay-per-crawl-ai-bot-content-monetization-guide) (secondary source)
- Third-party blogs report that from 15 September 2026, Cloudflare blocks mixed-use AI crawlers by default on ad-supported pages and is shifting toward "pay per use". This is not verified on Cloudflare's own site. — [chudi.dev](https://chudi.dev/blog/cloudflare-block-ai-crawlers-september-15); [dev.to](https://dev.to/simon_paxton/cloudflare-is-blocking-many-ai-crawlers-by-default-on-ad-supported-pages-not-charging-them-4hcm)
- **Content Signals Policy**:
  - It defines three signals: `search` (links and short excerpts, not AI summaries), `ai-input` (RAG/grounding) and `ai-train`. — [Cloudflare blog](https://blog.cloudflare.com/content-signals-policy/)
  - Managed robots.txt, enabled on 3.8M+ domains, serves `search=yes, ai-train=no` and leaves `ai-input` unset. — [Cloudflare blog](https://blog.cloudflare.com/content-signals-policy/)
  - A docs preview shows a fourth field, `use`, which is unconfirmed. — [CF docs preview](https://codex-container-api-docs.previews.developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/)
  - Google has not committed to honoring content signals. — [Search Engine World](https://www.searchengineworld.com/cloudflare-enters-the-robots-txt-fray-with-a-content-signals-policy-for-ai-bots)

### Inferences
- The site already uses Cloudflare for R2/CDN on `media.` and possibly for the main domain.
  - If the main site is proxied by Cloudflare, turn on AI Crawl Control and block the training crawlers there for enforcement.
  - Check that Cloudflare's default blocking does not catch OAI-SearchBot, Claude-SearchBot or PerplexityBot, and verify in the AI Crawl Control dashboard.
  - If the site is on Vercel without the Cloudflare proxy, these controls do not apply to HTML pages, and robots.txt (with Vercel's firewall) is the main lever.
- If managed robots.txt is enabled, it merges with or prepends to the origin's robots.txt, so avoid conflicting rules. Adding `ai-input=yes` explicitly states the wish to be cited.
- Pay Per Crawl is not worth pursuing for a small publisher right now, because it is a closed beta and crawler-side adoption is limited.

### Gaps
- I did not confirm the 15 September 2026 default-block date or the pay-per-use details on Cloudflare's primary site.
- I did not verify how managed robots.txt merges with a Next.js-generated robots.txt.
