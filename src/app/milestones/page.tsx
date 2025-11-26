import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Metadata } from 'next'
import { Calendar, Award, TrendingUp, Users, Globe, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { MotionSection, ScrollReveal } from '@/components/MotionClient'
import { Breadcrumbs } from '@/components/Breadcrumbs'

export const metadata: Metadata = {
  title: 'Milestones | Samachara Yogi',
  description: 'Explore the key milestones and achievements of Samachara Yogi on our journey to becoming the premier Telugu news platform.',
}

export default async function MilestonesPage() {
  const lang = await getLanguage()

  const translations = {
    TELUGU: {
      title: 'మైలురాళ్లు',
      subtitle: 'సమాచార యోగి యొక్క ప్రయాణంలో ముఖ్యమైన మైలురాళ్లు',
      intro: 'సమాచార యోగి యొక్క ప్రయాణంలో మేము అనేక ముఖ్యమైన మైలురాళ్లను చేరుకున్నాము. మా విజయాలను మరియు అభివృద్ధిని అన్వేషించండి.',
      milestones: [
        {
          year: '2024',
          title: 'ప్రారంభం',
          description: 'సమాచార యోగి స్థాపించబడింది మరియు తెలుగు ప్రజలకు డిజిటల్ న్యూస్ ప్లాట్‌ఫార్మ్‌ను అందించడం ప్రారంభించింది.',
          icon: Globe,
        },
        {
          year: '2024',
          title: 'విస్తరణ',
          description: 'మేము మా సేవలను విస్తరించి, మాగజైన్ సేవలను ప్రారంభించాము.',
          icon: TrendingUp,
        },
        {
          year: '2024',
          title: 'విజయాలు',
          description: 'వేలమంది పాఠకులను చేరుకున్నాము మరియు తెలుగు సమాచార మీడియా యొక్క విశ్వసనీయ మూలంగా మారాము.',
          icon: Award,
        },
      ],
      future: 'భవిష్యత్తు',
      futureDesc: 'మేము తెలుగు సమాచార మీడియా యొక్క భవిష్యత్తును నిర్మించడానికి కృషి చేస్తూనే ఉన్నాము.',
      backToIntro: 'పరిచయానికి తిరిగి',
    },
    ENGLISH: {
      title: 'Milestones',
      subtitle: 'Key milestones in Samachara Yogi\'s journey',
      intro: 'We have reached many important milestones in Samachara Yogi\'s journey. Explore our achievements and growth.',
      milestones: [
        {
          year: '2024',
          title: 'Launch',
          description: 'Samachara Yogi was founded and began providing a digital news platform to Telugu people.',
          icon: Globe,
        },
        {
          year: '2024',
          title: 'Expansion',
          description: 'We expanded our services and launched magazine services.',
          icon: TrendingUp,
        },
        {
          year: '2024',
          title: 'Achievements',
          description: 'We reached thousands of readers and became a trusted source of Telugu news media.',
          icon: Award,
        },
      ],
      future: 'Future',
      futureDesc: 'We continue to work towards building the future of Telugu news media.',
      backToIntro: 'Back to Introduction',
    },
  }

  const t = translations[lang]

  return (
    <div className="space-y-12 sm:space-y-16 lg:space-y-20">
      <Breadcrumbs
        items={[
          { label: lang === LanguageType.TELUGU ? 'హోమ్' : 'Home', href: '/' },
          { label: lang === LanguageType.TELUGU ? 'మా గురించి' : 'About', href: '/about' },
          { label: t.title, href: '/milestones' },
        ]}
      />

      {/* Hero Section */}
      <MotionSection
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center py-12 sm:py-16 lg:py-20"
      >
        <div className="flex justify-center mb-6">
          <div className="p-4 rounded-2xl" style={{ background: 'linear-gradient(135deg, var(--accent-orange) 0%, #b45309 100%)' }}>
            <Calendar className="w-12 h-12 sm:w-16 sm:h-16 text-white" />
          </div>
        </div>
        <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
          {t.title}
        </h1>
        <p className={`text-lg sm:text-xl lg:text-2xl max-w-3xl mx-auto leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
          {t.subtitle}
        </p>
      </MotionSection>

      {/* Introduction */}
      <ScrollReveal animation="slideUp" className="card-warm p-6 sm:p-8 lg:p-10">
        <div className="max-w-4xl mx-auto">
          <p className={`text-base sm:text-lg leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-700)' }}>
            {t.intro}
          </p>
        </div>
      </ScrollReveal>

      {/* Milestones Timeline */}
      <div className="space-y-8">
        {t.milestones.map((milestone, index) => {
          const Icon = milestone.icon
          return (
            <ScrollReveal
              key={index}
              animation="slideUp"
              delay={index * 0.1}
              className="card-warm p-6 sm:p-8 lg:p-10"
            >
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div className="flex-shrink-0">
                  <div className="p-4 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="badge badge-red">{milestone.year}</span>
                    <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
                      {milestone.title}
                    </h2>
                  </div>
                  <p className={`text-base sm:text-lg leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
                    {milestone.description}
                  </p>
                </div>
              </div>
            </ScrollReveal>
          )
        })}
      </div>

      {/* Future Section */}
      <ScrollReveal animation="fadeIn" className="card-warm p-6 sm:p-8 lg:p-10 text-center">
        <div className="flex justify-center mb-6">
          <div className="p-4 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-blue) 0%, #1e3a8a 100%)' }}>
            <TrendingUp className="w-8 h-8 text-white" />
          </div>
        </div>
        <h2 className={`text-2xl sm:text-3xl font-bold mb-4 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
          {t.future}
        </h2>
        <p className={`text-base sm:text-lg font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
          {t.futureDesc}
        </p>
      </ScrollReveal>

      {/* Back Link */}
      <ScrollReveal animation="fadeIn" className="text-center">
        <Link
          href="/about"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 hover:shadow-lg touch-manipulation min-h-[48px]"
          style={{ border: '1px solid var(--warm-300)', color: 'var(--warm-700)' }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === LanguageType.TELUGU ? 'మా గురించి కు తిరిగి' : 'Back to About'}</span>
        </Link>
      </ScrollReveal>
    </div>
  )
}

