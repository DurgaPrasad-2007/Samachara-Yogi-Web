import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { Metadata } from 'next'
import { Users, Mail, Linkedin, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { MotionSection, ScrollReveal } from '@/components/MotionClient'
import { Breadcrumbs } from '@/components/Breadcrumbs'

export const metadata: Metadata = {
  title: 'Our Team | Samachara Yogi',
  description: 'Meet the dedicated team behind Samachara Yogi - professionals committed to delivering quality Telugu news and information.',
}

export default async function TeamPage() {
  const lang = await getLanguage()

  const translations = {
    TELUGU: {
      title: 'మా సిబ్బంది',
      subtitle: 'సమాచార యోగిని నడిపే ప్రతిభావంతులను కలవండి',
      intro: 'సమాచార యోగి అనేది తెలుగు సమాచార మీడియా యొక్క భవిష్యత్తును నిర్మించడానికి కట్టుబడి ఉన్న ప్రతిభావంతులచే నడుపుతోంది. మా సిబ్బంది తెలుగు ప్రజలకు అత్యుత్తమమైన సమాచారాన్ని అందించడానికి కృషి చేస్తున్నారు.',
      teamDesc: 'మా సిబ్బంది వివిధ రంగాల నుండి వచ్చిన ప్రతిభావంతులు, వారు తెలుగు సమాచార మీడియా యొక్క భవిష్యత్తును రూపొందించడానికి కృషి చేస్తున్నారు.',
      departments: {
        editorial: 'సంపాదకీయం',
        editorialDesc: 'మా సంపాదకీయ బృందం అత్యుత్తమమైన కంటెంట్‌ను సృష్టించడానికి కృషి చేస్తుంది.',
        design: 'డిజైన్',
        designDesc: 'మా డిజైన్ బృందం అందమైన మరియు ఉపయోగకరమైన అనుభవాలను సృష్టిస్తుంది.',
        technology: 'సాంకేతికత',
        technologyDesc: 'మా సాంకేతిక బృందం నవీనమైన పరిష్కారాలను అభివృద్ధి చేస్తుంది.',
      },
      joinUs: 'మాతో చేరండి',
      joinUsDesc: 'మీరు కూడా మా బృందంలో భాగం కావాలనుకుంటే, మాకు సంప్రదించండి.',
      contact: 'సంప్రదించండి',
      backToIntro: 'పరిచయానికి తిరిగి',
    },
    ENGLISH: {
      title: 'Our Team',
      subtitle: 'Meet the talented individuals driving Samachara Yogi',
      intro: 'Samachara Yogi is driven by talented individuals committed to building the future of Telugu news media. Our team works tirelessly to provide the best information to Telugu people.',
      teamDesc: 'Our team consists of talented professionals from various fields, working together to shape the future of Telugu news media.',
      departments: {
        editorial: 'Editorial',
        editorialDesc: 'Our editorial team works to create the best content.',
        design: 'Design',
        designDesc: 'Our design team creates beautiful and user-friendly experiences.',
        technology: 'Technology',
        technologyDesc: 'Our technology team develops innovative solutions.',
      },
      joinUs: 'Join Us',
      joinUsDesc: 'If you would like to be part of our team, please contact us.',
      contact: 'Contact Us',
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
          { label: t.title, href: '/team' },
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
          <div className="p-4 rounded-2xl" style={{ background: 'linear-gradient(135deg, var(--accent-blue) 0%, #1e3a8a 100%)' }}>
            <Users className="w-12 h-12 sm:w-16 sm:h-16 text-white" />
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
          <p className={`text-base sm:text-lg leading-relaxed mb-6 font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-700)' }}>
            {t.intro}
          </p>
          <p className={`text-base sm:text-lg leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-700)' }}>
            {t.teamDesc}
          </p>
        </div>
      </ScrollReveal>

      {/* Departments Grid */}
      <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
        <ScrollReveal animation="slideUp" delay={0.1} className="card-warm p-6 sm:p-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)' }}>
              <Users className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.departments.editorial}
            </h2>
          </div>
          <p className={`text-sm sm:text-base leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
            {t.departments.editorialDesc}
          </p>
        </ScrollReveal>

        <ScrollReveal animation="slideUp" delay={0.2} className="card-warm p-6 sm:p-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-orange) 0%, #b45309 100%)' }}>
              <Users className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.departments.design}
            </h2>
          </div>
          <p className={`text-sm sm:text-base leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
            {t.departments.designDesc}
          </p>
        </ScrollReveal>

        <ScrollReveal animation="slideUp" delay={0.3} className="card-warm p-6 sm:p-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-blue) 0%, #1e3a8a 100%)' }}>
              <Users className="w-6 h-6 text-white" />
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
              {t.departments.technology}
            </h2>
          </div>
          <p className={`text-sm sm:text-base leading-relaxed font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
            {t.departments.technologyDesc}
          </p>
        </ScrollReveal>
      </div>

      {/* Join Us Section */}
      <ScrollReveal animation="fadeIn" className="card-warm p-6 sm:p-8 lg:p-10 text-center">
        <h2 className={`text-2xl sm:text-3xl font-bold mb-4 font-serif ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--heading)' }}>
          {t.joinUs}
        </h2>
        <p className={`text-base sm:text-lg mb-6 font-sans ${lang === LanguageType.TELUGU ? 'telugu' : ''}`} style={{ color: 'var(--warm-600)' }}>
          {t.joinUsDesc}
        </p>
        <Link
          href="/contact"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 hover:shadow-lg touch-manipulation min-h-[48px]"
          style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)', color: 'white' }}
        >
          <Mail className="w-4 h-4" />
          <span>{t.contact}</span>
        </Link>
      </ScrollReveal>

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

