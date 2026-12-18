'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Eye,
  Info,
  Newspaper,
  Search,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { Language as LanguageType } from '@/types/language'
import { SafeImage } from '@/components/SafeImage'
import { CoverImage } from '@/components/CoverImage'
import { TextAd } from '@/components/TextAd'
import { HomeVerification } from '@/components/HomeVerification'

export interface SerializableEpaperItem {
  id: string
  title: string
  formattedDate: string
  coverSrc: string | null
  isFallback?: boolean
}

export interface SerializableMagazineItem {
  id: string
  title: string
  formattedDate: string
  coverSrc: string | null
}

export interface HomeEditorialShowcaseProps {
  initialLang: LanguageType
  formattedTodayDate: string
  todaysEpaper: SerializableEpaperItem | null
  monthlyMagazine: SerializableMagazineItem | null
  recentIssues: SerializableEpaperItem[]
}

const CARD_SPRING = { type: 'spring' as const, stiffness: 320, damping: 26 }

export function HomeEditorialShowcase({
  initialLang,
  formattedTodayDate,
  todaysEpaper,
  monthlyMagazine,
  recentIssues,
}: HomeEditorialShowcaseProps) {
  const { language, mounted } = useLanguage()
  const activeLang = mounted ? language : initialLang
  const isTelugu = activeLang === LanguageType.TELUGU
  const langClass = isTelugu ? 'telugu' : ''

  const copy = {
    TELUGU: {
      heroAriaLabel: 'ప్రచురణ శీర్షిక',
      heroKicker: 'తెలుగు & ఆంగ్ల దినపత్రిక',
      heroTitle: 'సమాచార యోగి',
      heroDeck:
        'తెలుగు ప్రజల కోసం విశ్వసనీయమైన రోజువారీ ఈ-పేపర్, నెలవారీ మాగజైన్ మరియు డిజిటల్ వార్తా సంపుటి.',
      heroCaptionLabel: 'నేటి ప్రచురణ',
      heroCaptionReady: 'ఈ రోజు సంచిక అందుబాటులో ఉంది',
      heroCaptionArchive: 'తాజా డిజిటల్ సంచిక సిద్ధంగా ఉంది',
      heroCaptionEmpty: 'ప్రచురణల ఆర్కైవ్',
      todaysEpaper: 'నేటి ఈ-పేపర్',
      monthlyMagazine: 'ఈ నెల మాగజైన్',
      featuredSectionTitle: 'ప్రత్యేక సంచికలు',
      featuredSectionKicker: 'రోజువారీ & నెలవారీ ప్రచురణలు',
      epaperKicker: 'దినపత్రిక',
      magazineKicker: 'మాసపత్రిక',
      todayBadge: 'నేడు',
      latestBadge: 'ఇటీవలి',
      monthBadge: 'ఈ నెల',
      readIssue: 'సంచిక చదవండి',
      readMagazine: 'మాగజైన్ చదవండి',
      browseEpapers: 'అన్ని ఈ-పేపర్లు',
      allMagazines: 'అన్ని మాగజైన్లు',
      noEpaper: 'నేటి ఈ-పేపర్ ఇంకా అందుబాటులో లేదు',
      noMagazine: 'ఈ నెల మాగజైన్ ఇంకా అందుబాటులో లేదు',
      archiveBandAriaLabel: 'ఆర్కైవ్ శోధన మరియు ప్రెస్ ధృవీకరణ',
      searchKicker: 'డిజిటల్ ఆర్కైవ్',
      searchTitle: 'సంచికల శోధన',
      searchDesc:
        'తేదీ, భాష లేదా ప్రచురణ రకం ద్వారా పాత ఈ-పేపర్ మరియు మాగజైన్ సంచికలను వెతకండి.',
      searchIssues: 'సంచికలు వెతకండి',
      verifyEyebrow: 'ప్రెస్ గుర్తింపు కార్డు',
      verifyId: 'ఐడి కార్డు ధృవీకరణ',
      verifyIdDesc: 'మీడియా ప్రతినిధి ఐడి కార్డు యొక్క స్థితిని ధృవీకరించండి',
      verifyNow: 'ఇప్పుడే ధృవీకరించండి',
      verifyInput: 'లైసెన్స్ నంబర్ నమోదు చేయండి',
      verifying: 'ధృవీకరిస్తోంది...',
      recentIssues: 'ఇటీవలి సంచికలు',
      recentKicker: 'తాజా సంచికలు',
      viewAllEpapers: 'అన్ని ఈ-పేపర్లు చూడండి',
      dailyTag: 'ఈ-పేపర్',
      desksTitle: 'సంపాదకీయ విభాగాలు',
      desksSubtitle: 'మా ప్రధాన ప్రచురణలు మరియు సేవలను నేరుగా సందర్శించండి',
      desks: [
        {
          href: '/epaper',
          title: 'రోజువారీ ఈ-పేపర్',
          desc: 'నేటి మరియు పాత దినపత్రిక సంచికలు',
          icon: Newspaper,
        },
        {
          href: '/magazine',
          title: 'నెలవారీ మాగజైన్',
          desc: 'ప్రత్యేక వ్యాసాలు మరియు కథనాల సంపుటి',
          icon: BookOpen,
        },
        {
          href: '/search',
          title: 'ఆర్కైవ్ శోధన',
          desc: 'తేదీ లేదా శీర్షికతో సంచికలను కనుగొనండి',
          icon: Search,
        },
        {
          href: '/verify',
          title: 'ప్రెస్ ఐడి ధృవీకరణ',
          desc: 'అధికారిక మీడియా కార్డు వివరాలను తనిఖీ చేయండి',
          icon: ShieldCheck,
        },
      ],
      aboutKicker: 'మా ప్రచురణ గురించి',
      aboutUs: 'మా గురించి',
      aboutUsSubtitle: 'తెలుగు సమాచారం యొక్క విశ్వసనీయ మూలం',
      aboutUsDesc:
        'మేము తెలుగు ప్రజలకు అత్యుత్తమమైన ఈ-పేపర్ మరియు మాగజైన్ కంటెంట్‌ను అందిస్తాము. మా లక్ష్యం, విలువలు మరియు సంస్థ గురించి తెలుసుకోండి.',
      learnMore: 'మరింత తెలుసుకోండి',
      missionTitle: 'మా లక్ష్యం',
      missionDesc: 'నిజాయితీ గల మరియు కచ్చితమైన వార్తా ప్రచురణ',
      communityTitle: 'మా సమాజం',
      communityDesc: 'వేలాది మంది నిత్య పాఠకుల విశ్వాసం',
    },
    ENGLISH: {
      heroAriaLabel: 'Editorial Masthead',
      heroKicker: 'Telugu & English Edition',
      heroTitle: 'Samachara Yogi',
      heroDeck:
        'Your trusted daily broadsheet and monthly magazine for verified Telugu journalism, digital editions, and archival reporting.',
      heroCaptionLabel: 'Masthead Edition',
      heroCaptionReady: "Today's daily edition is live",
      heroCaptionArchive: 'Latest published dispatch ready to read',
      heroCaptionEmpty: 'Archive & digital editions',
      todaysEpaper: "Today's E-paper",
      monthlyMagazine: "This Month's Magazine",
      featuredSectionTitle: 'Featured Editions',
      featuredSectionKicker: 'Daily & Monthly Print',
      epaperKicker: 'Daily Dispatch',
      magazineKicker: 'Monthly Journal',
      todayBadge: 'Today',
      latestBadge: 'Latest',
      monthBadge: 'This Month',
      readIssue: 'Read Issue',
      readMagazine: 'Read Magazine',
      browseEpapers: 'Browse Archive',
      allMagazines: 'All Magazines',
      noEpaper: 'No e-paper available for today',
      noMagazine: 'No magazine available for this month',
      archiveBandAriaLabel: 'Archive Search and Press Verification',
      searchKicker: 'Digital Archive',
      searchTitle: 'Search Archive',
      searchDesc:
        'Search historical newspaper and magazine editions by date, language, or publication type.',
      searchIssues: 'Search Issues',
      verifyEyebrow: 'Press Credentials',
      verifyId: 'ID Card Verification',
      verifyIdDesc: 'Verify the authenticity and status of a Media Representative ID Card',
      verifyNow: 'Verify Now',
      verifyInput: 'Enter License Number',
      verifying: 'Verifying...',
      recentIssues: 'Recent Issues',
      recentKicker: 'Latest Editions',
      viewAllEpapers: 'View All E-papers',
      dailyTag: 'Daily',
      desksTitle: 'Editorial Desks',
      desksSubtitle: 'Direct portals to our daily broadsheet, monthly journal, and verification services',
      desks: [
        {
          href: '/epaper',
          title: 'Daily E-paper',
          desc: 'Browse daily Telugu and English newspaper editions',
          icon: Newspaper,
        },
        {
          href: '/magazine',
          title: 'Monthly Magazine',
          desc: 'Long-form essays, features, and monthly print issues',
          icon: BookOpen,
        },
        {
          href: '/search',
          title: 'Issue Archive Search',
          desc: 'Find past editions by date, keyword, or language',
          icon: Search,
        },
        {
          href: '/verify',
          title: 'Press ID Verification',
          desc: 'Check official media representative credentials',
          icon: ShieldCheck,
        },
      ],
      aboutKicker: 'Our Publication',
      aboutUs: 'About Us',
      aboutUsSubtitle: 'Your trusted source for Telugu news and information',
      aboutUsDesc:
        'We provide the best e-paper and magazine content to Telugu readers everywhere. Learn about our editorial standards, mission, and community.',
      learnMore: 'Learn More',
      missionTitle: 'Our Mission',
      missionDesc: 'Verified, accessible Telugu journalism',
      communityTitle: 'Our Community',
      communityDesc: 'Trusted by thousands of daily readers',
    },
  }

  const t = copy[activeLang]
  const hasArchiveIssues = Boolean(todaysEpaper) || recentIssues.length > 0
  const heroCaptionStatus = todaysEpaper
    ? todaysEpaper.isFallback
      ? t.heroCaptionArchive
      : t.heroCaptionReady
    : hasArchiveIssues
      ? t.heroCaptionArchive
      : t.heroCaptionEmpty

  return (
    <div className="space-y-10 sm:space-y-14 lg:space-y-16">
      {/* 1. Editorial Hero Section */}
      <section
        aria-label={t.heroAriaLabel}
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-warm-200 bg-gradient-to-br from-warm-50 via-surface to-warm-100 p-5 sm:p-8 lg:p-12 shadow-warm"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Lead Column (6 cols) */}
          <div className="lg:col-span-6 text-center lg:text-left space-y-5">
            <div className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-2 sm:gap-2.5 glass-editorial rounded-xl sm:rounded-full px-3.5 py-1.5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-brand-red flex-shrink-0" aria-hidden="true" />
              <span
                className={`text-xs font-semibold uppercase tracking-[0.08em] font-sans ${langClass}`}
                style={{ color: 'var(--heading)' }}
              >
                {t.heroKicker}
              </span>
              <span className="text-warm-300" aria-hidden="true">
                •
              </span>
              <span
                className="text-xs font-medium font-sans"
                style={{ color: 'var(--text-secondary)' }}
              >
                {formattedTodayDate}
              </span>
            </div>

            <h1
              className={`font-serif font-bold tracking-tight text-3xl sm:text-4xl lg:text-5xl leading-[1.12] ${langClass}`}
              style={{ color: 'var(--heading)' }}
            >
              {t.heroTitle}
            </h1>

            <p
              className={`text-base sm:text-lg font-sans leading-relaxed readable-width mx-auto lg:mx-0 ${langClass}`}
              style={{ color: 'var(--text-secondary)' }}
            >
              {t.heroDeck}
            </p>

            {/* Primary & Secondary Editorial CTAs */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 pt-1">
              <Link
                href={todaysEpaper ? `/epaper/${todaysEpaper.id}` : '/epaper'}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full font-sans text-sm font-semibold text-white bg-brand-red hover:bg-brand-red-hover shadow-sm hover:shadow-md transition-all duration-200 min-h-[44px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${langClass}`}
              >
                <Calendar className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>{t.todaysEpaper}</span>
                <ArrowRight className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              </Link>

              <Link
                href={monthlyMagazine ? `/magazine/${monthlyMagazine.id}` : '/magazine'}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full font-sans text-sm font-semibold glass-editorial hover:border-brand-red hover:text-brand-red shadow-sm transition-all duration-200 min-h-[44px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${langClass}`}
                style={{ color: 'var(--heading)' }}
              >
                <BookOpen className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>{t.monthlyMagazine}</span>
              </Link>

              <Link
                href="/search"
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full font-sans text-sm font-medium bg-warm-100 hover:bg-warm-200 border border-warm-200 transition-colors duration-200 min-h-[44px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${langClass}`}
                style={{ color: 'var(--text-primary)' }}
              >
                <Search className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                <span>{t.searchIssues}</span>
              </Link>
            </div>
          </div>

          {/* Right Visual Column (6 cols) — Stripe Press inspired double-matte plate */}
          <div className="lg:col-span-6">
            <div className="p-2.5 sm:p-3 bg-white border border-warm-200 rounded-2xl shadow-warm-lg space-y-2.5">
              <div className="overflow-hidden rounded-xl border border-[rgba(229,224,216,0.85)] bg-warm-50">
                <SafeImage
                  src="/Main Title.jpeg"
                  alt="Samachara Yogi - Telugu daily newspaper and monthly magazine masthead"
                  width={1200}
                  height={800}
                  className="w-full h-auto block"
                  priority
                />
              </div>

              {/* Clean glass-editorial caption strip stacked below artwork */}
              <div className="glass-editorial rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span
                    className={`block text-[10px] font-semibold uppercase tracking-[0.08em] font-sans ${langClass}`}
                    style={{ color: 'var(--accent-red-hover)' }}
                  >
                    {t.heroCaptionLabel}
                  </span>
                  <p
                    className={`text-xs sm:text-sm font-medium font-sans truncate ${langClass}`}
                    style={{ color: 'var(--heading)' }}
                  >
                    {heroCaptionStatus}
                  </p>
                </div>
                {todaysEpaper && (
                  <span className="badge bg-brand-red text-white flex-shrink-0 whitespace-nowrap">
                    {todaysEpaper.isFallback ? t.latestBadge : t.todayBadge}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured Editions — Asymmetric 7/5 Grid */}
      <section aria-labelledby="featured-editions-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 border-b border-warm-200 pb-4">
          <div>
            <span
              className={`block text-xs font-semibold uppercase tracking-[0.1em] font-sans mb-1 ${langClass}`}
              style={{ color: 'var(--accent-red)' }}
            >
              {t.featuredSectionKicker}
            </span>
            <h2
              id="featured-editions-heading"
              className={`text-2xl sm:text-3xl font-bold font-serif ${langClass}`}
              style={{ color: 'var(--heading)' }}
            >
              {t.featuredSectionTitle}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Today's E-paper (Lead Showcase - 7 cols) */}
          <motion.article
            initial={{ y: 8 }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            whileHover={{ y: -4 }}
            transition={CARD_SPRING}
            className="lg:col-span-7 bg-white border border-warm-200 rounded-2xl shadow-warm overflow-hidden group flex flex-col h-full"
          >
            <div className="h-1 w-full bg-brand-red" aria-hidden="true" />
            <div className="p-4 sm:p-5 border-b border-[rgba(229,224,216,0.85)] bg-surface-warm flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="p-2.5 rounded-xl bg-brand-red text-white shadow-sm flex-shrink-0"
                >
                  <Calendar className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <span
                    className={`block text-[11px] font-semibold uppercase tracking-[0.08em] font-sans ${langClass}`}
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t.epaperKicker}
                  </span>
                  <h3
                    className={`text-lg sm:text-xl font-bold font-serif truncate ${langClass}`}
                    style={{ color: 'var(--heading)' }}
                  >
                    {t.todaysEpaper}
                  </h3>
                </div>
              </div>

              {todaysEpaper && (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-sans font-bold uppercase tracking-wider bg-brand-red text-white flex-shrink-0">
                  {todaysEpaper.isFallback ? t.latestBadge : t.todayBadge}
                </span>
              )}
            </div>

            <div className="p-4 sm:p-6 flex-1 flex flex-col">
              {todaysEpaper ? (
                <>
                  <div className="mb-4 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                    <p
                      className={`text-base sm:text-lg font-bold font-serif ${langClass}`}
                      style={{ color: 'var(--heading)' }}
                    >
                      {todaysEpaper.title}
                    </p>
                    <p
                      className="text-xs sm:text-sm font-sans flex-shrink-0"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {todaysEpaper.formattedDate}
                    </p>
                  </div>

                  <Link
                    href={`/epaper/${todaysEpaper.id}`}
                    className="block mb-5 rounded-xl overflow-hidden aspect-[4/5] lg:aspect-auto lg:h-[420px] relative border border-warm-200 bg-warm-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
                    aria-label={`${t.readIssue}: ${todaysEpaper.title}`}
                  >
                    <CoverImage
                      src={todaysEpaper.coverSrc}
                      alt={`${todaysEpaper.title} - E-paper cover`}
                      type="newspaper"
                      className="w-full h-full object-cover object-top"
                      priority
                    />
                  </Link>

                  <div className="flex flex-col sm:flex-row gap-2.5 mt-auto">
                    <Link
                      href={`/epaper/${todaysEpaper.id}`}
                      className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-white rounded-xl bg-brand-red hover:bg-brand-red-hover transition-colors min-h-[44px] font-sans font-semibold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${langClass}`}
                    >
                      <Eye className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                      <span>{t.readIssue}</span>
                    </Link>
                    <Link
                      href="/epaper"
                      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-warm-300 bg-surface-warm hover:border-brand-red hover:text-brand-red transition-colors min-h-[44px] font-sans font-medium text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${langClass}`}
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Newspaper className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                      <span>{t.browseEpapers}</span>
                    </Link>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-10" style={{ color: 'var(--text-secondary)' }}>
                  <Newspaper className="w-10 h-10 mx-auto mb-2.5 opacity-60" aria-hidden="true" />
                  <p className={`font-sans text-sm ${langClass}`}>{t.noEpaper}</p>
                </div>
              )}
            </div>
          </motion.article>

          {/* Monthly Magazine Card (Secondary Feature - 5 cols) */}
          <motion.article
            initial={{ y: 8 }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            whileHover={{ y: -4 }}
            transition={CARD_SPRING}
            className="lg:col-span-5 bg-white border border-warm-200 rounded-2xl shadow-warm overflow-hidden group flex flex-col h-full"
          >
            <div className="h-1 w-full bg-warm-800" aria-hidden="true" />
            <div className="p-4 sm:p-5 border-b border-[rgba(229,224,216,0.85)] bg-surface-warm flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="p-2.5 rounded-xl border border-warm-200 bg-warm-100 flex-shrink-0"
                  style={{ color: 'var(--heading)' }}
                >
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <span
                    className={`block text-[11px] font-semibold uppercase tracking-[0.08em] font-sans ${langClass}`}
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t.magazineKicker}
                  </span>
                  <h3
                    className={`text-lg sm:text-xl font-bold font-serif truncate ${langClass}`}
                    style={{ color: 'var(--heading)' }}
                  >
                    {t.monthlyMagazine}
                  </h3>
                </div>
              </div>

              {monthlyMagazine && (
                <span className="badge glass-ink text-white flex-shrink-0">{t.monthBadge}</span>
              )}
            </div>

            <div className="p-4 sm:p-6 flex-1 flex flex-col">
              {monthlyMagazine ? (
                <>
                  <div className="mb-4 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                    <p
                      className={`text-base sm:text-lg font-semibold font-serif ${langClass}`}
                      style={{ color: 'var(--heading)' }}
                    >
                      {monthlyMagazine.title}
                    </p>
                    <p
                      className="text-xs sm:text-sm font-sans flex-shrink-0"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {monthlyMagazine.formattedDate}
                    </p>
                  </div>

                  <Link
                    href={`/magazine/${monthlyMagazine.id}`}
                    className="block mb-5 rounded-xl overflow-hidden relative border border-warm-200 bg-warm-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
                    aria-label={`${t.readMagazine}: ${monthlyMagazine.title}`}
                  >
                    <CoverImage
                      src={monthlyMagazine.coverSrc}
                      alt={`${monthlyMagazine.title} - Magazine cover`}
                      type="magazine"
                      className="w-full h-auto object-contain"
                      priority
                    />
                  </Link>

                  <div className="flex flex-col sm:flex-row gap-2.5 mt-auto">
                    <Link
                      href={`/magazine/${monthlyMagazine.id}`}
                      className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-white rounded-xl bg-warm-900 hover:bg-brand-red transition-colors min-h-[44px] font-sans font-semibold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${langClass}`}
                    >
                      <Eye className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                      <span>{t.readMagazine}</span>
                    </Link>
                    <Link
                      href="/magazine"
                      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-warm-300 bg-surface-warm hover:border-brand-red hover:text-brand-red transition-colors min-h-[44px] font-sans font-medium text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${langClass}`}
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <BookOpen className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                      <span>{t.allMagazines}</span>
                    </Link>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-10" style={{ color: 'var(--text-secondary)' }}>
                  <BookOpen className="w-10 h-10 mx-auto mb-2.5 opacity-60" aria-hidden="true" />
                  <p className={`font-sans text-sm ${langClass}`}>{t.noMagazine}</p>
                </div>
              )}
            </div>
          </motion.article>
        </div>
      </section>


      {/* 4. Search Archive & ID Card Verification Band */}
      <section aria-label={t.archiveBandAriaLabel} className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Search Archive Card */}
        <div
          className="card-warm p-6 sm:p-8 relative overflow-hidden h-full flex flex-col justify-between gap-6"
          style={{
            background: 'linear-gradient(135deg, var(--surface) 0%, var(--surface-warm) 100%)',
            border: '1px solid var(--warm-200)',
          }}
        >
          <div
            className="absolute top-0 left-0 right-0 h-1 bg-brand-red"
            aria-hidden="true"
          />
          <div className="flex items-start gap-4">
            <div
              className="p-3 rounded-full flex-shrink-0 border border-warm-300 bg-warm-100 text-warm-900"
            >
              <Search className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span
                className={`inline-block text-[11px] font-semibold uppercase tracking-[0.08em] font-sans mb-1 ${langClass}`}
                style={{ color: 'var(--text-secondary)' }}
              >
                {t.searchKicker}
              </span>
              <h2
                className={`text-xl sm:text-2xl font-bold mb-1.5 font-serif ${langClass}`}
                style={{ color: 'var(--heading)' }}
              >
                {t.searchTitle}
              </h2>
              <p
                className={`text-sm sm:text-base font-sans readable-width ${langClass}`}
                style={{ color: 'var(--text-secondary)' }}
              >
                {t.searchDesc}
              </p>
            </div>
          </div>

          <div className="flex">
            <Link
              href="/search"
              className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 text-white rounded-xl bg-brand-red hover:bg-brand-red-hover transition-colors min-h-[44px] font-sans font-semibold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${langClass}`}
            >
              <Search className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              <span>{t.searchIssues}</span>
              <ArrowRight className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* ID Card Verification Card */}
        <HomeVerification
          translations={{
            eyebrow: t.verifyEyebrow,
            title: t.verifyId,
            subtitle: t.verifyIdDesc,
            inputPlaceholder: t.verifyInput,
            buttonText: t.verifyNow,
            verifying: t.verifying,
          }}
        />
      </section>

      {/* 5. Recent Issues Strip */}
      {recentIssues && recentIssues.length > 0 && (
        <section aria-labelledby="recent-issues-heading" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-warm-200 pb-4">
            <div>
              <span
                className={`block text-xs font-semibold uppercase tracking-[0.1em] font-sans mb-1 ${langClass}`}
                style={{ color: 'var(--accent-red)' }}
              >
                {t.recentKicker}
              </span>
              <h2
                id="recent-issues-heading"
                className={`text-2xl sm:text-3xl font-bold font-serif ${langClass}`}
                style={{ color: 'var(--heading)' }}
              >
                {t.recentIssues}
              </h2>
            </div>

            <Link
              href="/epaper"
              className={`inline-flex items-center gap-1.5 text-sm font-semibold font-sans min-h-[44px] px-3 py-2 rounded-lg hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${langClass}`}
              style={{ color: 'var(--accent-red)' }}
            >
              <span>{t.viewAllEpapers}</span>
              <ArrowRight className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {recentIssues.map((issue, index) => (
              <motion.div
                key={issue.id}
                initial={{ y: 10 }}
                whileInView={{ y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                whileHover={{ y: -4 }}
                transition={{ ...CARD_SPRING, delay: Math.min(index * 0.04, 0.2) }}
              >
                <Link
                  href={`/epaper/${issue.id}`}
                  prefetch={true}
                  className="block h-full bg-white border border-warm-200 rounded-xl shadow-sm hover:shadow-warm-lg hover:border-warm-300 overflow-hidden group transition-shadow duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
                >
                  <div className="aspect-[3/4] overflow-hidden relative border-b border-[rgba(229,224,216,0.85)]">
                    <CoverImage
                      src={issue.coverSrc}
                      alt={issue.title}
                      type="newspaper"
                    />
                    <span className="absolute top-2.5 right-2.5 glass-ink text-white text-[10px] font-semibold uppercase tracking-[0.06em] px-2 py-0.5 rounded-full">
                      {t.dailyTag}
                    </span>
                  </div>
                  <div className="p-3 sm:p-3.5">
                    <h3
                      className={`font-semibold text-sm mb-1 line-clamp-2 font-serif group-hover:text-brand-red transition-colors ${langClass}`}
                      style={{ color: 'var(--heading)' }}
                    >
                      {issue.title}
                    </h3>
                    <p
                      className="text-xs font-sans"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {issue.formattedDate}
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* 6. Bottom Newsroom Dispatch */}
      <TextAd initialLang={activeLang} />

      {/* 7. Editorial Desks (Interactive Portals) */}
      <section
        aria-labelledby="editorial-desks-heading"
        className="bg-white border border-warm-200 rounded-2xl p-5 sm:p-7 shadow-warm space-y-5"
      >
        <div>
          <h2
            id="editorial-desks-heading"
            className={`text-xl sm:text-2xl font-bold font-serif mb-1 ${langClass}`}
            style={{ color: 'var(--heading)' }}
          >
            {t.desksTitle}
          </h2>
          <p
            className={`text-sm font-sans ${langClass}`}
            style={{ color: 'var(--text-secondary)' }}
          >
            {t.desksSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {t.desks.map((desk) => {
            const Icon = desk.icon
            return (
              <motion.div
                key={desk.href}
                whileHover={{ y: -3 }}
                transition={CARD_SPRING}
              >
                <Link
                  href={desk.href}
                  className="flex items-start gap-3.5 p-4 rounded-xl border border-warm-200 bg-surface-warm hover:border-brand-red hover:bg-white transition-colors duration-200 min-h-[88px] h-full group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
                >
                  <span
                    className="p-2.5 rounded-lg flex-shrink-0 border border-warm-200 bg-white group-hover:border-[rgba(196,30,58,0.35)] transition-colors"
                    style={{ color: 'var(--accent-red)' }}
                    aria-hidden="true"
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3
                      className={`font-semibold text-sm sm:text-base mb-1 font-serif group-hover:text-brand-red transition-colors ${langClass}`}
                      style={{ color: 'var(--heading)' }}
                    >
                      {desk.title}
                    </h3>
                    <p
                      className={`text-xs font-sans leading-relaxed ${langClass}`}
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {desk.desc}
                    </p>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* 8. About Us Editorial Teaser */}
      <section
        aria-labelledby="about-us-heading"
        className="rounded-2xl border border-warm-200 bg-paper-warm p-6 sm:p-8 lg:p-10 shadow-warm"
      >
        <div className="grid md:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="md:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2.5">
              <span
                className="p-2.5 rounded-xl bg-brand-red text-white flex-shrink-0"
                aria-hidden="true"
              >
                <Info className="w-5 h-5" />
              </span>
              <span
                className={`text-xs font-semibold uppercase tracking-[0.08em] font-sans ${langClass}`}
                style={{ color: 'var(--accent-red)' }}
              >
                {t.aboutKicker}
              </span>
            </div>

            <h2
              id="about-us-heading"
              className={`text-2xl sm:text-3xl font-bold font-serif ${langClass}`}
              style={{ color: 'var(--heading)' }}
            >
              {t.aboutUs}
            </h2>

            <p
              className={`text-base sm:text-lg font-medium font-sans ${langClass}`}
              style={{ color: 'var(--text-primary)' }}
            >
              {t.aboutUsSubtitle}
            </p>

            <p
              className={`text-sm sm:text-base font-sans leading-relaxed readable-width ${langClass}`}
              style={{ color: 'var(--text-secondary)' }}
            >
              {t.aboutUsDesc}
            </p>

            <div className="pt-1">
              <Link
                href="/about"
                prefetch={true}
                className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-sans text-sm font-semibold text-white bg-brand-red hover:bg-brand-red-hover transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${langClass}`}
              >
                <span>{t.learnMore}</span>
                <ArrowRight className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="md:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-warm-200 rounded-xl p-5 text-center shadow-sm">
              <Target
                className="w-7 h-7 mx-auto mb-2.5"
                style={{ color: 'var(--accent-red)' }}
                aria-hidden="true"
              />
              <h3
                className={`text-base font-semibold mb-1 font-serif ${langClass}`}
                style={{ color: 'var(--heading)' }}
              >
                {t.missionTitle}
              </h3>
              <p
                className={`text-xs font-sans leading-relaxed ${langClass}`}
                style={{ color: 'var(--text-secondary)' }}
              >
                {t.missionDesc}
              </p>
            </div>

            <div className="bg-white border border-warm-200 rounded-xl p-5 text-center shadow-sm">
              <Users
                className="w-7 h-7 mx-auto mb-2.5"
                style={{ color: 'var(--accent-gold, #b45309)' }}
                aria-hidden="true"
              />
              <h3
                className={`text-base font-semibold mb-1 font-serif ${langClass}`}
                style={{ color: 'var(--heading)' }}
              >
                {t.communityTitle}
              </h3>
              <p
                className={`text-xs font-sans leading-relaxed ${langClass}`}
                style={{ color: 'var(--text-secondary)' }}
              >
                {t.communityDesc}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
