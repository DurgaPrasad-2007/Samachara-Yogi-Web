import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Metadata } from 'next'
import { Users, Award, Lightbulb, Heart, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { MotionSection, ScrollReveal } from '@/components/MotionClient'
import { Breadcrumbs } from '@/components/Breadcrumbs'

export const metadata: Metadata = {
  title: 'Founders | Samachara Yogi',
  description: 'Meet the founders of Samachara Yogi - dedicated individuals committed to bringing quality Telugu news and information to readers worldwide.',
}

export default async function FoundersPage() {
  const lang = await getLanguage()

  const translations = {
    TELUGU: {
      title: 'స్థాపకులు',
      subtitle: 'సమాచార యోగిని సృష్టించిన ప్రతిభావంతులను కలవండి',
      intro: 'సమాచార యోగి అనేది తెలుగు సమాచార మీడియా యొక్క భవిష్యత్తును నిర్మించడానికి కట్టుబడి ఉన్న ప్రతిభావంతులచే స్థాపించబడింది. మా స్థాపకులు తెలుగు ప్రజలకు అత్యుత్తమమైన సమాచారాన్ని అందించడానికి కృషి చేస్తున్నారు.',
      dedication: 'మా నిబద్ధత',
      dedicationDesc: 'తెలుగు సమాచార మీడియా యొక్క భవిష్యత్తును రూపొందించడానికి మేము కట్టుబడి ఉన్నాము.',
      passion: 'మా అభిరుచి',
      passionDesc: 'తెలుగు సంస్కృతి మరియు భాషను ప్రోత్సహించడం మా అభిరుచి.',
      innovation: 'నవీకరణ',
      innovationDesc: 'డిజిటల్ మీడియా ద్వారా నవీనమైన పరిష్కారాలను అందించడం.',
      backToIntro: 'పరిచయానికి తిరిగి',
    },
    ENGLISH: {
      title: 'Founders',
      subtitle: 'Meet the visionaries who created Samachara Yogi',
      intro: 'Samachara Yogi was founded by dedicated individuals committed to building the future of Telugu news media. Our founders work tirelessly to provide the best information to Telugu people.',
      dedication: 'Our Dedication',
      dedicationDesc: 'We are committed to shaping the future of Telugu news media.',
      passion: 'Our Passion',
      passionDesc: 'Promoting Telugu culture and language is our passion.',
      innovation: 'Innovation',
      innovationDesc: 'Delivering innovative solutions through digital media.',
      backToIntro: 'Back to Introduction',
    },
  }

  const t = translations[lang]

  return (
    <div className="space-y-12 sm:space-y-16 lg:space-y-20">
      <Breadcrumbs
        items={[
          { label: lang === LanguageType.TELUGU ? 'హోమ్' : 'Home', href: '/' },
          { label: lang === LanguageType.TELUGU ? 'పరిచయం' : 'Introduction', href: '/intro' },
          { label: t.title, href: '/founders' },
        ]}
      />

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

      {/* Introduction */}
      <ScrollReveal animation="slideUp" className="card-warm p-6 sm:p-8 lg:p-10">
        <div className="max-w-4xl mx-auto">
          <p className={`text-base sm:text-lg leading-relaxed mb-6 font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-700)' }}>
            {t.intro}
          </p>
        </div>
      </ScrollReveal>

      {/* Values Grid */}
      <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
        <ScrollReveal animation="slideUp" delay={0.1} className="card-warm p-6 sm:p-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
              <Heart className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.dedication}
            </h2>
          </div>
          <p className={`text-sm sm:text-base leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
            {t.dedicationDesc}
          </p>
        </ScrollReveal>

        <ScrollReveal animation="slideUp" delay={0.2} className="card-warm p-6 sm:p-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-orange) 0%, #b45309 100%)' }}>
              <Lightbulb className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.passion}
            </h2>
          </div>
          <p className={`text-sm sm:text-base leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
            {t.passionDesc}
          </p>
        </ScrollReveal>

        <ScrollReveal animation="slideUp" delay={0.3} className="card-warm p-6 sm:p-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-blue) 0%, #1e3a8a 100%)' }}>
              <Award className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.innovation}
            </h2>
          </div>
          <p className={`text-sm sm:text-base leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
            {t.innovationDesc}
          </p>
        </ScrollReveal>
      </div>

      {/* Back Link */}
      <ScrollReveal animation="fadeIn" className="text-center">
        <Link
          href="/intro"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 hover:shadow-lg touch-manipulation min-h-[48px]"
          style={{ border: '1px solid var(--warm-300)', color: 'var(--warm-700)' }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backToIntro}</span>
        </Link>
      </ScrollReveal>
    </div>
  )
}

