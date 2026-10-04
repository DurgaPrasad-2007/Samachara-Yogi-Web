import type { Metadata } from 'next'
import { getLanguage } from '@/lib/get-language'
import { Language as LanguageType } from '@/types/language'
import { FileText, CheckCircle, AlertCircle, Scale } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'The terms and conditions for using Samachara Yogi.',
  alternates: { canonical: '/terms' },
}


export default async function TermsPage() {
  const lang = await getLanguage()

  const content = {
    TELUGU: {
      title: 'సేవా నిబంధనలు',
      lastUpdated: 'చివరిగా నవీకరించబడింది',
      sections: [
        {
          icon: FileText,
          title: 'వినియోగ నిబంధనలు',
          content: 'మా వెబ్‌సైట్‌ను ఉపయోగించడం ద్వారా, మీరు ఈ నిబంధనలను అంగీకరిస్తున్నారు. మీరు మా సేవలను చట్టబద్ధమైన మరియు సముచితమైన ప్రయోజనాల కోసం మాత్రమే ఉపయోగించాలి.',
        },
        {
          icon: CheckCircle,
          title: 'వినియోగదారు బాధ్యతలు',
          content: 'మీరు మా వెబ్‌సైట్‌లోని కంటెంట్‌ను అనధికారికంగా కాపీ చేయడం లేదా పంపిణీ చేయడం చేయకూడదు. మీరు మా సేవలను ఉపయోగించేటప్పుడు సముచితమైన ప్రవర్తనను కలిగి ఉండాలి.',
        },
        {
          icon: AlertCircle,
          title: 'మేము అందించే సేవలు',
          content: 'మేము తెలుగు ఈ-పేపర్ మరియు మాగజైన్ కంటెంట్‌ను అందిస్తాము. మేము మా సేవల యొక్క నిరంతర లభ్యతను హామీ ఇవ్వలేము, కానీ మేము మా సేవలను మెరుగుపరచడానికి కృషి చేస్తాము.',
        },
        {
          icon: Scale,
          title: 'మేము మార్పులు చేసే హక్కు',
          content: 'మేము ఎప్పుడైనా ఈ నిబంధనలను నవీకరించవచ్చు. ముఖ్యమైన మార్పులు ఉంటే, మేము మీకు నోటిఫికేషన్ పంపుతాము. మా వెబ్‌సైట్‌ను ఉపయోగించడం కొనసాగించడం ద్వారా, మీరు నవీకరించబడిన నిబంధనలను అంగీకరిస్తున్నారు.',
        },
      ],
    },
    ENGLISH: {
      title: 'Terms of Service',
      lastUpdated: 'Last Updated',
      sections: [
        {
          icon: FileText,
          title: 'Acceptance of Terms',
          content: 'By using our website, you agree to these terms. You must use our services only for lawful and appropriate purposes.',
        },
        {
          icon: CheckCircle,
          title: 'User Responsibilities',
          content: 'You must not copy or distribute content from our website without authorization. You must maintain appropriate behavior when using our services.',
        },
        {
          icon: AlertCircle,
          title: 'Services We Provide',
          content: 'We provide Telugu e-paper and magazine content. We cannot guarantee continuous availability of our services, but we strive to improve our services.',
        },
        {
          icon: Scale,
          title: 'Our Right to Modify',
          content: 'We may update these terms at any time. If there are significant changes, we will notify you. By continuing to use our website, you agree to the updated terms.',
        },
      ],
    },
  }

  const t = content[lang]

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="bg-red-600 p-6 sm:p-8 text-white shadow-lg">
          <h1 className={`text-3xl sm:text-4xl font-bold mb-2 text-white ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
            {t.title}
          </h1>
          <p className="text-red-100 text-sm sm:text-base">
            {t.lastUpdated}: {new Date().toLocaleDateString(lang === LanguageType.TELUGU ? 'te-IN' : 'en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 space-y-8">
          {t.sections.map((section, index) => {
            const Icon = section.icon
            return (
              <div
                key={index}
                className="border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all duration-300 hover:border-red-200 animate-slide-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <Icon className="w-6 h-6 text-red-600" />
                  </div>
                  <div className="flex-1">
                    <h2 className={`text-xl sm:text-2xl font-semibold mb-3 text-gray-800 ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
                      {section.title}
                    </h2>
                    <p className={`text-gray-600 leading-relaxed ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
                      {section.content}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Contact Section */}
        <div className="bg-gray-50 border-t border-gray-200 p-6 sm:p-8">
          <p className={`text-gray-600 text-center ${lang === LanguageType.TELUGU ? 'telugu' : ''}`}>
            {lang === LanguageType.TELUGU 
              ? 'ఏవైనా ప్రశ్నలు ఉంటే, దయచేసి మాకు samacharayogi@gmail.com వద్ద సంప్రదించండి.'
              : 'If you have any questions, please contact us at samacharayogi@gmail.com'}
          </p>
        </div>
      </div>
    </div>
  )
}

