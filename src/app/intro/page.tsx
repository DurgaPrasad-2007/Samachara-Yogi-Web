import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Metadata } from 'next'
import { BookOpen, Users, Target, Award, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { MotionSection, ScrollReveal } from '@/components/MotionClient'

export const metadata: Metadata = {
  title: 'Introduction | Samachara Yogi',
  description: 'Learn about Samachara Yogi - Your trusted source for Telugu news, e-papers, and magazines. Discover our journey, mission, and commitment to quality journalism.',
}

export default async function IntroPage() {
  const lang = await getLanguage()

  const translations = {
    TELUGU: {
      title: 'పరిచయం',
      subtitle: 'సమాచార యోగి గురించి తెలుసుకోండి',
      intro: 'సమాచార యోగి అనేది తెలుగు ప్రజలకు అత్యుత్తమమైన ఈ-పేపర్ మరియు మాగజైన్ కంటెంట్‌ను అందించడానికి కట్టుబడి ఉన్న డిజిటల్ న్యూస్ పోర్టల్. మేము ప్రామాణికమైన, సమయానుకూలమైన మరియు విశ్వసనీయమైన సమాచారాన్ని అందిస్తాము.',
      mission: 'మా లక్ష్యం',
      missionDesc: 'తెలుగు ప్రజలకు అత్యుత్తమమైన సమాచారాన్ని అందించడం మరియు డిజిటల్ మీడియా ద్వారా జ్ఞానాన్ని వ్యాప్తి చేయడం.',
      vision: 'మా దృష్టి',
      visionDesc: 'తెలుగు సమాచార మీడియా యొక్క అత్యుత్తమ మూలంగా మారడం మరియు ప్రపంచవ్యాప్తంగా తెలుగు సంస్కృతిని ప్రోత్సహించడం.',
      values: 'మా విలువలు',
      valuesDesc: 'ప్రామాణికత, నిబద్ధత, నవీకరణ మరియు పాఠకుల సంతృప్తి మా ప్రధాన విలువలు.',
      learnMore: 'మరింత తెలుసుకోండి',
      aboutUs: 'మా గురించి',
      founders: 'స్థాపకులు',
      team: 'సిబ్బంది',
    },
    ENGLISH: {
      title: 'Introduction',
      subtitle: 'Learn about Samachara Yogi',
      intro: 'Samachara Yogi is a digital news portal committed to providing the best e-paper and magazine content to Telugu people. We deliver authentic, timely, and reliable information.',
      mission: 'Our Mission',
      missionDesc: 'To provide the best information to Telugu people and spread knowledge through digital media.',
      vision: 'Our Vision',
      visionDesc: 'To become the premier source of Telugu news media and promote Telugu culture worldwide.',
      values: 'Our Values',
      valuesDesc: 'Authenticity, commitment, innovation, and reader satisfaction are our core values.',
      learnMore: 'Learn More',
      aboutUs: 'About Us',
      founders: 'Founders',
      team: 'Team',
    },
  }

  const t = translations[lang]

  return (
    <div className="space-y-12 sm:space-y-16 lg:space-y-20">
      {/* Hero Section */}
      <MotionSection
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center py-12 sm:py-16 lg:py-20"
      >
        <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
          {t.title}
        </h1>
        <p className={`text-lg sm:text-xl lg:text-2xl max-w-3xl mx-auto leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
          {t.subtitle}
        </p>
      </MotionSection>

      {/* Introduction Content */}
      <ScrollReveal animation="slideUp" className="card-warm p-6 sm:p-8 lg:p-10">
        <div className="max-w-4xl mx-auto">
          <p className={`text-base sm:text-lg leading-relaxed mb-6 font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-700)' }}>
            {t.intro}
          </p>
        </div>
      </ScrollReveal>

      {/* Mission, Vision, Values Grid */}
      <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
        <ScrollReveal animation="slideUp" delay={0.1} className="card-warm p-6 sm:p-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
              <Target className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.mission}
            </h2>
          </div>
          <p className={`text-sm sm:text-base leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
            {t.missionDesc}
          </p>
        </ScrollReveal>

        <ScrollReveal animation="slideUp" delay={0.2} className="card-warm p-6 sm:p-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-orange) 0%, #b45309 100%)' }}>
              <Award className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.vision}
            </h2>
          </div>
          <p className={`text-sm sm:text-base leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
            {t.visionDesc}
          </p>
        </ScrollReveal>

        <ScrollReveal animation="slideUp" delay={0.3} className="card-warm p-6 sm:p-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-blue) 0%, #1e3a8a 100%)' }}>
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.values}
            </h2>
          </div>
          <p className={`text-sm sm:text-base leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
            {t.valuesDesc}
          </p>
        </ScrollReveal>
      </div>

      {/* Navigation Links */}
      <ScrollReveal animation="fadeIn" className="flex flex-wrap justify-center gap-4">
        <Link
          href="/about"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 hover:shadow-lg touch-manipulation min-h-[48px]"
          style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)', color: 'white' }}
        >
          <span>{t.aboutUs}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          href="/founders"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 hover:shadow-lg touch-manipulation min-h-[48px]"
          style={{ border: '1px solid var(--warm-300)', color: 'var(--warm-700)' }}
        >
          <span>{t.founders}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          href="/team"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 hover:shadow-lg touch-manipulation min-h-[48px]"
          style={{ border: '1px solid var(--warm-300)', color: 'var(--warm-700)' }}
        >
          <span>{t.team}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </ScrollReveal>
    </div>
  )
}

