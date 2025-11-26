import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Metadata } from 'next'
import { Target, Eye, Heart, Users, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { MotionSection, ScrollReveal } from '@/components/MotionClient'
import { Breadcrumbs } from '@/components/Breadcrumbs'

export const metadata: Metadata = {
  title: 'Our Mission | Samachara Yogi',
  description: 'Discover the mission of Samachara Yogi - to provide authentic, timely, and reliable Telugu news and information to readers worldwide.',
}

export default async function MissionPage() {
  const lang = await getLanguage()

  const translations = {
    TELUGU: {
      title: 'మా లక్ష్యం',
      subtitle: 'తెలుగు ప్రజలకు అత్యుత్తమమైన సమాచారాన్ని అందించడం',
      mission: {
        title: 'మా లక్ష్యం',
        description: 'సమాచార యోగి యొక్క లక్ష్యం తెలుగు ప్రజలకు ప్రామాణికమైన, సమయానుకూలమైన మరియు విశ్వసనీయమైన సమాచారాన్ని అందించడం. మేము డిజిటల్ మీడియా ద్వారా జ్ఞానాన్ని వ్యాప్తి చేయడానికి కృషి చేస్తాము.',
      },
      vision: {
        title: 'మా దృష్టి',
        description: 'తెలుగు సమాచార మీడియా యొక్క అత్యుత్తమ మూలంగా మారడం మరియు ప్రపంచవ్యాప్తంగా తెలుగు సంస్కృతిని ప్రోత్సహించడం.',
      },
      values: {
        title: 'మా విలువలు',
        description: 'ప్రామాణికత, నిబద్ధత, నవీకరణ మరియు పాఠకుల సంతృప్తి మా ప్రధాన విలువలు.',
      },
      backToIntro: 'పరిచయానికి తిరిగి',
    },
    ENGLISH: {
      title: 'Our Mission',
      subtitle: 'Delivering the best information to Telugu people',
      mission: {
        title: 'Our Mission',
        description: 'The mission of Samachara Yogi is to provide authentic, timely, and reliable information to Telugu people. We strive to spread knowledge through digital media.',
      },
      vision: {
        title: 'Our Vision',
        description: 'To become the premier source of Telugu news media and promote Telugu culture worldwide.',
      },
      values: {
        title: 'Our Values',
        description: 'Authenticity, commitment, innovation, and reader satisfaction are our core values.',
      },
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
          { label: t.title, href: '/mission' },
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
          <div className="p-4 rounded-2xl" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
            <Target className="w-12 h-12 sm:w-16 sm:h-16 text-white" />
          </div>
        </div>
        <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
          {t.title}
        </h1>
        <p className={`text-lg sm:text-xl lg:text-2xl max-w-3xl mx-auto leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
          {t.subtitle}
        </p>
      </MotionSection>

      {/* Mission Content */}
      <ScrollReveal animation="slideUp" className="card-warm p-6 sm:p-8 lg:p-10">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
              <Target className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-2xl sm:text-3xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.mission.title}
            </h2>
          </div>
          <p className={`text-base sm:text-lg leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-700)' }}>
            {t.mission.description}
          </p>
        </div>
      </ScrollReveal>

      {/* Vision Content */}
      <ScrollReveal animation="slideUp" delay={0.1} className="card-warm p-6 sm:p-8 lg:p-10">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-orange) 0%, #b45309 100%)' }}>
              <Eye className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-2xl sm:text-3xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.vision.title}
            </h2>
          </div>
          <p className={`text-base sm:text-lg leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-700)' }}>
            {t.vision.description}
          </p>
        </div>
      </ScrollReveal>

      {/* Values Content */}
      <ScrollReveal animation="slideUp" delay={0.2} className="card-warm p-6 sm:p-8 lg:p-10">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-blue) 0%, #1e3a8a 100%)' }}>
              <Heart className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-2xl sm:text-3xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.values.title}
            </h2>
          </div>
          <p className={`text-base sm:text-lg leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-700)' }}>
            {t.values.description}
          </p>
        </div>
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

