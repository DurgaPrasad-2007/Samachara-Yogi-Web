import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { BookOpen, Users, Target, Heart, Newspaper, Award } from 'lucide-react'

export default async function AboutPage() {
  const lang = await getLanguage()

  const content = {
    TELUGU: {
      title: 'మా గురించి',
      subtitle: 'తెలుగు సమాచారం యొక్క విశ్వసనీయ మూలం',
      mission: {
        title: 'మా లక్ష్యం',
        description: 'తెలుగు ప్రజలకు అత్యుత్తమమైన ఈ-పేపర్ మరియు మాగజైన్ కంటెంట్‌ను అందించడం మా లక్ష్యం. మేము సమాచారాన్ని అందరికీ అందుబాటులో ఉంచడానికి కృషి చేస్తాము.',
      },
      values: [
        {
          icon: Heart,
          title: 'నిబద్ధత',
          description: 'మేము మా పాఠకులకు నిబద్ధతతో ఉంటాము మరియు అత్యుత్తమమైన కంటెంట్‌ను అందిస్తాము.',
        },
        {
          icon: Target,
          title: 'నాణ్యత',
          description: 'మేము మా కంటెంట్ యొక్క నాణ్యతను నిర్ధారిస్తాము మరియు మా పాఠకులకు విశ్వసనీయమైన సమాచారాన్ని అందిస్తాము.',
        },
        {
          icon: Users,
          title: 'సమాజం',
          description: 'మేము తెలుగు సమాజాన్ని బలోపేతం చేయడానికి మరియు సమాచారాన్ని అందరికీ అందుబాటులో ఉంచడానికి కృషి చేస్తాము.',
        },
      ],
      features: [
        {
          icon: Newspaper,
          title: 'నేటి ఈ-పేపర్',
          description: 'రోజువారీ తెలుగు ఈ-పేపర్‌ను ఆన్‌లైన్‌లో చదవండి.',
        },
        {
          icon: BookOpen,
          title: 'మాగజైన్‌లు',
          description: 'నెలవారీ మాగజైన్‌లను ఆన్‌లైన్‌లో అనుభవించండి.',
        },
        {
          icon: Award,
          title: 'నాణ్యమైన కంటెంట్',
          description: 'మేము అత్యుత్తమమైన మరియు విశ్వసనీయమైన కంటెంట్‌ను అందిస్తాము.',
        },
      ],
    },
    ENGLISH: {
      title: 'About Us',
      subtitle: 'Your trusted source for Telugu news and information',
      mission: {
        title: 'Our Mission',
        description: 'Our mission is to provide the best e-paper and magazine content to Telugu people. We strive to make information accessible to everyone.',
      },
      values: [
        {
          icon: Heart,
          title: 'Commitment',
          description: 'We are committed to our readers and provide the best content.',
        },
        {
          icon: Target,
          title: 'Quality',
          description: 'We ensure the quality of our content and provide reliable information to our readers.',
        },
        {
          icon: Users,
          title: 'Community',
          description: 'We work to strengthen the Telugu community and make information accessible to everyone.',
        },
      ],
      features: [
        {
          icon: Newspaper,
          title: 'Today\'s E-paper',
          description: 'Read daily Telugu e-paper online.',
        },
        {
          icon: BookOpen,
          title: 'Magazines',
          description: 'Experience monthly magazines online.',
        },
        {
          icon: Award,
          title: 'Quality Content',
          description: 'We provide the best and most reliable content.',
        },
      ],
    },
  }

  const t = content[lang]

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 sm:space-y-12">
      {/* Hero Section */}
      <div className="text-center animate-fade-in">
        <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-bold mb-4 bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {t.title}
        </h1>
        <p className="text-xl sm:text-2xl text-gray-600 mb-8">
          {t.subtitle}
        </p>
      </div>

      {/* Mission Section */}
      <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 lg:p-12 animate-slide-up">
        <div className="text-center mb-8">
          <h2 className={`text-2xl sm:text-3xl font-bold mb-4 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
            {t.mission.title}
          </h2>
          <p className={`text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
            {t.mission.description}
          </p>
        </div>
      </div>

      {/* Values Section */}
      <div className="grid md:grid-cols-3 gap-6 sm:gap-8">
        {t.values.map((value, index) => {
          const Icon = value.icon
          return (
            <div
              key={index}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 animate-slide-up"
              style={{ animationDelay: `${index * 150}ms` }}
            >
              <div className="w-16 h-16 bg-gradient-to-br from-red-100 to-orange-100 rounded-xl flex items-center justify-center mb-4 mx-auto">
                <Icon className="w-8 h-8 text-red-600" />
              </div>
              <h3 className={`text-xl font-semibold mb-3 text-center ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
                {value.title}
              </h3>
              <p className={`text-gray-600 text-center leading-relaxed ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
                {value.description}
              </p>
            </div>
          )
        })}
      </div>

      {/* Features Section */}
      <div className="grid md:grid-cols-3 gap-6 sm:gap-8">
        {t.features.map((feature, index) => {
          const Icon = feature.icon
          return (
            <div
              key={index}
              className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl p-6 border border-red-100 hover:shadow-lg transition-all duration-300 hover:scale-105 animate-slide-up"
              style={{ animationDelay: `${(index + 3) * 150}ms` }}
            >
              <div className="w-16 h-16 bg-gradient-to-br from-red-600 to-orange-600 rounded-xl flex items-center justify-center mb-4">
                <Icon className="w-8 h-8 text-white" />
              </div>
              <h3 className={`text-xl font-semibold mb-3 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
                {feature.title}
              </h3>
              <p className={`text-gray-600 leading-relaxed ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
                {feature.description}
              </p>
            </div>
          )
        })}
      </div>

      {/* Contact Section */}
      <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 text-center animate-fade-in">
        <h2 className={`text-2xl sm:text-3xl font-bold mb-4 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {lang === LanguageType.TELUGU ? 'మమ్మల్ని సంప్రదించండి' : 'Get in Touch'}
        </h2>
        <p className={`text-gray-600 mb-4 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
          {lang === LanguageType.TELUGU 
            ? 'మాకు ఇమెయిల్ పంపండి మరియు మేము త్వరలో మీకు స్పందిస్తాము.'
            : 'Send us an email and we\'ll get back to you soon.'}
        </p>
        <a
          href="mailto:contact@samacharayogi.com"
          className="inline-block px-6 py-3 bg-gradient-to-r from-red-600 to-orange-600 text-white rounded-lg hover:shadow-lg transition-all duration-300 hover:scale-105 font-semibold"
        >
          contact@samacharayogi.com
        </a>
      </div>
    </div>
  )
}

